# Runmark

GitHub Actions workflow & deployment failure monitoring with evidence-backed AI root-cause investigation.

## Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Firebase Auth
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy (async), Alembic
- **Database:** Supabase (PostgreSQL)
- **Background Jobs:** Redis + ARQ
- **AI:** Groq API (default) with swappable Ollama adapter
- **Notifications:** Discord Webhooks + Email (Resend)

## Project Structure
```text
Runmark/
├── backend/            # FastAPI, SQLAlchemy models, Alembic migrations, pytest suite
├── frontend/           # Next.js App Router, Tailwind CSS, Firebase Auth UI
├── docker-compose.yml  # Local Redis for ARQ background jobs
└── .env.example        # Environment variable template
```

## Quickstart

### 1. Configure Environment
Copy `.env.example` to `.env` at the repo root and fill in:
- `DATABASE_URL` (Supabase PostgreSQL URI)
- `FIREBASE_PROJECT_ID` and `NEXT_PUBLIC_FIREBASE_*` (Firebase Web App config)

### 2. Backend (FastAPI + Supabase)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m pytest -v
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```
API docs: `http://localhost:8000/docs` | Healthcheck: `http://localhost:8000/health`

### 3. Frontend (Next.js)
```powershell
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:3000`

## Milestones
- [x] **Milestone 1:** Backend foundation, Supabase async SQLAlchemy, Alembic (`users`, `workspaces`, `workspace_memberships`, `workspace_invites`)
- [x] **Milestone 2:** Firebase Auth (Google + Email/Password), Personal Workspace auto-creation, Team RBAC & invites, Next.js UI shell
- [ ] **Milestone 3:** GitHub App integration & repository monitoring selection
- [ ] **Milestone 4:** Idempotent GitHub webhooks (`workflow_run`, `workflow_job`)
- [ ] **Milestone 5:** ARQ background worker & evidence-bound AI investigation (Groq / Ollama)
- [ ] **Milestone 6:** Per-destination notifications (Discord + Email)
- [ ] **Milestone 7:** Full dashboard, Recharts analytics & incident evidence viewer
