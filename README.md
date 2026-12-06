# HelperBot

A warm, voice-first companion for elders who live alone, with a quiet dashboard for family and doctor.
Innovation and Design Thinking project, BMS College of Engineering, Bengaluru.

```
helperbot/
  frontend/   React + Vite + TypeScript, Tailwind (custom palette only), React Three Fiber, PWA, i18n (en, kn, hi, ta, te)
  backend/    FastAPI, Supabase (Postgres + pgvector + RLS), APScheduler, Gemini or OpenAI-compatible LLM, Sarvam speech, Twilio
  ARCHITECTURE.md   one-page architecture note with a diagram, for the project report
  CREDITS.md        every asset and its licence
```

## Quick start (demo mode, no keys needed)

Needs Node 20+ and Python 3.11+.

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

That is enough for a full demo. With no environment variables the app runs in **demo mode**:

* Shanta Rao's week is seeded into the browser (5 medicines, 7 days of doses with 2 misses, a week of chat with repeated questions, 3 life stories, 2 family notes, contacts for Arun, Kavya and Dr. Meera).
* The companion answers with a built-in offline engine in all five languages. Speech uses the browser's Web Speech API.
* The elder app and the family dashboard share data live between tabs (BroadcastChannel stands in for Supabase realtime). Open `/app` and `/family` side by side.

Pages:

| URL | What |
| --- | --- |
| `/` | Landing page with the live app embedded |
| `/app` | Elder app (open on a phone, or narrow the browser) |
| `/family` | Caregiver dashboard (demo login: just press Sign in) |
| `/doctor/<token>` | Read-only doctor summary (create a link from the dashboard) |
| `/family/report` | Printable one-page weekly summary |
| `/about` | Credits and licences |

### Presenting

On the dashboard's Today page, **Presentation controls**:

* **Fire a reminder in 30 seconds**: turns on demo mode and moves the next dose so the full-screen reminder appears on the elder app in 30 s. In demo mode a snooze lasts 15 s, and two unanswered snoozes mark the dose missed and raise a family alert.
* **Run the check-in now**: shows "Good morning, are you okay?" on the elder app. No answer in 30 s raises an inactivity alert.
* **Reset demo data**.

Things worth showing: hold Help for 2 seconds (10 s cancel countdown, then "Help is coming. Arun has been told."), type "the bank called and asked for my OTP" in Talk (scam warning plus family alert), switch language in Settings, tap the glowing compartment in the 3D pill box, drag the radio knob, the Memory patterns page.

