import json
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from backend import database, main
from backend.config import ROOT_DIR, settings
from backend.services import gemini_service as ai

OWNER = {"Authorization": "Bearer " + "a" * 32}
OTHER = {"Authorization": "Bearer " + "b" * 32}
PAYLOAD = {"age": 35, "gender": "Male", "symptoms": [{"name": "fatigue"}]}
SAMPLES = ROOT_DIR / "frontend/public/samples"
REPORT = {
    "title": "CBC",
    "readable": True,
    "patient_extracted_name": None,
    "report_date": None,
    "doctor_or_facility": None,
    "overall_risk_level": "Moderate",
    "detected_diagnoses": [],
    "abnormal_values": [],
    "prescriptions": [],
    "ai_summary": "Example only",
    "recommended_followups": [],
    "doctor_instructions": None,
}


@pytest.fixture
def client(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path}/test.db")
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(main, "engine", engine)
    monkeypatch.setattr(
        database, "SessionLocal", sessionmaker(engine, expire_on_commit=False)
    )
    monkeypatch.setattr(settings, "UPLOAD_PATH", tmp_path / "uploads")
    monkeypatch.setattr(
        settings,
        "APP_KEYS",
        {"owner": SecretStr("a" * 32), "other": SecretStr("b" * 32)},
    )
    monkeypatch.setattr(settings, "GEMINI_API_KEY", SecretStr(""))
    monkeypatch.setattr(
        ai.genai, "Client", MagicMock(side_effect=AssertionError("Unexpected AI call"))
    )
    with TestClient(main.app, headers=OWNER) as c:
        yield c


@pytest.fixture
def model(client, monkeypatch):
    mock = MagicMock()
    generate = AsyncMock()
    mock.return_value.aio.__aenter__.return_value.models.generate_content = generate
    monkeypatch.setattr(ai.genai, "Client", mock)
    monkeypatch.setattr(settings, "GEMINI_API_KEY", SecretStr("fake"))
    return generate


def upload(client, name="cbc.pdf", data=None, route="analyze"):
    if data is None:
        data = (SAMPLES / name).read_bytes()
    return client.post("/api/reports/" + route, files={"file": (name, data)})


def test_health_and_access(client):
    assert client.get("/api/health").json()["status"] == "healthy"
    assert client.get("/api/account").json() == {"owner": "owner"}
    client.headers.clear()
    for route in (
        "dashboard/stats",
        "reports/all",
        "symptoms/history",
        "chat/sessions",
    ):
        assert client.get("/api/" + route).status_code == 401
    assert (
        client.get(
            "/api/account", headers={"Authorization": "Bearer wrong"}
        ).status_code
        == 401
    )


@pytest.mark.parametrize("field", ["primary_concern", "name", "details"])
def test_emergency(client, field):
    data = json.loads(json.dumps(PAYLOAD))
    (data if field == "primary_concern" else data["symptoms"][0])[field] = "Chest pain"
    res = client.post("/api/symptoms/assess", json=data).json()
    assert res["is_emergency"] and not res["predicted_diseases"]
    assert client.get("/api/symptoms/history").json()[0]["symptoms"] == res["symptoms"]
    assert client.get("/api/dashboard/stats").json()["emergency_alerts_count"] == 1
    assert (
        client.get("/api/dashboard/stats", headers=OTHER).json()["total_assessments"]
        == 0
    )
    assert client.get("/api/symptoms/1", headers=OTHER).status_code == 404


def test_offline(client):
    assert client.post("/api/symptoms/assess", json=PAYLOAD).status_code == 503
    assert (
        client.post(
            "/api/chat/message", json={"session_id": "x", "message": "hello"}
        ).status_code
        == 503
    )
    assert client.get("/api/chat/sessions").json() == []
    assert upload(client).status_code == 503
    assert not settings.UPLOAD_PATH.exists()


def test_invalid_model_does_not_poison_history(client, model):
    model.return_value = SimpleNamespace(
        text='{"predicted_diseases":[{"name":"test"}]}'
    )
    assert client.post("/api/symptoms/assess", json=PAYLOAD).status_code == 502
    assert client.get("/api/symptoms/history").json() == []
    assert upload(client).status_code == 502
    assert client.get("/api/reports/all").json() == []
    assert not settings.UPLOAD_PATH.exists()


