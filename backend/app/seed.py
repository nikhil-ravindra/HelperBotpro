"""Demo data for Shanta Rao, matching frontend/src/lib/seed.ts.

Run `python -m app.seed` with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set to load
it into Supabase (users, links, medicines, a week of doses, chat, stories, notes).
Without Supabase, the in-memory demo store uses `build()` directly.
"""
from __future__ import annotations

from datetime import datetime, timedelta

ELDER_ID = "00000000-0000-4000-8000-000000000001"
ARUN_ID = "00000000-0000-4000-8000-000000000002"
KAVYA_ID = "00000000-0000-4000-8000-000000000003"
MEERA_ID = "00000000-0000-4000-8000-000000000004"

SLOT_TIME = {"morning": (8, 0), "afternoon": (13, 30), "evening": (19, 30), "night": (21, 30)}

MEDICINES = [
    {"id": "med_amlo", "name": "Amlodipine", "dose": "5 mg tablet", "purpose_plain": "Keeps your blood pressure steady", "timing": ["morning"], "days": [], "with_food": "any"},
    {"id": "med_metf", "name": "Metformin", "dose": "500 mg tablet", "purpose_plain": "Keeps your blood sugar under control", "timing": ["morning", "evening"], "days": [], "with_food": "with"},
    {"id": "med_ator", "name": "Atorvastatin", "dose": "10 mg tablet", "purpose_plain": "Lowers cholesterol and protects your heart", "timing": ["night"], "days": [], "with_food": "any"},
    {"id": "med_calc", "name": "Calcium with Vitamin D3", "dose": "500 mg tablet", "purpose_plain": "Keeps your bones strong", "timing": ["afternoon"], "days": [], "with_food": "with"},
    {"id": "med_vitd", "name": "Vitamin D3 sachet", "dose": "60,000 IU sachet", "purpose_plain": "Helps your body use calcium", "timing": ["morning"], "days": [6], "with_food": "with"},  # Python weekday: Sunday = 6
]

CONTACTS = [
    {"id": ARUN_ID, "name": "Arun", "relation": "Son", "phone": "+919845012345", "is_emergency": True},
    {"id": KAVYA_ID, "name": "Kavya", "relation": "Daughter", "phone": "+14165550134", "is_emergency": True},
    {"id": MEERA_ID, "name": "Dr. Meera", "relation": "Doctor", "phone": "+918026540000", "is_emergency": False},
]

PROFILE = {
    "id": ELDER_ID,
    "name": "Shanta Rao",
    "short_name": "Shanta",
    "age": 74,
    "city": "Jayanagar, Bengaluru",
    "language": "kn",
    "check_in_time": "10:00",
    "memory_tracking": True,
    "memory_summary": {
        "family": ["Arun, son, software manager in Pune, calls around 8 pm", "Kavya, daughter, lives in Toronto, calls on Sundays", "Late husband Ramesh, a school headmaster"],
        "likes": ["old Kannada film songs, especially Dr. Rajkumar", "her garden: jasmine, tulsi and curry leaves", "filter coffee"],
        "facts": ["Taught Kannada at a girls school in Mysuru for 31 years", "Keeps her shawls in the steel cupboard"],
    },
}

STORIES = [
    ("Tell me about your first job.", "My first job was teaching Kannada at the girls school in Mysuru. That was in 1972, and I was twenty years old. The headmistress was very strict, but when I got married she gave me a sari. The girls used to bring me jasmine flowers every morning."),
    ("How did you meet Ramesh?", "Our marriage was arranged, but we first met at a wedding in Chamarajanagar. He was very shy and did not speak a single word to me. Later he wrote me letters every week from Bangalore."),
    ("Who started the garden at home?", "Ramesh planted the first jasmine when Arun was born, in 1981. I added the tulsi and the curry leaves. The hibiscus came from my mother’s house."),
]


def _at(day: datetime, slot: str) -> datetime:
    h, m = SLOT_TIME[slot]
    return day.replace(hour=h, minute=m, second=0, microsecond=0)


def build(now: datetime | None = None) -> dict:
    now = now or datetime.now()
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    doses = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        for m in MEDICINES:
            if m["days"] and day.weekday() not in m["days"]:
                continue
            for slot in m["timing"]:
                at = _at(day, slot)
                if at > now:
                    status, responded = "pending", None
                elif (i == 4 and m["id"] == "med_metf" and slot == "evening") or (i == 2 and m["id"] == "med_ator" and slot == "night"):
                    status, responded = "missed", None
                else:
                    status, responded = "taken", at + timedelta(minutes=12)
                doses.append({"medicine_id": m["id"], "slot": slot, "scheduled_at": at, "status": status, "responded_at": responded})

    def d(days_ago: int, h: int, mi: int) -> datetime:
        return (today - timedelta(days=days_ago)).replace(hour=h, minute=mi)

    questions = [
        (d(6, 17, 10), "Did Kavya send any photos?"),
        (d(5, 9, 15), "What day is it today?"),
        (d(4, 9, 0), "Did I take my tablet?"),
        (d(4, 13, 20), "Has Arun called today?"),
        (d(3, 10, 30), "What day is it today?"),
        (d(3, 15, 45), "What day is it today?"),
        (d(3, 18, 20), "Did I take my tablet?"),
        (d(2, 2, 40), "Is it morning yet?"),
        (d(2, 11, 0), "Did I take my tablet?"),
        (d(1, 9, 30), "What day is it today?"),
        (d(1, 19, 50), "Has Arun called today?"),
        (now - timedelta(minutes=390), "Did I take my tablet?"),
        (now - timedelta(minutes=300), "Did I take my morning tablet?"),
        (now - timedelta(minutes=205), "What day is it today?"),
        (now - timedelta(minutes=150), "Did I take my tablet?"),
        (now - timedelta(minutes=70), "Did I take my tablets today?"),
    ]
    return {
        "profile": PROFILE,
        "medicines": MEDICINES,
        "contacts": CONTACTS,
        "doses": doses,
        "questions": [{"text": t, "created_at": at} for at, t in questions if at <= now],
        "messages": [{"role": "elder", "text": t, "created_at": at} for at, t in questions if at <= now],
        "stories": [{"prompt": p, "raw_text": t, "polished_text": t, "created_at": d(5 - 2 * i, 11, 0)} for i, (p, t) in enumerate(STORIES)],
        "alerts": [
            {"type": "missed_dose", "summary": "Metformin (evening) was not taken after 2 reminders.", "status": "resolved", "created_at": d(4, 20, 10), "location": None},
            {"type": "missed_dose", "summary": "Atorvastatin (night) was not taken after 2 reminders.", "status": "seen", "created_at": d(2, 22, 10), "location": None},
        ],
        "shares": {},
        "explanations": {},
    }


def load_into_supabase() -> None:  # pragma: no cover - needs a live project
    from .store import get_store, SupabaseStore

    store = get_store()
    if not isinstance(store, SupabaseStore):
        raise SystemExit("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.")
    store.seed(build())
    print("Seeded Shanta Rao's week into Supabase.")


if __name__ == "__main__":
    load_into_supabase()
