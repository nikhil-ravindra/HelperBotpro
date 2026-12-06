"""Memory pattern tracking.

Each question the elder asks is embedded with a multilingual sentence-transformer
(paraphrase-multilingual-MiniLM-L12-v2 by default), so "Did I take my tablet?" and
"ನಾನು ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆನಾ?" land close together. Near-duplicates inside a rolling
window (24 hours and 7 days) are grouped with simple greedy clustering on cosine
similarity, then turned into gentle notes for the family and doctor.

If sentence-transformers is not installed, a hashed bag-of-words vector is used so
the pipeline still runs (English-only quality).
"""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from functools import lru_cache
from typing import Iterable, Sequence

import numpy as np

from .config import get_settings

DIM_FALLBACK = 512
STOP = set("a an the i my me is it was did do does have has had to of for at in on today now please tell yet what am are you your".split())


@lru_cache
def _model():
    try:
        from sentence_transformers import SentenceTransformer  # type: ignore

        return SentenceTransformer(get_settings().embedding_model)
    except Exception:  # not installed, or no network to download the model
        return None


def _fallback_vec(text: str) -> np.ndarray:
    v = np.zeros(DIM_FALLBACK, dtype=np.float32)
    words = [w for w in re.findall(r"\w+", text.lower()) if w not in STOP]
    for w in words:
        w = {"tablets": "tablet", "medicine": "tablet", "pill": "tablet", "took": "take", "taken": "take"}.get(w, w)
        v[int(hashlib.md5(w.encode()).hexdigest(), 16) % DIM_FALLBACK] += 1
    n = np.linalg.norm(v)
    return v / n if n else v


def embed(texts: Sequence[str]) -> np.ndarray:
    m = _model()
    if m is not None:
        return np.asarray(m.encode(list(texts), normalize_embeddings=True), dtype=np.float32)
    return np.stack([_fallback_vec(t) for t in texts]) if texts else np.zeros((0, DIM_FALLBACK), dtype=np.float32)


def using_embeddings() -> bool:
    return _model() is not None


@dataclass
class Question:
    text: str
    created_at: datetime
    vec: np.ndarray | None = None


@dataclass
class Cluster:
    label: str
    items: list[Question] = field(default_factory=list)


def cluster(qs: list[Question], threshold: float | None = None) -> list[Cluster]:
    """Greedy clustering: each question joins the first cluster whose centroid is close enough."""
    if not qs:
        return []
    if threshold is None:
        threshold = 0.78 if using_embeddings() else 0.6
    vecs = embed([q.text for q in qs]) if any(q.vec is None for q in qs) else np.stack([q.vec for q in qs])
    clusters: list[Cluster] = []
    centroids: list[np.ndarray] = []
    for q, v in zip(qs, vecs):
        q.vec = v
        best, score = -1, -1.0
        for i, c in enumerate(centroids):
            s = float(np.dot(v, c / (np.linalg.norm(c) or 1)))
            if s > score:
                best, score = i, s
        if best >= 0 and score >= threshold:
            clusters[best].items.append(q)
            centroids[best] = centroids[best] + v
        else:
            clusters.append(Cluster(label=q.text, items=[q]))
            centroids.append(v.copy())
    for c in clusters:
        counts: dict[str, int] = {}
        for i in c.items:
            counts[i.text] = counts.get(i.text, 0) + 1
        c.label = max(counts, key=counts.get)
    return sorted(clusters, key=lambda c: -len(c.items))


DAY_Q = re.compile(r"what day|which day|date today|ಇಂದು ಯಾವ|ಇವತ್ತು ಯಾವ|आज कौन|तारीख|இன்று என்ன|ఈరోజు ఏ", re.I)
NAME_Q = re.compile(r"who is \w+|what('?s| is) (my )?(son|daughter|doctor)'?s? name", re.I)


def notes(questions: Iterable[Question], missed: list[str], night_times: list[datetime], now: datetime | None = None) -> list[dict]:
    """Gentle, non-diagnostic notes. Never shown to the elder."""
    now = now or datetime.now()
    qs = sorted(questions, key=lambda q: q.created_at)
    week = [q for q in qs if q.created_at >= now - timedelta(days=7)]
    day = [q for q in week if q.created_at >= now - timedelta(hours=24)]
    today0 = now.replace(hour=0, minute=0, second=0, microsecond=0)
    out: list[dict] = []

    for c in cluster(day):
        if len(c.items) < 3:
            continue
        earlier = [q for q in week if q.created_at < today0]
        thr = 0.78 if using_embeddings() else 0.6
        before = 0
        if earlier:
            lv = embed([c.label])[0]
            before = int(sum(float(np.dot(lv, v)) >= thr for v in embed([q.text for q in earlier])))
        usual = max(1, round(before / 6))
        out.append({"type": "repeat_today", "window": "24h", "count": len(c.items), "summary": f"Asked “{c.label}” {len(c.items)} times today, usually about {'once' if usual == 1 else f'{usual} times'}."})

    day_qs = [q for q in week if DAY_Q.search(q.text)]
    if len(day_qs) >= 3:
        out.append({"type": "orientation", "window": "7d", "count": len(day_qs), "summary": f"Asked what day it is {len(day_qs)} times this week."})

    name_qs = [q for q in week if NAME_Q.search(q.text)]
    if name_qs:
        out.append({"type": "names", "window": "7d", "count": len(name_qs), "summary": f"Asked who a family member is {len(name_qs)} times this week."})

    if night_times:
        t = night_times[0]
        out.append({"type": "night", "window": "7d", "count": len(night_times), "summary": f"Was awake and talking at {t.strftime('%I:%M %p').lstrip('0')} early on {t.strftime('%A')}."})

    if missed:
        out.append({"type": "missed", "window": "7d", "count": len(missed), "summary": f"{len(missed)} dose{'s' if len(missed) > 1 else ''} missed this week after two reminders: {'; '.join(missed)}."})
    return out
