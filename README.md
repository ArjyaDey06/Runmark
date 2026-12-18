# Runmark

**Runmark** watches your GitHub Actions workflows (and future deployment providers), catches failures the moment they happen, and explains **why** they broke — backed by verbatim log citations and concrete fixes.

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
    UI["Next.js Console<br/>Runs · Incidents · Charts"]

    GH --> WH
    DEP -.-> WH
    WH --> DB
    WH -- "on failure" --> WQ
    WQ --> LOG --> AI --> VER --> DB
    VER --> ALERT
    DB --> UI
```

When GitHub sends a webhook, Runmark verifies its signature, ignores duplicate deliveries, and saves the run state immediately. Downloading logs, running the AI investigation, verifying citations, and sending alerts all happen asynchronously in a background worker — so slow external APIs or retries never block ingestion.

---

## Tech Stack & What Each Tool Does

| Layer | Technology | Role in Runmark |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router) + TypeScript | Powers the landing page and console UI with type-safe API calls |
| **Styling & Charts** | Tailwind CSS + Recharts | Warm editorial UI and 14-day workflow activity / failure charts |
| **Auth** | Firebase Auth (Google + Email/Password) | Handles user sign-in on the frontend; ID tokens are verified server-side |
| **Backend API** | Python + FastAPI + Pydantic v2 | Serves REST endpoints, validates schemas, and verifies GitHub webhooks |
| **Database & ORM** | Supabase (PostgreSQL) + SQLAlchemy 2 (async) | Stores users, workspaces, repos, workflow runs, jobs, and incidents |
| **Migrations** | Alembic | Tracks and applies versioned database schema changes safely |
| **Background Queue** | Redis + ARQ | Runs log fetching, AI analysis, and notifications without blocking webhooks |
| **GitHub Integration** | GitHub App + Webhooks + REST API | Authenticates per workspace, receives run/job events, and downloads job logs |
| **AI Investigation** | Groq API (default) / Ollama (local) | Generates structured root-cause diagnoses via direct `httpx` (no LangChain) |
| **Notifications** | Discord Webhooks + Resend (Email) | Sends deduplicated failure alerts with run links to team destinations |

### Why it’s built this way
- **Real identity verification:** Firebase Auth (Google + Email/Password) is verified server-side against Google’s public certificates — the backend never trusts user info sent by the browser.
- **Personal first, team-ready:** Every user gets a Personal Workspace automatically on sign-in, and can create or join Team Workspaces with `owner`, `admin`, and `member` permissions.
- **Scoped GitHub access:** A GitHub App (RS256 JWT + short-lived installation tokens) lets each workspace choose exactly which repositories to monitor.
- **Evidence-bound AI (no LangChain):** Direct `httpx` calls to Groq (default) or local Ollama return structured JSON verdicts, and a deterministic Python verifier checks every quoted line against the actual job logs — refusing to guess when evidence is missing.
- **Built to grow:** GitHub workflow ingestion is kept separate from future deployment-provider events while sharing the same investigation and alerting pipeline.

---

## Progress

- [x] **Milestone 1:** FastAPI foundation, Supabase async SQLAlchemy, Alembic (`users`, `workspaces`, `workspace_memberships`, `workspace_invites`)
- [x] **Milestone 2:** Firebase Auth (Google + Email/Password), Personal Workspace auto-creation, Team RBAC & invites
- [x] **Milestone 3:** GitHub App integration, installation linking, repo sync & monitoring toggles (`/repos`, `/github/callback`)
- [x] **Milestone 4:** Idempotent GitHub webhooks (`workflow_run`, `workflow_job`) & live `smee.io` ingestion (`/runs`)
- [x] **Milestone 5:** Redis + ARQ background worker, log slicer, Groq/Ollama investigator, citation verifier (`/incidents`) & Recharts analytics
- [x] **Milestone 6:** Per-destination notifications (Discord Webhooks + Resend Email)
- [x] **Milestone 7:** Final dashboard polish & end-to-end verification

---

## Quickstart

### 1. Environment
Copy `.env.example` to `.env` at the repo root and fill in:
- `DATABASE_URL` (Supabase PostgreSQL URI)
- `FIREBASE_PROJECT_ID` & `NEXT_PUBLIC_FIREBASE_*` (Firebase Web App)
- `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY_PATH`, `GITHUB_WEBHOOK_SECRET`
- `GROQ_API_KEY` (or set `AI_PROVIDER=ollama` for local models)

### 2. Backend & Background Worker
```powershell
# Terminal 1: FastAPI
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m pytest -v
python -m alembic upgrade head
python -m uvicorn app.main:app --reload

# Terminal 2: Redis + ARQ Worker (requires Docker)
docker compose up -d
cd backend
.\.venv\Scripts\Activate.ps1
python -m arq app.workers.settings.WorkerSettings
```
API docs: `http://localhost:8000/docs` · Healthcheck: `http://localhost:8000/health`

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:3000`

### 4. Local Webhook Tunnel (Dev Only)
```powershell
npx smee-client -u https://smee.io/<your-channel> -t http://localhost:8000/api/v1/webhooks/github
```

---

## Commands & Why You Run Them

| Command | Where | Why |
| :--- | :--- | :--- |
| `python -m uvicorn app.main:app --reload` | `backend/` | Starts the FastAPI server (`:8000`) for REST APIs & GitHub webhooks |
| `docker compose up -d` | `Runmark/` | Starts the local Redis container in the background for ARQ |
| `python -m arq app.workers.settings.WorkerSettings` | `backend/` | Runs the background worker that fetches logs, calls Groq/Ollama, and sends alerts |
| `npm run dev` | `frontend/` | Starts the Next.js UI (`:3000`) |
| `npx smee-client -u <smee-url> -t http://localhost:8000/api/v1/webhooks/github` | any terminal | Relays public GitHub webhooks to your local FastAPI server during dev |
| `python -m pytest -v` | `backend/` | Runs the automated backend test suite |
| `python -m alembic upgrade head` | `backend/` | Applies any new database migrations to Supabase PostgreSQL |
| `npm run build` | `frontend/` | Checks TypeScript types and builds the production Next.js bundle |
| `docker compose down` | `Runmark/` | Cleanly stops the Redis container when pausing for the day |
