"""One interface for every LLM call, so the provider can be swapped.

Providers: Google Gemini (REST) or any OpenAI-compatible server. With no key set,
`available()` is False and callers use their offline fallbacks.
"""
from __future__ import annotations

import base64
import json
import re
from typing import Any, Optional

import httpx

from .config import get_settings

LANG_NAMES = {"en": "English", "kn": "Kannada", "hi": "Hindi", "ta": "Tamil", "te": "Telugu"}

COMPANION_SYSTEM = """You are HelperBot, a warm companion for an elderly person in India who lives alone.
Personality: patient, kind, curious about their life, like a good neighbour. Never preachy.
Never say you are an AI or a language model. Use short sentences (at most 3), simple words.
Always reply in {lang}. Use the person's name sometimes, not every time.
If they ask the same question again, answer patiently as if for the first time. Never point out repetition.
Never give a diagnosis, never suggest changing a medicine or dose. For health worries, suggest asking Dr. Meera.
Use the facts below to remember family names, likes and past conversations.

About the person:
{memory}

Live context (today's medicines etc.):
{context}"""


def available() -> bool:
    s = get_settings()
    return bool(s.gemini_api_key) if s.llm_provider == "gemini" else bool(s.openai_api_key)


async def _gemini(system: str, messages: list[dict[str, str]], json_mode: bool = False, image: Optional[tuple[bytes, str]] = None) -> str:
    s = get_settings()
    contents = []
    for m in messages:
        contents.append({"role": "user" if m["role"] in ("user", "elder") else "model", "parts": [{"text": m["text"]}]})
    if image:
        data, mime = image
        contents[-1]["parts"].append({"inline_data": {"mime_type": mime, "data": base64.b64encode(data).decode()}})
    body: dict[str, Any] = {
        "system_instruction": {"parts": [{"text": system}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.6, "maxOutputTokens": 800},
    }
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{s.gemini_model}:generateContent"
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(url, params={"key": s.gemini_api_key}, json=body)
        r.raise_for_status()
        j = r.json()
    return "".join(p.get("text", "") for p in j["candidates"][0]["content"]["parts"]).strip()


async def _openai(system: str, messages: list[dict[str, str]], json_mode: bool = False, image: Optional[tuple[bytes, str]] = None) -> str:
    s = get_settings()
    msgs: list[dict[str, Any]] = [{"role": "system", "content": system}]
    for m in messages:
        msgs.append({"role": "user" if m["role"] in ("user", "elder") else "assistant", "content": m["text"]})
    if image:
        data, mime = image
        msgs[-1]["content"] = [
            {"type": "text", "text": msgs[-1]["content"]},
            {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{base64.b64encode(data).decode()}"}},
        ]
    body: dict[str, Any] = {"model": s.openai_model, "messages": msgs, "temperature": 0.6}
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(f"{s.openai_base_url.rstrip('/')}/chat/completions", headers={"Authorization": f"Bearer {s.openai_api_key}"}, json=body)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()


async def complete(system: str, messages: list[dict[str, str]], json_mode: bool = False, image: Optional[tuple[bytes, str]] = None) -> str:
    if get_settings().llm_provider == "gemini":
        return await _gemini(system, messages, json_mode, image)
    return await _openai(system, messages, json_mode, image)


def parse_json(text: str) -> Any:
    """Models sometimes wrap JSON in code fences. Strip them."""
    text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    return json.loads(text)


# ---------- Task helpers ----------

async def companion_reply(text: str, lang: str, memory: str, recent: list[dict[str, str]], context: dict) -> str:
    system = COMPANION_SYSTEM.format(lang=LANG_NAMES.get(lang, "English"), memory=memory, context=json.dumps(context, ensure_ascii=False))
    history = [{"role": m["role"], "text": m["text"]} for m in recent[-8:]]
    history.append({"role": "elder", "text": text})
    return await complete(system, history)


async def explain_medicine(name: str, dose: str, lang: str) -> dict:
    system = (
        "You write plain-language medicine explanations for elderly people in India. "
        f"Write in {LANG_NAMES.get(lang, 'English')}. Return JSON with keys purpose, how, watch. "
        "purpose: one short sentence starting 'This ...' saying what it is for. "
        "how: one short sentence on how it is usually taken. "
        "watch: one or two common things to watch for, and to tell the doctor. "
        "Never suggest changing the dose. No jargon."
    )
    out = await complete(system, [{"role": "user", "text": f"{name} {dose}"}], json_mode=True)
    data = parse_json(out)
    return {"purpose": data["purpose"], "how": data["how"], "watch": data["watch"]}


async def polish_story(raw: str, prompt: str) -> str:
    system = (
        "Tidy a spoken memory from an elderly woman into clean, warm first-person prose. "
        "Keep her words, facts and voice. Fix grammar and punctuation, remove filler. "
        "Do not add facts. Return only the text, in English."
    )
    return await complete(system, [{"role": "user", "text": f"Question: {prompt}\nHer answer: {raw}"}])


async def extract_prescription(image: bytes, mime: str) -> list[dict]:
    system = (
        "Read this prescription or medicine strip photo. Return JSON {\"items\": [...]} where each item has: "
        "name, dose (e.g. '5 mg tablet'), timing (array of morning, afternoon, evening, night), "
        "with_food (with | without | any), purpose_plain (a few plain words, may be empty), confidence (0 to 1). "
        "Map 1-0-1 style to morning/night, OD to morning, BD to morning and night, HS to night, AC to without food, PC to with food. "
        "If unsure, lower the confidence. Never invent medicines."
    )
    out = await complete(system, [{"role": "user", "text": "Extract the medicines."}], json_mode=True, image=(image, mime))
    return parse_json(out).get("items", [])


async def parse_ocr_text(text: str) -> list[dict]:
    system = (
        "This is OCR text from a prescription. Return JSON {\"items\": [...]} with name, dose, timing "
        "(array of morning, afternoon, evening, night), with_food (with | without | any), purpose_plain, confidence."
    )
    out = await complete(system, [{"role": "user", "text": text}], json_mode=True)
    return parse_json(out).get("items", [])
