from datetime import datetime, timedelta

from app import insights


def test_groups_near_duplicates():
    now = datetime.now()
    qs = [insights.Question(t, now - timedelta(minutes=i * 30)) for i, t in enumerate(
        ["Did I take my tablet?", "Did I take my tablets today?", "did i take my tablet", "Is it going to rain?"])]
    clusters = insights.cluster(qs)
    assert len(clusters[0].items) == 3
    assert clusters[0].label in {"Did I take my tablet?", "did i take my tablet", "Did I take my tablets today?"}


def test_notes_are_gentle_and_flag_repeats():
    now = datetime.now().replace(hour=16)
    qs = [insights.Question("Did I take my tablet?", now - timedelta(minutes=m)) for m in (30, 90, 150, 210)]
    qs += [insights.Question("What day is it today?", now - timedelta(days=d)) for d in (1, 2, 3)]
    notes = insights.notes(qs, missed=["Metformin (evening, Wednesday)"], night_times=[], now=now)
    kinds = {n["type"] for n in notes}
    assert {"repeat_today", "orientation", "missed"} <= kinds
    text = " ".join(n["summary"] for n in notes).lower()
    for word in ("dementia", "alzheimer", "diagnos", "decline"):
        assert word not in text
