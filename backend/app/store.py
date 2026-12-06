"""Data access. Supabase (Postgres + pgvector) when configured, otherwise an
in-memory store seeded with Shanta's week so every route works in a demo.

Both stores expose the same small set of methods used by main.py.
"""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta
from functools import lru_cache
from typing import Any, Optional

from .config import get_settings
from . import seed as seed_mod


class DemoStore:
    def __init__(self) -> None:
        self.db = seed_mod.build()

    # profile and contacts
    def profile(self, elder_id: str) -> dict:
        return self.db["profile"]

    def emergency_contacts(self, elder_id: str) -> list[dict]:
        return [c for c in self.db["contacts"] if c["is_emergency"]]

    def medicines(self, elder_id: str) -> list[dict]:
        return self.db["medicines"]

    # chat and questions
    def log_message(self, elder_id: str, role: str, text: str, lang: str) -> None:
        self.db["messages"].append({"role": role, "text": text, "lang": lang, "created_at": datetime.now()})

    def log_question(self, elder_id: str, text: str, embedding: Optional[list[float]]) -> None:
        self.db["questions"].append({"text": text, "created_at": datetime.now(), "embedding": embedding})

    def questions_since(self, elder_id: str, since: datetime) -> list[dict]:
        return [q for q in self.db["questions"] if q["created_at"] >= since]

    def night_messages_since(self, elder_id: str, since: datetime) -> list[datetime]:
        return [m["created_at"] for m in self.db["messages"] if m["role"] == "elder" and m["created_at"] >= since and m["created_at"].hour < 5]

    # doses
    def doses_since(self, elder_id: str, since: datetime) -> list[dict]:
        return [d for d in self.db["doses"] if d["scheduled_at"] >= since]

    def set_dose(self, dose_key: str, status: str) -> None:
        for d in self.db["doses"]:
            if f"{d['medicine_id']}_{d['scheduled_at']:%Y-%m-%d}_{d['slot']}" == dose_key:
                d["status"] = status
                d["responded_at"] = datetime.now()

    # alerts
    def add_alert(self, elder_id: str, type_: str, summary: str, location: Optional[dict] = None) -> dict:
        a = {"type": type_, "summary": summary, "status": "open", "created_at": datetime.now(), "location": location}
        self.db["alerts"].insert(0, a)
        return a

    def alerts_since(self, elder_id: str, since: datetime) -> list[dict]:
        return [a for a in self.db["alerts"] if a["created_at"] >= since]

    def last_activity(self, elder_id: str) -> Optional[datetime]:
        times = [m["created_at"] for m in self.db["messages"]] + [d["responded_at"] for d in self.db["doses"] if d.get("responded_at")]
        return max(times) if times else None

    # stories
    def stories(self, elder_id: str) -> list[dict]:
        return sorted(self.db["stories"], key=lambda s: s["created_at"])

    def add_story(self, elder_id: str, prompt: str, raw: str, polished: str) -> None:
        self.db["stories"].append({"prompt": prompt, "raw_text": raw, "polished_text": polished, "created_at": datetime.now()})

    # explanations cache
    def get_explanation(self, key: str) -> Optional[dict]:
        return self.db["explanations"].get(key)

    def put_explanation(self, key: str, value: dict) -> None:
        self.db["explanations"][key] = value

    # doctor shares
    def create_share(self, elder_id: str, days: int) -> dict:
        token = secrets.token_urlsafe(18)
        share = {"token": token, "elder_id": elder_id, "expires_at": datetime.now() + timedelta(days=days)}
        self.db["shares"][token] = share
        return share

    def get_share(self, token: str) -> Optional[dict]:
        s = self.db["shares"].get(token)
        return s if s and s["expires_at"] > datetime.now() else None


