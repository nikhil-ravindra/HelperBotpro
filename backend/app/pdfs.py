"""PDFs: the one-page weekly summary for the doctor, and the Memory Book."""
from __future__ import annotations

from datetime import datetime
from io import BytesIO

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

INK, INK2, LINE, PRIMARY = HexColor("#2A2522"), HexColor("#5E554D"), HexColor("#E2D8C7"), HexColor("#1F5C52")
PAPER = HexColor("#FBF8F2")

H1 = ParagraphStyle("h1", fontName="Times-Bold", fontSize=22, leading=26, textColor=INK, spaceAfter=4)
H2 = ParagraphStyle("h2", fontName="Times-Bold", fontSize=13, leading=16, textColor=INK, spaceBefore=10, spaceAfter=4)
BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=10, leading=14, textColor=INK)
SMALL = ParagraphStyle("small", parent=BODY, fontSize=8.5, leading=11, textColor=INK2)
STORY = ParagraphStyle("story", fontName="Times-Roman", fontSize=12.5, leading=19, textColor=INK)


def _bg(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    canvas.restoreState()


def weekly_summary(profile: dict, meds: list[dict], adherence: dict[str, int], notes: list[dict], alerts: list[dict]) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm, title=f"Weekly summary, {profile['name']}")
    s = [
        Paragraph("WEEKLY SUMMARY FOR THE DOCTOR", SMALL),
        Paragraph(profile["name"], H1),
        Paragraph(f"{profile.get('age', '')} years, {profile.get('city', '')}. Lives alone. Prepared by HelperBot on {datetime.now():%d %b %Y}.", SMALL),
        HRFlowable(width="100%", color=LINE, spaceBefore=6, spaceAfter=6),
        Paragraph("Medicines and adherence (last 7 days)", H2),
    ]
    rows = [["Medicine", "Schedule", "Taken"]] + [[f"{m['name']} {m['dose']}", ", ".join(m["timing"]), f"{adherence.get(m['id'], 100)}%"] for m in meds]
    t = Table(rows, colWidths=[80 * mm, 60 * mm, 30 * mm])
    t.setStyle(TableStyle([("FONT", (0, 0), (-1, 0), "Helvetica", 9), ("TEXTCOLOR", (0, 0), (-1, 0), INK2), ("FONT", (0, 1), (-1, -1), "Helvetica", 10), ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    s += [t, Paragraph("Patterns worth mentioning", H2), Paragraph("Observations from everyday conversation. Not a diagnosis.", SMALL), Spacer(1, 3)]
    s += [Paragraph(f"• {n['summary']}", BODY) for n in notes] or [Paragraph("Nothing unusual this week.", BODY)]
    s += [Paragraph("Alerts", H2)]
    s += [Paragraph(f"{a['created_at']:%d %b %H:%M}: {a['summary']}", BODY) for a in alerts] or [Paragraph("None.", BODY)]
    s += [Spacer(1, 10), HRFlowable(width="100%", color=LINE), Paragraph("HelperBot gives plain-language explanations only. It never changes doses or makes a diagnosis.", SMALL)]
    doc.build(s, onFirstPage=_bg, onLaterPages=_bg)
    return buf.getvalue()


def memory_book(profile: dict, stories: list[dict]) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=24 * mm, rightMargin=24 * mm, topMargin=28 * mm, bottomMargin=24 * mm, title=f"Memory Book, {profile['name']}")
    s = [Spacer(1, 60 * mm), Paragraph("A MEMORY BOOK", ParagraphStyle("c", parent=SMALL, alignment=1)), Spacer(1, 6), Paragraph(f"The life of {profile['name']}", ParagraphStyle("t", parent=H1, fontSize=30, leading=36, alignment=1)), Paragraph(f"Told to HelperBot, {profile.get('city', '')}", ParagraphStyle("c2", parent=SMALL, alignment=1)), PageBreak()]
    for i, st in enumerate(stories, 1):
        when = st["created_at"] if isinstance(st["created_at"], datetime) else datetime.fromisoformat(str(st["created_at"]))
        s += [Paragraph(f"CHAPTER {i}", SMALL), Paragraph(st["prompt"], H2), Paragraph(st["polished_text"], STORY), Paragraph(f"{when:%d %B %Y}", SMALL), Spacer(1, 8), HRFlowable(width="40%", color=LINE, spaceAfter=10)]
    doc.build(s, onFirstPage=_bg, onLaterPages=_bg)
    return buf.getvalue()
