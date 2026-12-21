from fastapi import APIRouter, Header, HTTPException
from sqlalchemy import func

from backend.database import Database, records
from backend.models import ChatMessage, MedicalReport, SymptomAssessment
from backend.schemas import ChatMessageCreate, ChatMessageResponse, ChatSessionItem
from backend.services.gemini_service import generate_chat_reply_ai

router = APIRouter(prefix="/chat", tags=["Medical Chatbot"])


@router.post("/message", response_model=ChatMessageResponse)
async def send_chat_message(
    request: ChatMessageCreate,
    db: Database,
    x_gemini_api_key: str | None = Header(None, alias="X-Gemini-Api-Key"),
):
    """
    Sends a message to the AI Medical Assistant.
    Can incorporate context from a recent symptom assessment or medical report.
    """
    # Fetch recent chat history in this session
    history_records = (
        records(db, ChatMessage)
        .filter(ChatMessage.session_id == request.session_id)
        .order_by(ChatMessage.id.desc())
        .limit(10)
        .all()
    )
    history = [
        {"sender": m.sender, "content": m.content} for m in reversed(history_records)
    ]

    # Assemble contextual data if referenced
    context_data = {}
    if request.context_assessment_id:
        assessment = (
            records(db, SymptomAssessment)
            .filter(SymptomAssessment.id == request.context_assessment_id)
            .first()
        )
        if not assessment:
            raise HTTPException(404, "Assessment not found")
        context_data["symptom_assessment"] = {
            "age": assessment.age,
            "gender": assessment.gender,
            "symptoms": assessment.symptoms,
            "overall_risk": assessment.overall_risk_level,
            "predicted_diseases": assessment.predicted_diseases,
            "recommended_tests": assessment.recommended_tests,
        }

    if request.context_report_id:
        report = (
            records(db, MedicalReport)
            .filter(MedicalReport.id == request.context_report_id)
            .first()
        )
        if not report:
            raise HTTPException(404, "Report not found")
        context_data["medical_report"] = {
            "title": report.title,
            "type": report.report_type,
            "diagnoses": report.detected_diagnoses,
            "abnormal_values": report.abnormal_values,
            "prescriptions": report.prescriptions,
        }

    # Save User message
    user_msg_db = ChatMessage(
        owner=db.info["owner"],
        session_id=request.session_id,
        sender="user",
        content=request.message,
    )
    db.rollback()  # Release the read transaction during the model request.

    # Generate AI Assistant response
    ai_reply_data = await generate_chat_reply_ai(
        history=history,
        user_message=request.message,
        context_data=context_data or None,
        api_key=x_gemini_api_key,
    )

    assistant_msg_db = ChatMessage(
        owner=db.info["owner"],
        session_id=request.session_id,
        sender="assistant",
        content=ai_reply_data.reply,
        is_emergency=ai_reply_data.is_emergency,
        suggested_questions=ai_reply_data.suggested_questions,
    )
    db.add_all([user_msg_db, assistant_msg_db])
    db.commit()
    db.refresh(assistant_msg_db)

    return assistant_msg_db


@router.get("/history/{session_id}", response_model=list[ChatMessageResponse])
def get_chat_history(session_id: str, db: Database):
    """Fetches full chat history for a session."""
    return (
        records(db, ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.id.asc())
        .all()
    )


@router.get("/sessions", response_model=list[ChatSessionItem])
def list_chat_sessions(db: Database):
    """Lists distinct chat sessions with summary info."""
    sessions = (
        records(db, ChatMessage)
        .with_entities(
            func.max(ChatMessage.id).label("last_id"), func.count().label("total")
        )
        .group_by(ChatMessage.session_id)
        .subquery()
    )
    rows = (
        records(db, ChatMessage)
        .join(sessions, ChatMessage.id == sessions.c.last_id)
        .add_columns(sessions.c.total)
        .order_by(ChatMessage.id.desc())
    )
    return [
        ChatSessionItem(
            session_id=msg.session_id,
            last_message=msg.content[:80],
            message_count=count,
            updated_at=msg.created_at,
        )
        for msg, count in rows
    ]


@router.delete("/history/{session_id}")
def clear_chat_history(session_id: str, db: Database):
    """Clears conversation history for a session."""
    records(db, ChatMessage).filter(ChatMessage.session_id == session_id).delete()
    db.commit()
    return {"message": "Chat history cleared"}
