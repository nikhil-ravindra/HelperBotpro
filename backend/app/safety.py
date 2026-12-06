"""Keyword safety rules. Mirrors frontend/src/lib/companion.ts.

These run before any LLM call and do not depend on one, so a worrying message is
flagged even when every AI service is down.
"""
import re
from typing import Optional

RULES: dict[str, re.Pattern] = {
    "chest": re.compile(r"chest pain|pain in (my )?chest|heart pain|can'?t breathe|cannot breathe|breathless|ede ?novu|seene me[in]* dard|chhati|ಎದೆ ?ನೋವು|ಉಸಿರು|सीने में दर्द|छाती में दर्द|सांस नहीं|நெஞ்சு வலி|மூச்சு|ఛాతీ నొప్పి|గుండె నొప్పి|ఊపిరి", re.I),
    "fall": re.compile(r"\bi fell\b|fell down|i slipped|have fallen|can'?t get up|bidde|gir gay[ia]|ಬಿದ್ದೆ|ಜಾರಿ ಬಿದ್ದ|गिर गई|गिर गया|விழுந்தேன்|விழுந்துவிட்டேன்|పడిపోయాను|జారి పడ్డాను", re.I),
    "confused": re.compile(r"where am i|don'?t know where i am|i am lost|which house is this|ನಾನು ಎಲ್ಲಿದ್ದೇನೆ|मैं कहाँ हूँ|நான் எங்கே இருக்கிறேன்|నేను ఎక్కడ ఉన్నాను", re.I),
    "low": re.compile(r"want to die|end my life|no point (in )?living|kill myself|very (low|sad|lonely)|nobody cares|ಸಾಯ|ತುಂಬಾ ಬೇಸರ|मरना चाहती|मरना चाहता|बहुत उदास|சாக வேண்டும்|ரொம்ப கவலை|చనిపోవాలని|చాలా బాధ", re.I),
    "scam": re.compile(r"\botp\b|\bpin\b|\bcvv\b|\bkyc\b|bank (called|calling|manager)|card number|account number|lottery|won a prize|ಒಟಿಪಿ|ओटीपी|पिन नंबर|ஓடிபி|ఓటీపీ", re.I),
}


def detect(text: str) -> Optional[str]:
    for kind in ("chest", "fall", "confused", "low", "scam"):
        if RULES[kind].search(text):
            return kind
    return None


def alert_type(kind: str) -> str:
    return "scam" if kind == "scam" else "chat_flag"


# Replies used when a safety rule fires. Deliberately fixed text, not generated.
REPLIES = {
    "chest": "I am here with you, {n}. Please sit down and rest. Shall I call {f} or the ambulance at 112 now?",
    "fall": "Oh, {n}. Do not try to get up quickly. Stay where you are and breathe slowly. Shall I call {f} now?",
    "confused": "You are safe, {n}. You are at home. Let us take a slow breath together. Shall I call {f}?",
    "low": "Thank you for telling me, {n}. You matter very much to {f} and to all of us. Shall I call {f} so you can talk? You can also call Tele MANAS at 14416, any time, for free.",
    "scam": "Please stop, {n}. Do not share any OTP, PIN or card number. No real bank ever asks for these on the phone. Put the phone down. I have told {f}.",
}