def test_assessment(client, model):
    model.return_value = SimpleNamespace(
        text=json.dumps(
            {
                "overall_risk_level": "Low",
                "is_emergency": False,
                "emergency_reason": None,
                "predicted_diseases": [{"name": "Example", "description": "Example"}],
                "recommended_tests": [],
                "immediate_actions": [],
                "lifestyle_diet_advice": [],
                "summary_markdown": "Example",
            }
        )
    )
    res = client.post("/api/symptoms/assess", json=PAYLOAD)
    assert res.status_code == 200
    assert res.json()["predicted_diseases"][0]["name"] == "Example"


@pytest.mark.parametrize(
    "name,value", [("cbc.pdf", "10.2 g/dL"), ("rx.pdf", "Amlodipine")]
)
def test_demo_preview(client, name, value):
    assert value in upload(client, name, route="preview").json()["text"]
    assert not settings.UPLOAD_PATH.exists()


def test_image_and_limits(client, monkeypatch):
    image = Image.new("RGB", (600, 120), "white")
    buf = BytesIO()
    image.save(buf, "PNG")
    assert upload(client, "blank.png", buf.getvalue()).status_code == 422
    ImageDraw.Draw(image).text((24, 28), "TEST REPORT 123", font_size=42, fill="black")
    buf = BytesIO()
    image.save(buf, "PNG")
    preview = upload(client, "report.png", buf.getvalue(), "preview").json()
    assert len(preview["stages"]) == 2
    assert upload(client, "bad.pdf", b"broken").status_code == 422
    assert upload(client, "bad.jpg", buf.getvalue()).status_code == 422
    assert upload(client, "bad.txt", b"bad").status_code == 400
    monkeypatch.setattr(settings, "MAX_FILE_SIZE_MB", 1)
    assert upload(client, "large.png", b"x" * (1024**2 + 1)).status_code == 413
    assert not settings.UPLOAD_PATH.exists()


def test_report_isolation(client, model):
    model.return_value = SimpleNamespace(text=json.dumps(dict(REPORT, readable=False)))
    assert upload(client).status_code == 422
    model.return_value = SimpleNamespace(text=json.dumps(REPORT))
    res = upload(client)
    assert res.status_code == 200
    (path,) = settings.UPLOAD_PATH.iterdir()
    assert "extracted_text" in res.json()
    assert "extracted_text" not in client.get("/api/reports/all").json()[0]
    assert (
        "extracted_text"
        not in client.get("/api/dashboard/stats").json()["recent_reports"][0]
    )
    assert client.get("/uploads/" + path.name).status_code == 404
    assert client.get("/api/reports/all", headers=OTHER).json() == []
    assert client.delete("/api/reports/1", headers=OTHER).status_code == 404
    assert (
        client.post(
            "/api/chat/message",
            headers=OTHER,
            json={"session_id": "abc", "message": "hello", "context_report_id": 1},
        ).status_code
        == 404
    )
    assert path.exists()
    assert client.delete("/api/reports/1").status_code == 200
    assert not path.exists()


def test_chat_context_and_isolation(client, model):
    for n in range(6):
        reply = client.post(
            "/api/chat/message", json={"session_id": "x", "message": f"chest pain {n}"}
        ).json()
        assert reply["is_emergency"]
    model.return_value = SimpleNamespace(
        text=json.dumps(
            {"reply": "Example", "is_emergency": False, "suggested_questions": []}
        )
    )
    assert (
        client.post(
            "/api/chat/message", json={"session_id": "x", "message": "hello"}
        ).status_code
        == 200
    )
    history = json.loads(model.await_args.kwargs["contents"][0])["history"]
    assert len(history) == 10 and history[0]["content"] == "chest pain 1"
    assert history[-2]["content"] == "chest pain 5"
    assert client.get("/api/chat/sessions", headers=OTHER).json() == []
    client.delete("/api/chat/history/x", headers=OTHER)
    assert client.get("/api/chat/sessions").json()[0]["message_count"] == 14
    assert len(client.get("/api/chat/history/x").json()) == 14


def test_legacy_migration_is_repeatable(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path}/legacy.db")
    monkeypatch.setattr(database, "engine", engine)
    with engine.begin() as conn:
        conn.exec_driver_sql(
            "CREATE TABLE chat_messages(id INTEGER PRIMARY KEY, content TEXT)"
        )
        conn.exec_driver_sql("INSERT INTO chat_messages VALUES(1, 'original')")
    database.init_db()
    database.init_db()
    with engine.connect() as conn:
        assert conn.exec_driver_sql(
            "SELECT owner,content FROM chat_messages"
        ).all() == [("owner", "original")]
    engine.dispose()


