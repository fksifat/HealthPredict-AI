from collections import Counter
from itertools import combinations
from typing import Annotated, Literal

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StrictBool, StringConstraints
from sqlalchemy import select

from backend.database import Database, records
from backend.models import Medicine, SymptomAssessment
from backend.services.gemini_service import ALERT, generate, has_red_flag
from backend.services.medicine_catalog import CATALOG

router = APIRouter(prefix="/medicines", tags=["Medicine Assistant"])
Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]
Condition = Literal[
    "Pregnancy or breastfeeding",
    "Liver disease",
    "Kidney disease",
    "Ulcer or bleeding history",
    "Asthma",
    "Other condition or uncertainty",
]
NSAIDS = {"Ibuprofen", "Naproxen"}
INTERACTIONS = {
    frozenset(
        NSAIDS
    ): "Both are NSAIDs. Combining them increases the risk of serious side effects such as stomach ulcers.",
    **{
        frozenset(
            [name, "Warfarin"]
        ): "This combination can increase bleeding risk. Contact the anticoagulation team for advice."
        for name in NSAIDS
    },
    **{
        frozenset(
            [name, "Warfarin"]
        ): "A possible interaction with warfarin needs review by the anticoagulation team."
        for name in ("Paracetamol", "Atorvastatin", "Omeprazole")
    },
}


class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    medicines: list[Name] = Field(default_factory=list, max_length=20)
    allergies: list[Name] = Field(default_factory=list, max_length=20)
    conditions: list[Condition] = Field(default_factory=list, max_length=6)
    age: int | None = Field(None, ge=0, le=125, strict=True)
    confirmed: StrictBool = False
    topic: Literal["Fever", "Headache", "Hay fever", "Heartburn"] | None = None
    assessment_id: int | None = Field(None, gt=0)


@router.get("")
def catalog(db: Database):
    entries = db.scalars(
        select(Medicine).where(Medicine.generic.in_(CATALOG)).order_by(Medicine.generic)
    )
    return [{"generic": row.generic, **row.info} for row in entries]


@router.post("/review")
def review(request: Review, db: Database):
    entries = catalog(db)
    names = {
        label.casefold(): m["generic"]
        for m in entries
        for label in [m["generic"], *m["brands"], *m.get("aliases", [])]
    }
    alerts = []
    blocked = []
    topic = request.topic
    age = request.age
    if request.assessment_id:
        assessment = (
            records(db, SymptomAssessment).filter_by(id=request.assessment_id).first()
        )
        if not assessment:
            raise HTTPException(404, "Assessment not found")
        age = assessment.age
        symptoms = assessment.symptoms
        fields = [
            assessment.primary_concern,
            *[s.get(k) for s in symptoms for k in ("name", "details", "duration")],
        ]
        if (
            assessment.is_emergency
            or assessment.overall_risk_level == "Critical"
            or any(has_red_flag(v) for v in fields)
        ):
            return {
                "alerts": [ALERT],
                "blocked": [],
                "options": [],
                "recognized": [],
                "unchecked": [],
            }
        if (
            assessment.overall_risk_level != "Low"
            or assessment.medical_history
            or len(symptoms) != 1
            or any(s.get("severity", 10) >= 7 for s in symptoms)
        ):
            blocked.append("This assessment needs clinician review.")
        topic = symptoms[0]["name"].strip().title() if len(symptoms) == 1 else None
    if (
        not request.medicines
        and not request.allergies
        and not topic
        and not request.assessment_id
    ):
        raise HTTPException(422, "Enter medicine names or choose a symptom topic.")
    unknown = [
        n for n in request.medicines + request.allergies if n.casefold() not in names
    ]
    if unknown:
        alerts.append(
            "Unrecognized names or formulations need pharmacist review: "
            + ", ".join(unknown)
        )
    meds = Counter(
        names[n.casefold()] for n in request.medicines if n.casefold() in names
    )
    allergies = {
        names[n.casefold()] for n in request.allergies if n.casefold() in names
    }
    for name, count in meds.items():
        if count > 1:
            alerts.append(
                f"Duplicate active ingredient: {name}. Verify all product labels."
            )
        if name in allergies:
            alerts.append(f"{name} matches a reported allergy.")
        elif name in NSAIDS and allergies & NSAIDS:
            alerts.append(f"{name} needs review because of a reported NSAID allergy.")
    unchecked = []
    for a, b in combinations(meds, 2):
        risk = INTERACTIONS.get(frozenset((a, b)))
        if risk:
            alerts.append(f"{a} + {b}: {risk}")
        else:
            unchecked.append(f"{a} + {b}")
    if age is not None and not 18 <= age < 65:
        blocked.append("This educational filter only covers adults aged 18 to 64.")
    for condition in request.conditions:
        blocked.append(f"{condition} requires individual review.")
    options = []
    if topic or request.assessment_id:
        if not request.confirmed or age is None:
            blocked.append(
                "Confirm age, medicines, allergies and health conditions first."
            )
        if meds:
            blocked.append(
                "Current medicines require a pharmacist to check any additional product."
            )
        if allergies:
            blocked.append("A reported allergy requires individual review.")
        matches = [m["generic"] for m in entries if topic in m.get("topics", [])]
        if not matches:
            blocked.append("This symptom is outside the reference catalog.")
        if not alerts and not blocked:
            options = matches
    return {
        "alerts": alerts,
        "blocked": blocked,
        "options": options,
        "recognized": list(meds),
        "unchecked": unchecked,
    }


class Question(BaseModel):
    generic: Name
    question: str = Field(min_length=1, max_length=400)
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Selection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sections: list[Literal["uses", "effects", "caution"]] = Field(max_length=3)


@router.post("/explain")
async def explain(
    request: Question,
    db: Database,
    x_gemini_api_key: str | None = Header(None, alias="X-Gemini-Api-Key"),
):
    if request.generic not in CATALOG:
        raise HTTPException(404, "Unknown ingredient")
    if has_red_flag(request.question):
        raise HTTPException(422, ALERT)
    info = db.get(Medicine, request.generic).info
    facts = {key: info[key] for key in ("uses", "effects", "caution")}
    db.rollback()
    selection = await generate(
        Selection,
        "Select only section names answering the question about this single ingredient. "
        "Return an empty list for dosage, treatment decisions, substitutions, other medicines or unsupported questions.",
        {"ingredient": request.generic, "question": request.question, "facts": facts},
        x_gemini_api_key,
    )
    # Only return reference text, never generated medicine names or clinical instructions.
    return {"passages": [facts[key] for key in dict.fromkeys(selection.sections)]}
