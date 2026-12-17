# Runmark

GitHub Actions workflow & deployment failure monitoring with evidence-backed AI root-cause investigation.

## Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Firebase Auth
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy (async), Alembic
- **Database:** Supabase (PostgreSQL)
- **Background Jobs:** Redis + ARQ
- **AI:** Groq API (default) with swappable Ollama adapter
- **Notifications:** Discord Webhooks + Email (Resend)

## Quickstart (Backend — Milestone 1)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
pytest -v
alembic upgrade head
```
