from fastapi import APIRouter, Header, HTTPException, Query

from backend.database import Database, records
from backend.models import SymptomAssessment
from backend.schemas import AssessmentResponse, SymptomAssessmentRequest
from backend.services.gemini_service import analyze_symptoms_ai

router = APIRouter(prefix="/symptoms", tags=["Symptom Assessment & Disease Prediction"])


@router.post("/assess", response_model=AssessmentResponse)
async def assess_symptoms(
    request: SymptomAssessmentRequest,
    db: Database,
    x_gemini_api_key: str | None = Header(None, alias="X-Gemini-Api-Key"),
):
    """
    Submits patient symptoms, vitals, and profile for AI early disease prediction,
    diagnostic test recommendations, and triage.
    """
    data = request.model_dump(exclude={"patient_name"})

    # Run AI analysis
    ai_result = await analyze_symptoms_ai(data, api_key=x_gemini_api_key)

    # Save record in database
    db_assessment = SymptomAssessment(
        owner=db.info["owner"],
        patient_name=request.patient_name,
        age=request.age,
        gender=request.gender,
        vitals=request.vitals.model_dump() if request.vitals else {},
        medical_history=request.medical_history or [],
        lifestyle_factors=request.lifestyle.model_dump() if request.lifestyle else {},
        symptoms=[s.model_dump() for s in request.symptoms],
        primary_concern=request.primary_concern,
        **ai_result.model_dump(),
    )

    db.add(db_assessment)
    db.commit()
    db.refresh(db_assessment)

    return db_assessment


@router.get("/history", response_model=list[AssessmentResponse])
def get_assessment_history(db: Database, limit: int = Query(50, ge=1, le=100)):
    """Returns recent symptom assessments and disease predictions."""
    results = (
        records(db, SymptomAssessment)
        .order_by(SymptomAssessment.created_at.desc())
        .limit(limit)
        .all()
    )
    return results


@router.get("/{assessment_id}", response_model=AssessmentResponse)
def get_assessment(assessment_id: int, db: Database):
    """Retrieves a single assessment by ID."""
    record = (
        records(db, SymptomAssessment)
        .filter(SymptomAssessment.id == assessment_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return record
