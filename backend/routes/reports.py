import uuid
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Form, Header, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import defer

from backend.config import settings
from backend.database import Database, current_owner, records
from backend.models import MedicalReport
from backend.schemas import ReportAnalysisResponse, ReportSummary
from backend.services.document_parser import read_document
from backend.services.gemini_service import analyze_medical_report_ai

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post("/preview", dependencies=[Depends(current_owner)])
def preview(file: UploadFile):
    _, _, _, text, stages = read_document(file, preview=True)
    return {"text": text, "stages": stages}


@router.post("/analyze", response_model=ReportAnalysisResponse)
async def upload_and_analyze_report(
    file: UploadFile,
    db: Database,
    title: str = Form("", max_length=200),
    report_type: Literal[
        "lab_report", "prescription", "imaging", "discharge_summary", "other"
    ] = Form("lab_report"),
    x_gemini_api_key: str | None = Header(None, alias="X-Gemini-Api-Key"),
):
    name, raw, mime, text, _ = await run_in_threadpool(read_document, file)
    analysis = await analyze_medical_report_ai(
        raw, mime, text, report_type, x_gemini_api_key
    )
    path = settings.UPLOAD_PATH.resolve() / (
        uuid.uuid4().hex + Path(name).suffix.lower()
    )
    report = MedicalReport(
        owner=db.info["owner"],
        title=title.strip() or analysis.title,
        report_type=report_type,
        file_name=name,
        file_path=str(path),
        file_size_kb=round(len(raw) / 1024, 2),
        extracted_text=text,
        **analysis.model_dump(exclude={"readable", "title"}),
    )
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        with path.open("xb") as out:
            path.chmod(0o600)
            out.write(raw)
        db.add(report)
        db.commit()
    except FileExistsError:
        raise HTTPException(409, "Please retry this upload.") from None
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return report


@router.get("/all", response_model=list[ReportSummary])
def get_all_reports(db: Database, limit: int = Query(50, ge=1, le=100)):
    return (
        records(db, MedicalReport)
        .options(defer(MedicalReport.extracted_text))
        .order_by(MedicalReport.id.desc())
        .limit(limit)
        .all()
    )


@router.get("/{report_id}", response_model=ReportAnalysisResponse)
def get_report_by_id(report_id: int, db: Database):
    report = records(db, MedicalReport).filter(MedicalReport.id == report_id).first()
    if not report:
        raise HTTPException(404, "Medical report not found")
    return report


@router.delete("/{report_id}")
def delete_report(
    report: Annotated[MedicalReport, Depends(get_report_by_id)], db: Database
):
    path = Path(report.file_path)
    if path.resolve().parent != settings.UPLOAD_PATH.resolve() or path.is_symlink():
        raise HTTPException(
            409, "Unexpected document location. Contact the local administrator."
        )
    # Keep the original recoverable until the database transaction succeeds.
    staged = path.with_name(f".{uuid.uuid4().hex}.deleting")
    try:
        if path.exists():
            if not path.is_file():
                raise HTTPException(409, "Unexpected document type.")
            path.rename(staged)
    except OSError:
        raise HTTPException(500, "Could not move the original document.") from None
    try:
        db.delete(report)
        db.commit()
    except Exception:
        if staged.exists():
            staged.replace(path)
        raise
    try:
        staged.unlink(missing_ok=True)
    except OSError:
        raise HTTPException(
            500,
            "Record deleted, but document cleanup failed. Contact the local administrator.",
        ) from None
    return {"message": "Report deleted successfully"}