def test_model_timeout_retries_once(client, model, monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_MODEL", "primary")
    monkeypatch.setattr(settings, "GEMINI_FALLBACK_MODELS", ["primary", "backup"])
    model.side_effect = [TimeoutError(), SimpleNamespace(text=json.dumps(REPORT))]
    assert upload(client).status_code == 200
    assert [call.kwargs["model"] for call in model.await_args_list] == [
        "primary",
        "backup",
    ]


def test_validation(client):
    assert (
        client.post("/api/symptoms/assess", json={**PAYLOAD, "age": -1}).status_code
        == 422
    )
    assert (
        client.post(
            "/api/symptoms/assess", json={**PAYLOAD, "symptoms": [{"name": "  "}]}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/chat/message", json={"session_id": "x", "message": "  "}
        ).status_code
        == 422
    )
    assert client.get("/api/reports/all?limit=-1").status_code == 422


def test_medicine_catalog(client):
    result = client.get("/api/medicines")
    assert result.status_code == 200
    entries = {m["generic"]: m for m in result.json()}
    assert "Napa" in entries["Paracetamol"]["brands"]
    assert all(m["source"].startswith("https://www.nhs.uk/") for m in entries.values())
    assert all(m["brands"] and m["checked"] for m in entries.values())
    client.headers.clear()
    assert client.get("/api/medicines").status_code == 401
    assert client.post("/api/medicines/review", json={}).status_code == 401


def test_interactions(client):
    body = {
        "medicines": [
            " NAPA ",
            "Acetaminophen",
            "Warin",
            "flamex",
            "Sonap",
            "Ace Plus",
        ],
        "allergies": ["Advil"],
    }
    data = client.post("/api/medicines/review", json=body).json()
    messages = " ".join(data["alerts"])
    assert all(
        text in messages
        for text in [
            "Duplicate active ingredient: Paracetamol",
            "Ibuprofen matches",
            "NSAID allergy",
            "Warfarin + Ibuprofen",
            "Ibuprofen + Naproxen",
            "Ace Plus",
        ]
    )
    assert "Paracetamol + Ibuprofen" in data["unchecked"]
    assert data["options"] == []


@pytest.mark.parametrize(
    "change",
    [
        {"age": None},
        {"age": 7},
        {"age": 70},
        {"confirmed": False},
        {"conditions": ["Pregnancy or breastfeeding"]},
        {"conditions": ["Liver disease"]},
        {"conditions": ["Kidney disease"]},
        {"medicines": ["unknown"]},
        {"medicines": ["Ace"]},
        {"allergies": ["Napa"]},
    ],
)
def test_suppress_options(client, change):
    data = client.post(
        "/api/medicines/review",
        json={"age": 30, "confirmed": True, "topic": "Fever", **change},
    ).json()
    assert not data["options"] and (data["alerts"] or data["blocked"])


def test_symptom_topics_and_emergency(client):
    payload = {"age": 30, "confirmed": True, "topic": "Fever"}
    assert client.post("/api/medicines/review", json=payload).json()["options"] == [
        "Paracetamol"
    ]
    res = client.post(
        "/api/symptoms/assess", json={**PAYLOAD, "primary_concern": "chest pain"}
    )
    payload["assessment_id"] = res.json()["id"]
    reviewed = client.post("/api/medicines/review", json=payload).json()
    assert not reviewed["options"] and reviewed["alerts"] == [ai.ALERT]
    assert (
        client.post("/api/medicines/review", json=payload, headers=OTHER).status_code
        == 404
    )


def test_ai_can_only_select_facts(client, model):
    body = {"generic": "Cetirizine", "question": "What side effects are possible?"}
    model.return_value = SimpleNamespace(text='{"sections":["effects","effects"]}')
    answer = client.post("/api/medicines/explain", json=body).json()
    assert len(answer["passages"]) == 1 and "drowsiness" in answer["passages"][0]
    model.return_value = SimpleNamespace(
        text='{"sections":["effects"],"instruction":"invented treatment"}'
    )
    assert client.post("/api/medicines/explain", json=body).status_code == 502
    assert (
        client.post(
            "/api/medicines/explain", json={**body, "generic": "made-up"}
        ).status_code
        == 404
    )


def test_failed_delete_preserves_report(client, model, monkeypatch):
    model.return_value = SimpleNamespace(text=json.dumps(REPORT))
    report = upload(client).json()
    assert report["created_at"].endswith("Z")
    (path,) = settings.UPLOAD_PATH.iterdir()
    original = path.read_bytes()

    def fail_commit(self):
        raise RuntimeError("commit failed")

    with monkeypatch.context() as patch:
        patch.setattr(Session, "commit", fail_commit)
        with pytest.raises(RuntimeError, match="commit failed"):
            client.delete(f"/api/reports/{report['id']}")
    assert path.read_bytes() == original
    assert client.get(f"/api/reports/{report['id']}").status_code == 200


def test_signup_signin_and_record_isolation(client, monkeypatch):
    from backend.models import Account, LoginSession

    client.headers.pop("Authorization")
    credentials = {"username": "Student_1", "password": "a sample password!"}
    result = client.post("/api/auth/signup", json=credentials)
    assert result.status_code == 201
    assert result.json()["expires_in"] == 8 * 3600
    token = result.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/account", headers=headers).json() == {"owner": "student_1"}
    assert (
        client.post(
            "/api/auth/signup", json={**credentials, "username": "student_1"}
        ).status_code
        == 409
    )
    with database.SessionLocal() as db:
        assert credentials["password"] not in db.query(Account).one().password_hash
        assert token != db.query(LoginSession).one().digest
    assessment = client.post(
        "/api/symptoms/assess",
        headers=headers,
        json={**PAYLOAD, "primary_concern": "chest pain"},
    )
    assert assessment.status_code == 200
    second = client.post(
        "/api/auth/signup", json={**credentials, "username": "student_2"}
    ).json()
    for other in [OWNER, {"Authorization": "Bearer " + second["token"]}]:
        assert client.get("/api/symptoms/history", headers=other).json() == []
        assert client.get("/api/symptoms/1", headers=other).status_code == 404
    assert client.post("/api/auth/signout", headers=headers).status_code == 204
    assert client.get("/api/account", headers=headers).status_code == 401
    assert (
        client.post(
            "/api/auth/signin", json={**credentials, "password": "wrong"}
        ).status_code
        == 401
    )
    login = client.post("/api/auth/signin", json=credentials).json()
    new_headers = {"Authorization": "Bearer " + login["token"]}
    assert len(client.get("/api/symptoms/history", headers=new_headers).json()) == 1
    monkeypatch.setattr(database, "time", lambda: 10**11)
    assert client.get("/api/account", headers=new_headers).status_code == 401


def test_invalid_signup(client):
    for name, password, status in [
        ("Owner", "example test password", 409),
        ("other", "example test password", 409),
        ("user:123", "example test password", 400),
        ("example", "short", 400),
    ]:
        result = client.post(
            "/api/auth/signup", json={"username": name, "password": password}
        )
        assert result.status_code == status
        assert password not in result.text


def test_missing_duration_and_report_metadata(client, model):
    result = client.post(
        "/api/symptoms/assess", json={**PAYLOAD, "primary_concern": "chest pain"}
    ).json()
    assert result["symptoms"][0]["duration"] == "Unknown"
    model.return_value = SimpleNamespace(text=json.dumps(REPORT))
    assert upload(client).status_code == 200
    expected = round((SAMPLES / "cbc.pdf").stat().st_size / 1024, 2)
    assert client.get("/api/reports/all").json()[0]["file_size_kb"] == expected
    assert (
        client.get("/api/dashboard/stats").json()["recent_reports"][0]["file_size_kb"]
        == expected
    )


def test_whitespace_in_alerts(client):
    message = "chest    pain"
    reply = client.post(
        "/api/chat/message", json={"session_id": "demo", "message": message}
    )
    assert reply.json()["is_emergency"]
    result = client.post(
        "/api/medicines/explain", json={"generic": "Paracetamol", "question": message}
    )
    assert result.status_code == 422 and result.json()["detail"] == ai.ALERT


def test_rejected_requests_do_not_echo_inputs(client):
    private = "private example input"
    for route, body in [
        ("auth/signup", {"password": private}),
        ("symptoms/assess", {"primary_concern": private}),
        ("chat/message", {"session_id": "test", "message": [private]}),
    ]:
        result = client.post("/api/" + route, json=body)
        assert result.status_code == 422
        assert private not in result.text
        assert result.json()["detail"][0]["loc"]


def test_unsupported_image_format_is_rejected(client):
    buf = BytesIO()
    Image.new("RGB", (5, 5)).save(buf, "TIFF")
    assert upload(client, "scan.tif", buf.getvalue(), "preview").status_code == 400
    assert upload(client, "scan.png", buf.getvalue(), "preview").status_code == 422
