# HelperBot architecture (one page)

```mermaid
flowchart LR
  subgraph Phone["Elder's phone (PWA)"]
    E["Elder app<br/>React + R3F<br/>5 languages"]
    WS["Web Speech API<br/>(fallback STT/TTS)"]
    SAFE1["Safety and scam rules<br/>(no AI)"]
  end
  subgraph Family["Family and doctor (browser)"]
    D["Caregiver dashboard"]
    DR["Doctor view<br/>(expiring link)"]
  end
  subgraph API["FastAPI backend"]
    CHAT["/chat"]
    SOS["/alerts/sos<br/>(no AI)"]
    MED["/medicines/extract<br/>/explain"]
    INS["/insights<br/>embeddings + clustering"]
    PDF["PDFs<br/>weekly summary, Memory Book"]
    SCH["APScheduler<br/>reminders, check-in"]
  end
  subgraph Ext["External services (all optional)"]
    LLM["Gemini or OpenAI-compatible LLM"]
    SAR["Sarvam AI<br/>Indian-language STT/TTS"]
    TW["Twilio<br/>SMS / WhatsApp"]
    RB["Radio Browser API"]
  end
  DB[("Supabase<br/>Postgres + pgvector<br/>Auth, Storage, RLS, Realtime")]

  E --> SAFE1 --> CHAT
  E --> SOS --> TW
  E --> RB
  E -.fallback.-> WS
  CHAT --> LLM
  CHAT --> SAR
  MED --> LLM
  CHAT --> INS
  INS --> DB
  SCH --> TW
  API <--> DB
  D <--> DB
  D --> PDF
  DR --> API
```

**Three users, one data model.** The elder uses a single-column, voice-first app with at most four choices per screen. The family uses a two-column dashboard. The doctor gets a read-only page through a token that expires. Supabase row-level security enforces who sees what: caregivers see only linked elders, the elder never sees memory insights, and doctors see nothing without a live token.

**Graceful degradation.** Every external service is optional. Without an LLM the app answers with a rule-based companion in five languages. Without Sarvam it speaks through the browser. Without Supabase it runs on seeded demo data. The emergency path (Help button, check-in, fall, scam) never calls an AI service: keyword rules and plain HTTP to Twilio only.

**Memory patterns.** Each question is embedded with `paraphrase-multilingual-MiniLM-L12-v2` (384 dimensions, stored in pgvector), so the same question in Kannada and English groups together. Near-duplicates are clustered in 24-hour and 7-day windows and turned into gentle, non-diagnostic notes for family and doctor.

**Medicines.** A prescription photo goes to Gemini vision (Tesseract as fallback). The result is only a draft: a person confirms every item before it is saved. Explanations are generated once per medicine and language, cached with their audio, and always carry "Explanation only. Follow your doctor's instructions."

**3D.** Three scenes only: the companion bird, the weekly pill organiser and the vintage radio. All are procedural (tiny, no downloads), lazy loaded, capped at 1.5x pixel ratio, with static drawings as fallbacks and still renders for `prefers-reduced-motion`.
