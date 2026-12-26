from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, Column, DateTime, Float, Integer, String, Text

from backend.database import Base


def utc_now():
    return datetime.now(UTC)


class SymptomAssessment(Base):
    __tablename__ = "symptom_assessments"
    owner = Column(String(64), nullable=False, index=True)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    created_at = Column(DateTime, default=utc_now, index=True)

    # Patient profile & vitals
    patient_name = Column(String(100), nullable=True, default="Anonymous Patient")
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    vitals = Column(
        JSON, nullable=True, default=dict
    )  # {bp, heart_rate, temp, glucose, spo2}
    medical_history = Column(
        JSON, nullable=True, default=list
    )  # ["Hypertension", "Type 2 Diabetes"]
    lifestyle_factors = Column(
        JSON, nullable=True, default=dict
    )  # {smoking, alcohol, activity_level}

    # Symptoms Input
    symptoms = Column(
        JSON, nullable=False, default=list
    )  # [{"name": "fever", "severity": 7, "duration": "3 days"}]
    primary_concern = Column(Text, nullable=True)

    # AI Diagnosis Predictions & Suggestions
    overall_risk_level = Column(
        String(20), default="Low"
    )  # Low, Moderate, High, Critical
    is_emergency = Column(Boolean, default=False)
    emergency_reason = Column(Text, nullable=True)

    predicted_diseases = Column(JSON, nullable=False, default=list)

    recommended_tests = Column(JSON, nullable=False, default=list)
    # [{"name": "Chest X-Ray", "type": "Imaging", "urgency": "High", "reason": "..."}]

    immediate_actions = Column(JSON, nullable=False, default=list)
    # ["Consult a physician within 24 hours", "Stay hydrated"]

    lifestyle_diet_advice = Column(JSON, nullable=False, default=list)

    summary_markdown = Column(Text, nullable=True)


class MedicalReport(Base):
    __tablename__ = "medical_reports"
    owner = Column(String(64), nullable=False, index=True)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    created_at = Column(DateTime, default=utc_now, index=True)

    title = Column(String(200), nullable=False, default="Medical Document")
    report_type = Column(
        String(50), default="lab_report"
    )  # lab_report, prescription, imaging, other
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_kb = Column(Float, default=0.0)

    # Extracted content
    extracted_text = Column(Text, nullable=True)
    patient_extracted_name = Column(String(100), nullable=True)
    report_date = Column(String(50), nullable=True)
    doctor_or_facility = Column(String(150), nullable=True)

    # AI Analysis
    overall_risk_level = Column(
        String(20), default="Normal"
    )  # Normal, Moderate, High, Critical
    detected_diagnoses = Column(JSON, nullable=False, default=list)
    # [{"condition": "Anemia", "confidence": "High", "detail": "Hemoglobin is below normal reference limit"}]

    abnormal_values = Column(JSON, nullable=False, default=list)
    # [{"parameter": "Hemoglobin", "observed_value": "9.2", "normal_range": "12.0 - 15.5 g/dL", "status": "Low"}]

    prescriptions = Column(JSON, nullable=False, default=list)
    # [{"medicine": "Amoxicillin", "dosage": "500mg", "frequency": "3 times/day", "duration": "7 days", "instructions": "After meals"}]

    ai_summary = Column(Text, nullable=True)
    recommended_followups = Column(JSON, nullable=False, default=list)
    doctor_instructions = Column(Text, nullable=True)


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    owner = Column(String(64), nullable=False, index=True)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    session_id = Column(String(100), nullable=False, index=True)
    created_at = Column(DateTime, default=utc_now, index=True)

    sender = Column(String(20), nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)

    is_emergency = Column(Boolean, default=False)
    suggested_questions = Column(JSON, nullable=True, default=list)
    sources = Column(JSON, nullable=True, default=list)


class Medicine(Base):
    """Shared, source-controlled reference data. Contains no patient information."""

    __tablename__ = "medicine_catalog"
    generic = Column(String(64), primary_key=True)
    info = Column(JSON, nullable=False)


class Account(Base):
    __tablename__ = "accounts"
    id = Column(String(40), primary_key=True)
    username = Column(String(32), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)


class LoginSession(Base):
    __tablename__ = "login_sessions"
    digest = Column(String(64), primary_key=True)
    account_id = Column(String(40), nullable=False)
    expires = Column(Integer, nullable=False, index=True)
