<div align="center">

<img src="frontend/public/runmark%20logo nobg.png" alt="Runmark logo" width="84" style="border-radius: 18px;" />

# Runmark

**Every red build explains itself.**

Monitor GitHub Actions workflows, catch failures the moment they happen,<br />
and get root-cause reports where every claim is verified against the real job log.

![Python](https://img.shields.io/badge/python-3.11+-181715?style=flat-square&logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/next.js-15-181715?style=flat-square&logo=next.js&logoColor=white)
![FastAPI](https://img.shields.io/badge/fastapi-async-286646?style=flat-square&logo=fastapi&logoColor=white)
![Redis](https://img.shields.io/badge/redis_+_arq-queue-d95338?style=flat-square&logo=redis&logoColor=white)
![License](https://img.shields.io/badge/phase-1_%26_2_live-286646?style=flat-square)

[Live demo](https://runmarkdev.vercel.app) · [Quick start](#quick-start) · [How it works](#how-it-works) · [AI investigator](#the-ai-investigator) · [Every screen](#every-screen) · [Commands](#commands--why-you-run-them)

<br />
<img src="frontend/public/dashboard.png" alt="Runmark Overview" width="100%" style="border-radius: 10px;" />

</div>

---

## Why Runmark

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>Verified ingestion</strong><br /><br />
      GitHub <code>workflow_run</code> and <code>workflow_job</code> webhooks are HMAC-SHA256 verified, deduplicated by delivery ID, and stored safely under concurrent delivery.
    </td>
    <td width="33%" valign="top">
      <strong>A cause, with proof</strong><br /><br />
      Every failed run is investigated asynchronously. Every quoted log line is matched verbatim against the ANSI-stripped job log — ungrounded claims are downgraded to inconclusive.
    </td>
    <td width="33%" valign="top">
      <strong>Personal &amp; team-ready</strong><br /><br />
      Firebase Auth (Google &amp; Email/Password), auto-created personal workspaces, team workspaces with RBAC, per-repo toggles, and deduplicated Email, Slack &amp; Discord alerts.
    </td>
  </tr>
</table>

---

## Try the live demo

Visit **[runmarkdev.vercel.app](https://runmarkdev.vercel.app)** and click **Try the live demo** — no sign-up or GitHub App install required.

- **Pre-seeded sample workspace (`Acme Engineering`):** Explore 4 sample repos, 14 days of workflow activity charts, verified root-cause reports, and an `inconclusive` example showing the citation verifier catching an ungrounded claim.
- **Simulate Failed Run:** Click the button in the top demo bar to trigger a simulated failure and jump straight into its AI investigation report.
- **Zero backend cost:** Demo mode runs entirely in browser memory, so it loads instantly with no cold-start delay and never touches Groq or Postgres.

---

## A look around

<table>
  <tr>
    <td width="50%">
      <img src="frontend/public/landing.png" alt="Runmark Landing Page" />
      <p align="center"><strong>Landing &amp; Live Demo</strong><br />Editorial pitch with zero-signup interactive demo</p>
    </td>
    <td width="50%">
      <img src="frontend/public/personal%20workspace.png" alt="Runmark Personal Workspace" />
      <p align="center"><strong>Workspace Overview</strong><br />Multi-workspace KPIs, 14-day activity &amp; repo health</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="frontend/public/failure%20of%20workflow.png" alt="Failed Workflow Run" />
      <p align="center"><strong>Workflow Failure Triage</strong><br />Failed jobs, steps &amp; inline AI diagnosis</p>
    </td>
    <td width="50%">
      <img src="frontend/public/investigation%20report.png" alt="AI Investigation Report" />
      <p align="center"><strong>Evidence-Verified Report</strong><br />Root cause, suggested fix &amp; verbatim log citations</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="frontend/public/deployments.png" alt="Deployments Feed" />
      <p align="center"><strong>Deployments Feed</strong><br />Vercel &amp; Railway deploys with provider filters</p>
    </td>
    <td width="50%">
      <img src="frontend/public/deployment%20incidents.png" alt="Deployment Incident" />
      <p align="center"><strong>Deployment Investigation</strong><br />Build &amp; runtime crash diagnosis for live deploys</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="frontend/public/deployment%20integrations.png" alt="Provider Integrations" />
      <p align="center"><strong>Hosting Integrations</strong><br />Connect Vercel &amp; Railway tokens and toggle services</p>
    </td>
    <td width="50%">
      <img src="frontend/public/dashboard.png" alt="Analytics &amp; Demo Mode" />
      <p align="center"><strong>Analytics &amp; Demo Mode</strong><br />Failure category breakdown &amp; simulated run trigger</p>
    </td>
  </tr>
</table>

---

## How it works

```mermaid
flowchart LR
    subgraph Sources["Failure Sources"]
        GH["GitHub Actions<br/>workflow_run · workflow_job"]
        DEP["Vercel & Railway<br/>deploys · build & runtime logs"]
    end

    subgraph Ingest["FastAPI Ingestion & Sync"]
        WH["HMAC-SHA256 Verify<br/>delivery dedup"]
        SYNC["Provider Adapters<br/>token decrypt · sync"]
    end

    WQ["Redis + ARQ<br/>async worker queue"]

    subgraph Pipeline["Investigation Pipeline"]
        LOG["Fetch Logs & Strip ANSI<br/>slice error windows"]
        AI["Groq / Ollama<br/>structured JSON diagnosis"]
        VER["Citation Verifier<br/>verbatim log match"]
    end

    DB[("PostgreSQL<br/>Workspaces · Runs · Incidents")]
    ALERT["Resend Email · Slack · Discord<br/>per-destination dedup"]
    UI["Next.js 15 Console<br/>Runs · Deployments · Incidents · Docs"]

    GH -- "webhooks" --> WH
    DEP -- "API sync" --> SYNC
    WH --> DB
    SYNC --> DB
    WH -- "on failure" --> WQ
    SYNC -- "on failure" --> WQ
    WQ --> LOG --> AI --> VER --> DB
    VER --> ALERT
    DB --> UI
```

Webhook ingestion returns immediately. Downloading job logs, slicing error windows, running the AI investigation, verifying citations, and dispatching alerts all happen asynchronously in the ARQ worker — so slow external APIs or retries never block ingestion.

---

## The AI investigator

- **Swappable models (no LangChain):** Direct `httpx` calls to **Groq** (default) or local **Ollama** (`AI_PROVIDER=ollama`), returning strict JSON (`category`, `summary`, `root_cause`, `next_action`, `confidence`, `citations`).
- **Deterministic log slicing:** ANSI escape codes are stripped and numbered windows around failing steps are extracted before calling the model.
- **Verbatim citation verifier:** A pure Python check matches every quoted excerpt against the fetched job log. No second LLM grading the first.
- **Honest inconclusive fallback:** If a log is missing or none of the model's citations verify verbatim, the incident is downgraded to `inconclusive` and capped in confidence rather than presenting a guess.

---

## Every screen

| Screen | Route | What it does |
| :--- | :--- | :--- |
| **Landing & Demo** | `/` | Editorial pitch, orbital integration hero, 1-click **Try the live demo**, and Google Sign-In |
| **Documentation** | `/docs` | Sticky step-by-step setup guide (`01`–`08`) with copyable `Terminal` & `.env` blocks |
| **Overview** | `/` *(signed in / demo)* | Interactive KPI strip, 14-day Recharts activity & failure-category charts, repo health cards, and latest runs |
| **Workflow Runs** | `/runs` | Filterable (`All / Failed / Passed`) and searchable feed of GitHub Actions runs |
| **Run Detail** | `/runs/[id]` | Per-job status, failed steps, AI summary card, and **Re-investigate** trigger |
| **Deployments** | `/deployments` | Filterable feed of Vercel & Railway deployments (`All / Failed / Ready`, **Sync Deploys**) |
| **Deployment Detail** | `/deployments/[id]` | Deployment metadata, AI root-cause report, verified log citations, and **Investigate** trigger |
| **Incidents** | `/incidents` | Searchable investigation reports with `Verified / Inconclusive` filters and confidence badges |
| **Incident Detail** | `/incidents/[id]` | Root cause, suggested fix, confidence score, and line-cited log evidence |
| **Repositories** | `/repos` | GitHub App linking, repo sync, per-repo monitoring toggles, bulk actions, and workspace removal |
| **Integrations** | `/integrations` | Connect Vercel or Railway tokens, sync projects/services, and toggle per-service monitoring |
| **Team & Settings** | `/settings` | Workspace members, RBAC roles (`owner`, `admin`, `member`), invite tokens, and Email/Slack/Discord alert destinations |

---

## Tech stack & what each tool does

| Layer | Technology | Role in Runmark |
| :--- | :--- | :--- |
| **Frontend** | Next.js 15 (App Router) + TypeScript | Landing page, console UI, interactive demo mode, and type-safe API client |
| **Styling & Charts** | Tailwind CSS + Recharts | Warm editorial light UI (responsive mobile drawer) and 14-day analytics charts |
| **Auth** | Firebase Auth (Google + Email/Password) | Frontend sign-in; ID tokens are verified server-side against Google certificates |
| **Backend API** | Python 3.11 + FastAPI + Pydantic v2 | REST API, schema validation, workspace RBAC, and HMAC webhook verification |
| **Database & ORM** | Supabase (PostgreSQL) + SQLAlchemy 2 (async) | Stores users, workspaces, repos, runs, jobs, incidents, citations, and alerts |
| **Migrations** | Alembic | Versioned schema migrations |
| **Background Queue** | Redis + ARQ | Runs log fetching, AI analysis, and notifications asynchronously |
| **GitHub Integration** | GitHub App + Webhooks + REST API | RS256 JWT auth, per-workspace installation linking, webhooks, and log downloads |
| **Deployment Providers** | Modular `ProviderAdapter` (Vercel REST + Railway GraphQL) | Verifies tokens, syncs projects/services, polls deployments, and fetches build/runtime logs |
| **AI Investigation** | Groq API (default) / Ollama (local) | Structured root-cause diagnosis via direct `httpx` |
| **Notifications** | Resend (Email) + Slack + Discord Webhooks | Per-destination deduplicated alerts with incident links |

---

## Production architecture

| Component | Host | Notes |
| :--- | :--- | :--- |
| **Frontend** | Vercel | `frontend/` root directory → `https://runmarkdev.vercel.app` |
| **API Server** | Railway | `backend/Dockerfile` (`uvicorn app.main:app`) → `https://runmark-production.up.railway.app` |
| **ARQ Worker** | Railway | Same `backend/Dockerfile` with Start Command `python -m arq app.workers.settings.WorkerSettings` |
| **PostgreSQL** | Supabase | `eu-west-1` (Ireland) |
| **Redis** | Upstash | `eu-west-1` (Ireland), TLS `rediss://` URL |

---

## Quick start

### 1. Environment
Copy `.env.example` to `.env` at the repo root and fill in:
- `DATABASE_URL` (Supabase PostgreSQL URI)
- `FIREBASE_PROJECT_ID` & `NEXT_PUBLIC_FIREBASE_*` (Firebase Web App)
- `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY_PATH` (or `GITHUB_APP_PRIVATE_KEY`), `GITHUB_WEBHOOK_SECRET`
- `GROQ_API_KEY` (or set `AI_PROVIDER=ollama` for local models)
- `RESEND_API_KEY` & `EMAIL_FROM` (optional, for email alerts)

### 2. Backend & background worker
```powershell
# Terminal 1: FastAPI
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m pytest -v
python -m alembic upgrade head
python -m uvicorn app.main:app --reload

# Terminal 2: Redis + ARQ worker (requires Docker)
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
App URL: `http://localhost:3000` *(uses Turbopack in dev)*

### 4. Local webhook tunnel (dev only)
```powershell
npx smee-client -u https://smee.io/<your-channel> -t http://localhost:8000/api/v1/webhooks/github
```

---

## Commands & why you run them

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

---

## Status

- **Phase 1 (Complete & Live):** GitHub Actions monitoring, idempotent webhooks, Redis + ARQ investigation worker, deterministic citation verifier, multi-workspace RBAC, Recharts analytics, Email/Slack/Discord alerts, and zero-login interactive demo mode.
- **Phase 2 (Complete & Live — Vercel & Railway):** Modular `ProviderAdapter` registry, Vercel REST & Railway GraphQL adapters, `/integrations`, `/deployments`, and deployment failure AI investigations. Additional providers (Render, Fly.io, Netlify) can be added via a single adapter file + registry entry.

---

## Acknowledgements

Runmark is heavily inspired by **[Opscend](https://github.com/abhi2k4/opscend)** ([opscend.abhishekthormothe.in](https://opscend.abhishekthormothe.in/)) — an open-source deployment investigator built by my senior [Abhishek Thormothe](https://abhishekthormothe.in/) that sparked the design and evidence-first philosophy behind this project.

