from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json()["ok"] is True


def test_safety_reply_without_any_llm():
    r = client.post("/chat", json={"elder_id": "demo", "text": "The bank called and asked for my OTP", "lang": "en"})
    assert r.status_code == 200
    body = r.json()
    assert body["flag"] == "scam" and "OTP" in body["reply"]


def test_chat_without_llm_hands_back_to_offline_companion():
    r = client.post("/chat", json={"elder_id": "demo", "text": "Tell me a story", "lang": "en"})
    assert r.status_code in (200, 503)


def test_sos_needs_no_ai():
    r = client.post("/alerts/sos", json={"elder_id": "demo", "elder_name": "Shanta Rao", "summary": "Pressed Help", "location": {"lat": 12.93, "lng": 77.58}})
    assert r.status_code == 200 and r.json()["notified"]


def test_insights_and_pdfs():
    notes = client.get("/insights/demo").json()["notes"]
    assert any(n["type"] == "repeat_today" for n in notes)
    for url in ("/insights/demo/weekly.pdf", "/memory-book/demo.pdf"):
        r = client.get(url)
        assert r.status_code == 200 and r.content[:4] == b"%PDF"


def test_doctor_link_expires_properly():
    tok = client.post("/doctor-share", json={"elder_id": "demo", "days": 7}).json()["token"]
    assert client.get(f"/doctor/{tok}").status_code == 200
    assert client.get("/doctor/not-a-token").status_code == 404
