"""Messages to the family. Plain HTTP to Twilio, no AI anywhere on this path.

Without Twilio credentials, messages are printed to the server log so the demo
still shows what would have been sent.
"""
from __future__ import annotations

import json
import logging
from typing import Optional

import httpx

from .config import get_settings

log = logging.getLogger("helperbot.notify")


def compose(elder_name: str, kind: str, summary: str, location: Optional[dict]) -> str:
    where = f" Location: https://maps.google.com/?q={location['lat']},{location['lng']}" if location else ""
    head = {
        "sos": f"HELP: {elder_name} pressed the Help button.",
        "inactivity": f"{elder_name} has not answered the morning check-in.",
        "fall": f"{elder_name}'s phone detected a possible fall.",
        "scam": f"{elder_name} may be talking to a scam caller.",
        "chat_flag": f"{elder_name} said something worrying to HelperBot.",
        "missed_dose": f"{elder_name} missed a medicine.",
    }.get(kind, f"Alert for {elder_name}.")
    summary = (summary.strip().rstrip(".") + ".") if summary.strip() else ""
    return f"{head} {summary}{where} Please call her. (HelperBot)".replace("  ", " ")


async def send_all(contacts: list[dict], body: str) -> list[str]:
    s = get_settings()
    sent: list[str] = []
    if not (s.twilio_account_sid and s.twilio_auth_token):
        for c in contacts:
            log.warning("[demo, not sent] to %s %s: %s", c["name"], c["phone"], body)
            sent.append(f"{c['name']} (logged)")
        return sent
    url = f"https://api.twilio.com/2010-04-01/Accounts/{s.twilio_account_sid}/Messages.json"
    async with httpx.AsyncClient(timeout=15, auth=(s.twilio_account_sid, s.twilio_auth_token)) as client:
        for c in contacts:
            for channel_from, to in ((s.twilio_whatsapp_from, f"whatsapp:{c['phone']}"), (s.twilio_sms_from, c["phone"])):
                if not channel_from:
                    continue
                try:
                    r = await client.post(url, data={"From": channel_from, "To": to, "Body": body})
                    r.raise_for_status()
                    sent.append(f"{c['name']} via {'WhatsApp' if to.startswith('whatsapp') else 'SMS'}")
                    break  # one channel per person is enough
                except httpx.HTTPError as e:
                    log.error("Twilio send to %s failed: %s", to, e)
    return sent


def web_push(subscription: dict, title: str, body: str) -> bool:
    """Web Push (VAPID) for medicine reminders while the app is closed."""
    s = get_settings()
    if not s.vapid_private_key:
        return False
    try:
        from pywebpush import webpush

        webpush(subscription_info=subscription, data=json.dumps({"title": title, "body": body}), vapid_private_key=s.vapid_private_key, vapid_claims={"sub": s.vapid_subject})
        return True
    except Exception as e:  # pragma: no cover
        log.error("web push failed: %s", e)
        return False
