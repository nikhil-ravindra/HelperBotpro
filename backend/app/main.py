"""HelperBot API (FastAPI).

Run:  uvicorn app.main:app --reload
Docs: http://localhost:8000/docs
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import insights, llm_service, notify, pdfs, safety, scheduler, speech_service
from .config import get_settings
from .store import get_store

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("helperbot")


@asynccontextmanager
async def lifespan(_: FastAPI):
    scheduler.start()
    yield


app = FastAPI(title="HelperBot API", version="1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[get_settings().app_origin, "http://localhost:4173"], allow_methods=["*"], allow_headers=["*"])
MEDIA = Path(__file__).resolve().parent.parent / "media"
MEDIA.mkdir(exist_ok=True)
app.mount("/media", StaticFiles(directory=MEDIA), name="media")


@app.get("/health")
def health():
    s = get_settings()
    return {
        "ok": True,
        "llm": llm_service.available(),
        "speech": bool(s.sarvam_api_key),
        "supabase": bool(s.supabase_url),
        "embeddings": "sentence-transformers" if insights.using_embeddings() else "hashed bag of words (install requirements-ml.txt)",
        "twilio": bool(s.twilio_account_sid),
    }


# ---------------------------------------------------------------- chat
class ChatIn(BaseModel):
    elder_id: str
    text: str = Field(min_length=1, max_length=2000)
    lang: Literal["en", "kn", "hi", "ta", "te"] = "en"
    memory_summary: str = ""
    recent: list[dict] = []
    context: dict = {}


class ChatOut(BaseModel):
    reply: str
    audio_url: Optional[str] = None
    flag: Optional[str] = None
    actions: list[str] = []


QUESTION_WORDS = ("did", "do", "does", "is", "are", "was", "what", "when", "where", "who", "why", "how", "which", "has", "have", "can", "will")


@app.post("/chat", response_model=ChatOut)
async def chat(body: ChatIn):
    store = get_store()
    profile = store.profile(body.elder_id)
    store.log_message(body.elder_id, "elder", body.text, body.lang)
    if profile.get("memory_tracking", True) and (body.text.strip().endswith("?") or body.text.lower().startswith(QUESTION_WORDS)):
        store.log_question(body.elder_id, body.text, insights.embed([body.text])[0].tolist())

    # 1. Safety rules first, no AI involved
    kind = safety.detect(body.text)
    if kind:
        contacts = store.emergency_contacts(body.elder_id)
        f = contacts[0]["name"] if contacts else "your family"
        reply = safety.REPLIES[kind].format(n=profile.get("short_name", ""), f=f)
        summary = f"Said: “{body.text}”"
        store.add_alert(body.elder_id, safety.alert_type(kind), summary)
        if kind in ("chest", "fall", "scam", "low"):
            await notify.send_all(contacts, notify.compose(profile["name"], safety.alert_type(kind), summary, None))
        store.log_message(body.elder_id, "companion", reply, "en")
        return ChatOut(reply=reply, flag=kind, actions=["call_family"] if kind == "scam" else ["call_family", "call_112"])

    # 2. The companion
    if not llm_service.available():
        raise HTTPException(503, "No LLM configured. The app answers with its offline companion.")
    memory = body.memory_summary or str(profile.get("memory_summary", ""))
    try:
        reply = await llm_service.companion_reply(body.text, body.lang, memory, body.recent, body.context)
    except Exception as e:
        log.error("LLM failed: %s", e)
        raise HTTPException(503, "The companion is resting. The app answers offline.")
    store.log_message(body.elder_id, "companion", reply, body.lang)
    audio = await _safe_tts(reply, body.lang)
    actions = ["radio"] if any(w in body.text.lower() for w in ("song", "music", "radio")) else []
    return ChatOut(reply=reply, audio_url=audio, actions=actions)


# ---------------------------------------------------------------- speech
class TTSIn(BaseModel):
    text: str = Field(min_length=1, max_length=1500)
    lang: str = "en"


async def _safe_tts(text: str, lang: str) -> Optional[str]:
    try:
        return await speech_service.tts(text, lang)
    except Exception as e:
        log.error("TTS failed: %s", e)
        return None


@app.post("/tts")
async def tts(body: TTSIn):
    return {"audio_url": await _safe_tts(body.text, body.lang)}


@app.post("/stt")
async def stt(audio: UploadFile = File(...), lang: str = Form("en")):
    try:
        text = await speech_service.stt(await audio.read(), audio.filename or "speech.webm", lang)
    except Exception as e:
        log.error("STT failed: %s", e)
        text = None
    if text is None:
        raise HTTPException(503, "Speech to text is not configured. Use the browser's speech recognition.")
    return {"text": text}


# ---------------------------------------------------------------- medicines
@app.post("/medicines/extract")
async def extract(image: UploadFile = File(...)):
    """Prescription photo to a DRAFT list. Every item must be confirmed by a person in the UI."""
    data = await image.read()
    mime = image.content_type or "image/jpeg"
    if llm_service.available():
        try:
            return {"items": await llm_service.extract_prescription(data, mime), "source": "vision"}
        except Exception as e:
            log.error("vision extraction failed, trying Tesseract: %s", e)
    try:
        import io

        import pytesseract
        from PIL import Image

        text = pytesseract.image_to_string(Image.open(io.BytesIO(data)))
    except Exception as e:
        raise HTTPException(503, f"No OCR available: {e}")
    if llm_service.available():
        return {"items": await llm_service.parse_ocr_text(text), "source": "tesseract+llm"}
    return {"items": [], "raw_text": text, "source": "tesseract"}


@app.get("/medicines")
def list_medicines(elder_id: str = "demo"):
    return get_store().medicines(elder_id)


class MedicineIn(BaseModel):
    elder_id: str
    name: str
    dose: str
    purpose_plain: str = ""
    timing: list[Literal["morning", "afternoon", "evening", "night"]]
    with_food: Literal["with", "without", "any"] = "any"
    days: list[int] = []


@app.post("/medicines")
def add_medicine(m: MedicineIn):
    meds = get_store().medicines(m.elder_id)
    row = {"id": f"med_{len(meds) + 1}_{int(datetime.now().timestamp())}", **m.model_dump()}
    meds.append(row)
    return row


@app.patch("/medicines/{med_id}")
def patch_medicine(med_id: str, changes: dict):
    for m in get_store().medicines("demo"):
        if m["id"] == med_id:
            m.update({k: v for k, v in changes.items() if k in {"name", "dose", "purpose_plain", "timing", "with_food", "days"}})
            return m
    raise HTTPException(404, "Medicine not found")


@app.post("/doses/{dose_id}/taken")
def dose_taken(dose_id: str):
    get_store().set_dose(dose_id, "taken")
    return {"ok": True}


@app.post("/doses/{dose_id}/snooze")
def dose_snooze(dose_id: str):
    get_store().set_dose(dose_id, "snoozed")
    return {"ok": True}


async def _explain(name: str, dose: str, lang: str) -> dict:
    store = get_store()
    key = f"{name}|{dose}|{lang}".lower()
    if cached := store.get_explanation(key):
        return cached
    if not llm_service.available():
        raise HTTPException(503, "No LLM configured")
    ex = await llm_service.explain_medicine(name, dose, lang)
    ex["audio_url"] = await _safe_tts(f"{ex['purpose']} {ex['how']} {ex['watch']}", lang)
    ex["disclaimer"] = "Explanation only. Follow your doctor's instructions."
    store.put_explanation(key, ex)
    return ex


@app.get("/medicines/explain")
async def explain_by_name(name: str, dose: str = "", lang: str = "en"):
    return await _explain(name, dose, lang)


@app.get("/medicines/{med_id}/explain")
async def explain(med_id: str, lang: str = "en", elder_id: str = "demo"):
    med = next((m for m in get_store().medicines(elder_id) if m["id"] == med_id), None)
    if not med:
        raise HTTPException(404, "Medicine not found")
    return await _explain(med["name"], med["dose"], lang)


# ---------------------------------------------------------------- insights
def _insight_notes(elder_id: str) -> list[dict]:
    store = get_store()
    if not store.profile(elder_id).get("memory_tracking", True):
        return []
    week = datetime.now() - timedelta(days=7)
    qs = [insights.Question(q["text"], q["created_at"]) for q in store.questions_since(elder_id, week)]
    meds = {m["id"]: m["name"] for m in store.medicines(elder_id)}
    missed = [f"{meds.get(d['medicine_id'], 'Medicine')} ({d['slot']}, {d['scheduled_at']:%A})" for d in store.doses_since(elder_id, week) if d["status"] == "missed"]
    return insights.notes(qs, missed, store.night_messages_since(elder_id, week))


def _adherence(elder_id: str, days: int = 7) -> dict[str, int]:
    out: dict[str, int] = {}
    doses = get_store().doses_since(elder_id, datetime.now() - timedelta(days=days))
    for mid in {d["medicine_id"] for d in doses}:
        ds = [d for d in doses if d["medicine_id"] == mid and d["status"] in ("taken", "missed")]
        out[mid] = round(100 * sum(d["status"] == "taken" for d in ds) / len(ds)) if ds else 100
    return out


@app.get("/insights/{elder_id}")
def get_insights(elder_id: str):
    return {"notes": _insight_notes(elder_id), "method": "embeddings" if insights.using_embeddings() else "bag-of-words", "disclaimer": "Patterns worth mentioning to the doctor. Not a diagnosis."}


@app.get("/insights/{elder_id}/weekly.pdf")
def weekly_pdf(elder_id: str):
    store = get_store()
    pdf = pdfs.weekly_summary(store.profile(elder_id), store.medicines(elder_id), _adherence(elder_id), _insight_notes(elder_id), store.alerts_since(elder_id, datetime.now() - timedelta(days=7)))
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": 'inline; filename="helperbot-weekly-summary.pdf"'})


# ---------------------------------------------------------------- alerts
class SOSIn(BaseModel):
    elder_id: str
    elder_name: str
    type: Literal["sos", "fall", "inactivity", "scam", "chat_flag", "missed_dose"] = "sos"
    summary: str = ""
    location: Optional[dict] = None


@app.post("/alerts/sos")
async def sos(body: SOSIn):
    """No LLM on this path, by design."""
    store = get_store()
    store.add_alert(body.elder_id, body.type, body.summary, body.location)
    sent = await notify.send_all(store.emergency_contacts(body.elder_id), notify.compose(body.elder_name, body.type, body.summary, body.location))
    return {"notified": sent}


@app.post("/alerts/checkin")
def checkin(elder_id: str, mood: Literal["good", "okay", "low"] = "good"):
    get_store().log_message(elder_id, "elder", f"[check-in] {mood}", "en")
    return {"ok": True}


@app.post("/push/subscribe")
def push_subscribe(elder_id: str, subscription: dict):
    scheduler.PUSH_SUBSCRIPTIONS.setdefault(elder_id, []).append(subscription)
    return {"ok": True}


# ---------------------------------------------------------------- dashboard, doctor, stories
@app.get("/dashboard/{elder_id}")
def dashboard(elder_id: str):
    store = get_store()
    now = datetime.now()
    today0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today = [d for d in store.doses_since(elder_id, today0)]
    return {
        "profile": store.profile(elder_id),
        "today": {"due": sum(d["scheduled_at"] <= now for d in today), "taken": sum(d["status"] == "taken" for d in today), "missed": sum(d["status"] == "missed" for d in today)},
        "last_activity": store.last_activity(elder_id),
        "alerts": store.alerts_since(elder_id, now - timedelta(days=7)),
        "adherence": _adherence(elder_id),
        "notes": _insight_notes(elder_id)[:3],
    }


class ShareIn(BaseModel):
    elder_id: str
    days: int = Field(7, ge=1, le=30)


@app.post("/doctor-share")
def doctor_share(body: ShareIn):
    s = get_store().create_share(body.elder_id, body.days)
    return {"token": s["token"], "expires_at": s["expires_at"]}


@app.get("/doctor/{token}")
def doctor_view(token: str):
    store = get_store()
    share = store.get_share(token)
    if not share:
        raise HTTPException(404, "This link has expired.")
    eid = share["elder_id"]
    since = datetime.now() - timedelta(days=30)
    p = store.profile(eid)
    return {
        "patient": {"name": p["name"], "age": p.get("age"), "city": p.get("city")},
        "medicines": store.medicines(eid),
        "adherence_30d": _adherence(eid, 30),
        "memory_patterns": _insight_notes(eid),
        "alerts_30d": store.alerts_since(eid, since),
        "expires_at": share["expires_at"],
    }


class StoryIn(BaseModel):
    elder_id: str
    prompt: str
    raw_text: str


@app.post("/stories")
async def add_story(body: StoryIn):
    polished = body.raw_text
    if llm_service.available():
        try:
            polished = await llm_service.polish_story(body.raw_text, body.prompt)
        except Exception as e:
            log.error("polish failed: %s", e)
    get_store().add_story(body.elder_id, body.prompt, body.raw_text, polished)
    return {"polished_text": polished}


@app.get("/memory-book/{elder_id}.pdf")
def memory_book(elder_id: str):
    store = get_store()
    pdf = pdfs.memory_book(store.profile(elder_id), store.stories(elder_id))
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": 'inline; filename="memory-book.pdf"'})
