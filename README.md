# Runmark

**Runmark** monitors GitHub Actions workflows (and future deployment providers), detects failures in real time, and investigates root causes with **evidence-backed AI explanations** and verbatim log citations.

---

## How it works

```mermaid
flowchart LR
    subgraph Sources
        GH["GitHub Actions<br/>webhooks & logs"]
        DEP["Future:<br/>Deployment providers"]
    end

    WH["Verify signature<br/>dedup delivery · enqueue"]
    WQ["Redis + ARQ<br/>idempotent worker"]
    LOG["Fetch job logs<br/>slice error windows"]
    AI["Groq / Ollama<br/>structured investigator"]
    VER["Citation verifier<br/>check verbatim quotes"]
    DB[("Supabase<br/>PostgreSQL")]
    ALERT["Discord & Email<br/>per-destination dedup"]
    UI["Next.js Dashboard<br/>Runs · Incidents · Stats"]

    GH --> WH
    DEP -.-> WH
    WH --> DB
    WH -- "on failure" --> WQ
    WQ --> LOG --> AI --> VER --> DB
    VER --> ALERT
    DB --> UI
```

Webhook handlers verify the GitHub signature, deduplicate by `X-GitHub-Delivery`, and persist workflow state immediately. All log downloading, AI investigation, citation verification, and alerting happen asynchronously in an idempotent ARQ worker, so slow APIs or duplicate deliveries never block ingestion.

---

## Stack & Structure

```text
backend/    FastAPI · Pydantic v2 · SQLAlchemy 2 (async) · Alembic · ARQ · Firebase Auth
frontend/   Next.js App Router · TypeScript · Tailwind CSS · Recharts · Firebase Web SDK
infra/      Supabase PostgreSQL · Redis (docker-compose) · GitHub App · Groq / Ollama
```

### Key Architectural Choices
- **Verified Identity:** Firebase Auth (Google + Email/Password) verified server-side via Google's public certificates — browser-supplied identity is never trusted.
- **Workspaces & RBAC:** Auto-provisioned Personal Workspace on first sign-in, plus Team Workspaces with `owner`, `admin`, and `member` roles and hashed invite tokens.
- **GitHub App Integration:** RS256 App JWTs + short-lived installation tokens with per-repository monitoring toggles.
- **Evidence-Bound AI (No LangChain):** Direct `httpx` calls to Groq (default) or local Ollama, paired with a deterministic citation verifier that rejects ungrounded claims.
- **Separated Event Ingestion:** GitHub workflow events stay decoupled from future deployment-provider events while sharing the investigation and notification pipeline.

---

## Progress

- [x] **Milestone 1:** FastAPI foundation, Supabase async SQLAlchemy, Alembic (`users`, `workspaces`, `workspace_memberships`, `workspace_invites`)
- [x] **Milestone 2:** Firebase Auth (Google + Email/Password), Personal Workspace auto-creation, Team RBAC & invites, polished Next.js UI shell
- [x] **Milestone 3:** GitHub App integration, installation linking, repo sync & monitoring toggles (`/repos`, `/github/callback`)
- [x] **Milestone 4:** Idempotent GitHub webhooks (`workflow_run`, `workflow_job`) & live `smee.io` testing
- [x] **Milestone 5:** ARQ background worker, log slicer, Groq/Ollama investigator & citation verifier
- [ ] **Milestone 6:** Per-destination notifications (Discord Webhooks + Resend Email)
- [ ] **Milestone 7:** Full analytics dashboard (Recharts) & incident evidence viewer

---

## Quickstart

### 1. Environment
Copy `.env.example` to `.env` at the repo root and configure:
- `DATABASE_URL` (Supabase PostgreSQL URI)
- `FIREBASE_PROJECT_ID` & `NEXT_PUBLIC_FIREBASE_*` (Firebase Web App)
- `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY_PATH` (GitHub App)

### 2. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m pytest -v
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```
API docs: `http://localhost:8000/docs` · Healthcheck: `http://localhost:8000/health`

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:3000`