class SupabaseStore(DemoStore):  # pragma: no cover - needs a live project
    """Same interface, backed by Supabase. Uses the service role key on the server only;
    the browser talks to Supabase with the anon key and row-level security."""

    def __init__(self, url: str, key: str) -> None:
        from supabase import create_client

        self.sb = create_client(url, key)

    def _q(self, table: str):
        return self.sb.table(table)

    def profile(self, elder_id: str) -> dict:
        u = self._q("users").select("*").eq("id", elder_id).single().execute().data
        p = self._q("elder_profiles").select("*").eq("elder_id", elder_id).single().execute().data
        return {**u, **p, "short_name": u["name"].split()[0], "memory_summary": p.get("memory_summary") or {}}

    def emergency_contacts(self, elder_id: str) -> list[dict]:
        rows = self._q("care_links").select("relation, is_emergency_contact, users!care_links_caregiver_id_fkey(name, phone)").eq("elder_id", elder_id).eq("is_emergency_contact", True).execute().data
        return [{"name": r["users"]["name"], "phone": r["users"]["phone"], "relation": r["relation"]} for r in rows]

    def medicines(self, elder_id: str) -> list[dict]:
        return self._q("medicines").select("*").eq("elder_id", elder_id).execute().data

    def log_message(self, elder_id: str, role: str, text: str, lang: str) -> None:
        self._q("messages").insert({"elder_id": elder_id, "role": role, "text": text, "lang": lang}).execute()

    def log_question(self, elder_id: str, text: str, embedding: Optional[list[float]]) -> None:
        self._q("question_log").insert({"elder_id": elder_id, "text": text, "embedding": embedding}).execute()

    def questions_since(self, elder_id: str, since: datetime) -> list[dict]:
        rows = self._q("question_log").select("text, created_at").eq("elder_id", elder_id).gte("created_at", since.isoformat()).execute().data
        return [{"text": r["text"], "created_at": datetime.fromisoformat(r["created_at"]).replace(tzinfo=None)} for r in rows]

    def night_messages_since(self, elder_id: str, since: datetime) -> list[datetime]:
        rows = self._q("messages").select("created_at").eq("elder_id", elder_id).eq("role", "elder").gte("created_at", since.isoformat()).execute().data
        ts = [datetime.fromisoformat(r["created_at"]).replace(tzinfo=None) for r in rows]
        return [t for t in ts if t.hour < 5]

    def doses_since(self, elder_id: str, since: datetime) -> list[dict]:
        rows = self._q("dose_events").select("*, medicines!inner(elder_id)").eq("medicines.elder_id", elder_id).gte("scheduled_at", since.isoformat()).execute().data
        for r in rows:
            r["scheduled_at"] = datetime.fromisoformat(r["scheduled_at"]).replace(tzinfo=None)
        return rows

    def set_dose(self, dose_id: str, status: str) -> None:
        self._q("dose_events").update({"status": status, "responded_at": datetime.utcnow().isoformat()}).eq("id", dose_id).execute()

    def add_alert(self, elder_id: str, type_: str, summary: str, location: Optional[dict] = None) -> dict:
        return self._q("alerts").insert({"elder_id": elder_id, "type": type_, "summary": summary, "location": location, "status": "open"}).execute().data[0]

    def alerts_since(self, elder_id: str, since: datetime) -> list[dict]:
        return self._q("alerts").select("*").eq("elder_id", elder_id).gte("created_at", since.isoformat()).order("created_at", desc=True).execute().data

    def last_activity(self, elder_id: str) -> Optional[datetime]:
        r = self._q("messages").select("created_at").eq("elder_id", elder_id).order("created_at", desc=True).limit(1).execute().data
        return datetime.fromisoformat(r[0]["created_at"]).replace(tzinfo=None) if r else None

    def stories(self, elder_id: str) -> list[dict]:
        return self._q("life_stories").select("*").eq("elder_id", elder_id).order("created_at").execute().data

    def add_story(self, elder_id: str, prompt: str, raw: str, polished: str) -> None:
        self._q("life_stories").insert({"elder_id": elder_id, "prompt": prompt, "raw_text": raw, "polished_text": polished}).execute()

    def get_explanation(self, key: str) -> Optional[dict]:
        return None  # cached on medicines.explanation_by_lang; see main.explain

    def put_explanation(self, key: str, value: dict) -> None:
        return None

    def create_share(self, elder_id: str, days: int) -> dict:
        token = secrets.token_urlsafe(18)
        exp = datetime.utcnow() + timedelta(days=days)
        self._q("doctor_shares").insert({"token": token, "elder_id": elder_id, "expires_at": exp.isoformat()}).execute()
        return {"token": token, "elder_id": elder_id, "expires_at": exp}

    def get_share(self, token: str) -> Optional[dict]:
        r = self._q("doctor_shares").select("*").eq("token", token).gt("expires_at", datetime.utcnow().isoformat()).execute().data
        return r[0] if r else None

    def seed(self, data: dict[str, Any]) -> None:
        p = data["profile"]
        self._q("users").upsert({"id": p["id"], "role": "elder", "name": p["name"], "language": p["language"], "text_size": 2}).execute()
        self._q("elder_profiles").upsert({"elder_id": p["id"], "memory_summary": p["memory_summary"], "check_in_time": p["check_in_time"], "memory_tracking": True}).execute()
        for c in data["contacts"]:
            role = "doctor" if c["relation"] == "Doctor" else "caregiver"
            self._q("users").upsert({"id": c["id"], "role": role, "name": c["name"], "phone": c["phone"], "language": "en"}).execute()
            self._q("care_links").upsert({"elder_id": p["id"], "caregiver_id": c["id"], "relation": c["relation"], "is_emergency_contact": c["is_emergency"]}).execute()
        ids = {}
        for m in data["medicines"]:
            row = self._q("medicines").insert({"elder_id": p["id"], "name": m["name"], "dose": m["dose"], "purpose_plain": m["purpose_plain"], "timing": m["timing"], "with_food": m["with_food"]}).execute().data[0]
            ids[m["id"]] = row["id"]
        self._q("dose_events").insert([{"medicine_id": ids[d["medicine_id"]], "scheduled_at": d["scheduled_at"].isoformat(), "status": d["status"], "responded_at": d["responded_at"].isoformat() if d["responded_at"] else None} for d in data["doses"]]).execute()
        from .insights import embed

        qs = data["questions"]
        vecs = embed([q["text"] for q in qs])
        self._q("question_log").insert([{"elder_id": p["id"], "text": q["text"], "created_at": q["created_at"].isoformat(), "embedding": v.tolist()} for q, v in zip(qs, vecs)]).execute()
        self._q("life_stories").insert([{"elder_id": p["id"], **{k: (v.isoformat() if isinstance(v, datetime) else v) for k, v in s.items()}} for s in data["stories"]]).execute()


@lru_cache
def get_store() -> DemoStore:
    s = get_settings()
    if s.supabase_url and s.supabase_service_role_key:
        return SupabaseStore(s.supabase_url, s.supabase_service_role_key)
    return DemoStore()
