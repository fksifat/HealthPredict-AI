import json
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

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
