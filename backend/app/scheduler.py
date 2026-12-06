"""Background jobs with APScheduler (runs inside the FastAPI process).

* every minute: due medicine reminders go out as Web Push to the elder's device
  (the in-app takeover handles snoozes; this covers a closed app)
* every 5 minutes: inactivity check. If the elder has not been active since the
  check-in time and 30 minutes have passed, alert the emergency contacts.

On Supabase you can use pg_cron instead; the logic is the same.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from . import notify
from .seed import ELDER_ID
from .store import get_store

log = logging.getLogger("helperbot.scheduler")
scheduler = AsyncIOScheduler()
_checked_on: set[str] = set()
PUSH_SUBSCRIPTIONS: dict[str, list[dict]] = {}  # elder_id -> browser push subscriptions


async def reminder_tick() -> None:
    store = get_store()
    now = datetime.now()
    for d in store.doses_since(ELDER_ID, now - timedelta(minutes=1)):
        if d["status"] == "pending" and d["scheduled_at"] <= now:
            med = next((m for m in store.medicines(ELDER_ID) if m["id"] == d["medicine_id"]), None)
            for sub in PUSH_SUBSCRIPTIONS.get(ELDER_ID, []):
                notify.web_push(sub, "HelperBot", f"Time for your {med['name'] if med else 'medicine'}")


async def inactivity_tick() -> None:
    store = get_store()
    p = store.profile(ELDER_ID)
    now = datetime.now()
    h, m = map(int, p.get("check_in_time", "10:00").split(":"))
    check_at = now.replace(hour=h, minute=m, second=0, microsecond=0)
    key = f"{ELDER_ID}:{now:%Y-%m-%d}"
    if key in _checked_on or now < check_at + timedelta(minutes=30):
        return
    last = store.last_activity(ELDER_ID)
    _checked_on.add(key)
    if last and last >= check_at - timedelta(hours=4):
        return
    summary = f"No answer to the {p.get('check_in_time')} check-in."
    store.add_alert(ELDER_ID, "inactivity", summary)
    await notify.send_all(store.emergency_contacts(ELDER_ID), notify.compose(p["name"], "inactivity", summary, None))
    log.info("inactivity alert raised")


def start() -> None:
    if scheduler.running:
        return
    scheduler.add_job(reminder_tick, "interval", minutes=1, id="reminders")
    scheduler.add_job(inactivity_tick, "interval", minutes=5, id="inactivity")
    scheduler.start()
