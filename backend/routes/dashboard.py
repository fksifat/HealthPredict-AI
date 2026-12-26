from collections import Counter

from fastapi import APIRouter
from sqlalchemy.orm import defer

from backend.database import Database, records
from backend.models import ChatMessage, MedicalReport, SymptomAssessment
from backend.schemas import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard Analytics & Overview"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Database):
    """
    Returns aggregated health dashboard metrics, risk distributions,
    recent assessments, recent analyzed lab reports, and test stats.
    """
    total_assessments = records(db, SymptomAssessment).count()
    total_reports = records(db, MedicalReport).count()
    total_chats = records(db, ChatMessage).count()
    emergency_alerts_count = (
        records(db, SymptomAssessment)
        .filter(SymptomAssessment.is_emergency.is_(True))
        .count()
    )

    recent_assessments_db = (
        records(db, SymptomAssessment)
        .order_by(SymptomAssessment.created_at.desc())
        .limit(5)
        .all()
    )

    recent_reports_db = (
        records(db, MedicalReport)
        .options(defer(MedicalReport.extracted_text))
        .order_by(MedicalReport.created_at.desc())
        .limit(5)
        .all()
    )

    # Compute risk distribution
    all_assessments = (
        records(db, SymptomAssessment)
        .with_entities(
            SymptomAssessment.overall_risk_level,
            SymptomAssessment.predicted_diseases,
            SymptomAssessment.recommended_tests,
        )
        .all()
    )
    risk_counter = Counter()
    for a in all_assessments:
        risk_counter[a.overall_risk_level or "Low"] += 1

    risk_distribution = {
        "Low": risk_counter.get("Low", 0),
        "Moderate": risk_counter.get("Moderate", 0),
        "High": risk_counter.get("High", 0),
        "Critical": risk_counter.get("Critical", 0),
    }

    # Extract top predicted conditions
    condition_counter = Counter()
    for a in all_assessments:
        if isinstance(a.predicted_diseases, list):
            for d in a.predicted_diseases:
                if isinstance(d, dict) and "name" in d:
                    condition_counter[d["name"]] += 1

    top_predicted = [
        {"name": name, "count": count}
        for name, count in condition_counter.most_common(5)
    ]

    # Extract common recommended tests
    test_counter = Counter()
    for a in all_assessments:
        if isinstance(a.recommended_tests, list):
            for t in a.recommended_tests:
                if isinstance(t, dict) and "name" in t:
                    test_counter[t["name"]] += 1

    common_tests = [
        {"name": name, "count": count} for name, count in test_counter.most_common(5)
    ]

    return DashboardStats(
        total_assessments=total_assessments,
        total_reports=total_reports,
        total_chats=total_chats,
        emergency_alerts_count=emergency_alerts_count,
        recent_assessments=recent_assessments_db,
        recent_reports=recent_reports_db,
        risk_distribution=risk_distribution,
        top_predicted_conditions=top_predicted,
        common_recommended_tests=common_tests,
    )