## Full setup (real AI, speech, database, SMS)

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pip install -r requirements-ml.txt      # sentence-transformers for multilingual embeddings (optional but recommended)
cp .env.example .env                    # fill in the keys you have
uvicorn app.main:app --reload           # http://localhost:8000/docs
pytest                                  # 10 tests: safety rules, clustering, API, PDFs, doctor links
```

Every service is optional. `GET /health` shows which are active.

| Variable | Without it |
| --- | --- |
| `GEMINI_API_KEY` (or `LLM_PROVIDER=openai` + `OPENAI_*`) | `/chat` returns 503 and the app's offline companion answers; prescription extraction falls back to Tesseract |
| `SARVAM_API_KEY` | `/tts` returns no audio and the browser speaks instead |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | in-memory store seeded with Shanta's week |
| `TWILIO_*` | emergency messages are written to the server log instead of sent |
| `VAPID_*` | no Web Push; reminders still show in the open app |

Then point the frontend at it:

```bash
cd frontend
cp .env.example .env.local    # set VITE_API_URL=http://localhost:8000
npm run dev
```

### Supabase

1. Create a free project. In the SQL editor run `backend/supabase/schema.sql` (tables, pgvector index, row-level security, realtime).
2. Put `SUPABASE_URL` and the **service role** key in `backend/.env`, then seed: `cd backend && python -m app.seed`. Install `requirements-ml.txt` first so embeddings are 384-dimensional, matching the `vector(384)` column.
3. Create login users in Supabase Auth and set `app_metadata.role` to `caregiver` (the dashboard checks it). Put `VITE_SUPABASE_URL` and the **anon** key in `frontend/.env.local`.

### Build and install as an app

```bash
cd frontend && npm run build && npm run preview
```

The build is a PWA: "Add to Home screen" installs it, and today's medicines and contacts stay available offline.

## How the brief maps to the code

| Feature | Where |
| --- | --- |
| Voice chat, memory profile, proactive openers | `frontend/src/pages/elder/Talk.tsx`, `Home.tsx`, `lib/companion.ts`, `lib/speech.ts`, `backend/app/llm_service.py` |
| Life story recorder and Memory Book PDF | `Talk.tsx` (Story of the day), `pages/family/MemoryBook.tsx`, `backend/app/pdfs.py` |
| Family voice notes and photos | `pages/family/Messages.tsx`, delivered in `Talk.tsx` |
| Safety and scam detection (no AI on the path) | `lib/companion.ts` and `backend/app/safety.py` |
| Prescription photo to confirmed medicines | `pages/family/Medicines.tsx`, `POST /medicines/extract` |
| Explanation cards with audio | `pages/elder/Medicines.tsx` (MedicineDetail), `GET /medicines/{id}/explain` |
| Reminder takeover, snooze, escalation | `lib/engine.ts`, `components/Overlays.tsx` |
| 3D pill organiser, companion, radio | `src/three/*` (procedural, lazy loaded, static fallbacks) |
| Memory patterns | `lib/insights.ts` (demo), `backend/app/insights.py` (embeddings) |
| SOS, inactivity check-in, fall check | `pages/elder/Sos.tsx`, `lib/engine.ts`, `components/Overlays.tsx`, `backend/app/scheduler.py`, `notify.py` |
| Doctor link | `pages/family/DoctorShare.tsx`, `pages/doctor/*`, `POST /doctor-share`, `GET /doctor/{token}` |
| Radio, games, daily card | `pages/elder/Fun.tsx`, `Games.tsx`, `lib/daily.ts` |

## Build phases: what was built and what is a stub

1. **Foundation**: built. Design tokens as CSS variables, Tailwind with only the palette, Fraunces, Atkinson Hyperlegible and Noto Indian scripts, i18n in 5 languages, layout shell, seed data, home screen. Supabase auth is wired for the caregiver login; demo mode skips it.
2. **Medicines**: built. Timeline, explanation cards with listen button, reminder takeover with snooze and family escalation, the 3D pill organiser, routine reminders, prescription extraction with human confirmation.
3. **Companion**: built. Text and push-to-talk voice, memory profile sent with each request, 3D companion with idle, listening and talking states, safety flags.
4. **Dashboard and contacts**: built. Today, medicines, voice notes and photos, contacts and settings, doctor share link, People screen with `tel:` and `wa.me` links.
5. **Memory insights**: built. Question logging, embeddings and clustering on the server, word-overlap clustering in demo mode, notes, weekly PDF.
6. **Entertainment**: built. Radio Browser stations with the 3D radio, four gentle games, daily card with weather (Open-Meteo), life stories and Memory Book.
7. **Emergency**: built. SOS with hold and countdown, inactivity check-in, scam warning, experimental fall check.
8. **Polish**: skeleton loaders, reduced-motion still renders, lazy-loaded 3D, demo mode, landing page.

Stubs and limits, honestly:

* **Elder-to-backend sync** of doses, notes and settings happens in the browser in demo mode. With Supabase the dashboard reads the database, but the elder app still keeps dose state locally; wiring every elder action to Supabase realtime is the next step.
* **Medicine explanations** are hand-written in all 5 languages for the seeded medicines. A medicine added later shows its explanation in English until the backend generates one (needs an LLM key).
* **Song quiz** starts empty: the family uploads clips from the dashboard. No lyrics are stored or shown.
* **Doctor links** in demo mode only open in the same browser that created them. With the backend they work anywhere.
* **Sarvam API** field names (`speaker`, model names) change between versions. They are in `.env` so you can update them without code changes.
* The **language picker** shows 5 options, one more than the "4 choices" rule, because the brief requires all five languages.
* **Contrast**: on elder screens, body text is always ink (13.5:1, AAA). The palette's teal (6.9:1) and secondary grey (6.5:1) are only used for large or bold text, where AAA needs 4.5:1.
* **Lighthouse**: not measured here. The entry bundle is about 190 kB gzipped and three.js (about 260 kB gzipped) loads only on screens with 3D.

## Ethics and safety

* Memory tracking needs the elder's consent, explained in her language on her Settings screen, and she can switch it off. She never sees the notes.
* HelperBot never gives a diagnosis or changes a dose. Every explanation says "Explanation only. Follow your doctor's instructions."
* Row-level security: caregivers see only linked elders; the elder cannot read memory insights; doctors see only what a live share token allows.
* The SOS path (frontend `Sos.tsx`, backend `POST /alerts/sos`, `notify.py`) has no AI dependency.
* The low-mood reply points to Tele MANAS (14416), India's free mental health helpline, as well as family.
