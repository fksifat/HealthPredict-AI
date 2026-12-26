from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

# SQLite drops timezone information from our UTC timestamps.
UTCTimestamp = Annotated[
    datetime,
    AfterValidator(lambda value: value if value.tzinfo else value.replace(tzinfo=UTC)),
]

# --- Symptom & Assessment Schemas ---


class SymptomItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(
        ...,
        min_length=1,
        max_length=160,
        description="Name of the symptom (e.g., headache, dry cough)",
    )
    severity: int = Field(5, ge=1, le=10, description="Severity from 1 to 10")
    duration: str = Field(
        "Unknown", description="Duration of symptom (e.g. 2 days, 1 week)"
    )
    details: str | None = Field(None, description="Optional extra details")


class VitalsInput(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    systolic_bp: int | None = Field(
        None, gt=0, description="Systolic Blood Pressure (mmHg)"
    )
    diastolic_bp: int | None = Field(
        None, gt=0, description="Diastolic Blood Pressure (mmHg)"
    )
    heart_rate: int | None = Field(None, gt=0, description="Heart rate (bpm)")
    temperature: float | None = Field(None, description="Body Temperature (°F or °C)")
    temperature_unit: Literal["F", "C"] = "F"
    blood_glucose: float | None = Field(
        None, gt=0, description="Blood glucose level (mg/dL or mmol/L)"
    )
    blood_glucose_type: str | None = None
    blood_glucose_unit: Literal["mg/dL", "mmol/L"] = "mg/dL"
    oxygen_saturation: int | None = Field(
        None, ge=0, le=100, description="SpO2 percentage"
    )
    weight_kg: float | None = None
    height_cm: float | None = None


class LifestyleInput(BaseModel):
    smoking: str | None = None
    alcohol: str | None = None
    activity_level: str | None = None
    stress_level: str | None = None


class SymptomAssessmentRequest(BaseModel):
    patient_name: str | None = Field("Patient", max_length=100)
    age: int = Field(..., ge=0, le=125)
    gender: str = Field(
        ..., min_length=1, max_length=20, description="Male, Female, or Other"
    )
    symptoms: list[SymptomItem] = Field(..., min_length=1, max_length=50)
    primary_concern: str | None = None
    vitals: VitalsInput | None = None
    medical_history: list[str] | None = []
    lifestyle: LifestyleInput | None = None


class PredictedDisease(BaseModel):
    name: str
    risk_level: str = Field("Moderate", description="Low, Moderate, High, Critical")
    description: str
    why_suspected: str | None = None
    differential_diagnosis: str | None = None


class RecommendedTest(BaseModel):
    name: str
    category: str = "Blood Test"
    urgency: str = "Routine"
    purpose: str


class AssessmentResult(BaseModel):
    overall_risk_level: Literal["Low", "Moderate", "High", "Critical"]
    is_emergency: bool
    emergency_reason: str | None
    predicted_diseases: list[PredictedDisease]
    recommended_tests: list[RecommendedTest]
    immediate_actions: list[str]
    lifestyle_diet_advice: list[str]
    summary_markdown: str = Field(min_length=1)


class AssessmentResponse(AssessmentResult):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: UTCTimestamp
    patient_name: str | None
    age: int | None
    gender: str | None
    symptoms: list[SymptomItem]
    primary_concern: str | None


# --- Medical Report / Prescription Analyzer Schemas ---


class AbnormalValue(BaseModel):
    parameter: str
    observed_value: str
    normal_range: str
    status: str
    clinical_significance: str | None = None


class DetectedDiagnosis(BaseModel):
    condition: str
    confidence: str
    detail: str


class PrescriptionMedicine(BaseModel):
    medicine: str
    dosage: str | None = None
    frequency: str | None = None
    duration: str | None = None
    instructions: str | None = None
    purpose: str | None = None


class ReportResult(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    patient_extracted_name: str | None = Field(max_length=100)
    report_date: str | None = Field(max_length=50)
    doctor_or_facility: str | None = Field(max_length=150)
    overall_risk_level: Literal["Normal", "Moderate", "High", "Critical"]
    detected_diagnoses: list[DetectedDiagnosis]
    abnormal_values: list[AbnormalValue]
    prescriptions: list[PrescriptionMedicine]
    ai_summary: str = Field(min_length=1)
    recommended_followups: list[str]
    doctor_instructions: str | None


class DocumentResult(ReportResult):
    readable: bool


class ChatResult(BaseModel):
    reply: str = Field(min_length=1)
    is_emergency: bool
    suggested_questions: list[str]


class ReportSummary(ReportResult):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: UTCTimestamp
    report_type: str
    file_name: str
    file_size_kb: float | None = None


class ReportAnalysisResponse(ReportSummary):
    extracted_text: str | None


# --- Chatbot Schemas ---


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    session_id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,100}$")
    message: str = Field(min_length=1, max_length=8000)
    context_assessment_id: int | None = None
    context_report_id: int | None = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: str
    sender: str
    content: str
    created_at: UTCTimestamp
    is_emergency: bool = False
    suggested_questions: list[str] | None = []


class ChatSessionItem(BaseModel):
    session_id: str
    last_message: str
    message_count: int
    updated_at: UTCTimestamp


# --- Dashboard Analytics ---


class DashboardStats(BaseModel):
    total_assessments: int
    total_reports: int
    total_chats: int
    emergency_alerts_count: int
    recent_assessments: list[AssessmentResponse]
    recent_reports: list[ReportSummary]
    risk_distribution: dict[str, int]
    top_predicted_conditions: list[dict[str, Any]]
    common_recommended_tests: list[dict[str, Any]]
