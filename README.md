# BizzNova

> **AI-Powered Startup Intelligence, Validation & Growth Platform**

Move from **IDEA → VALIDATION → MARKET RESEARCH → COMPETITOR ANALYSIS → BUSINESS PLANNING → PRODUCT → LEGAL → TEAM → FUNDING → LAUNCH → GROWTH** with an intelligent startup operating system.

## Architecture

```
┌────────────────────┐    REST    ┌─────────────────────┐    SQL    ┌────────────┐
│  React (Vite+TS)   │ ─────────▶ │  FastAPI (Python)   │ ────────▶ │ PostgreSQL │
│  Tailwind + shadcn │            │  SQLAlchemy + JWT   │           └────────────┘
│  Recharts          │            │  Gemini (server)    │
└────────────────────┘            │  Health/Scoring/Rev │
                                   └─────────────────────┘
```

Monolithic FastAPI. No microservices. Deterministic scoring; AI is supplemental.

## Quick start

### 1. Backend
```bash
cd backend
cp .env.example .env          # fill in DATABASE_URL, JWT_SECRET, GEMINI_API_KEY
pip install -r requirements.txt
python -m app.utils.seed      # optional demo data
uvicorn app.main:app --reload --port 8000
```

API → http://localhost:8000 · Docs → http://localhost:8000/api/docs

### 2. Frontend
```bash
cd frontend
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:8000
npm install
npm run dev
```

UI → http://localhost:5173

### 3. Demo accounts
| Role | Email | Password |
|------|-------|----------|
| Founder | `founder@demo.com` | `Demo@1234` |
| Mentor | `mentor@demo.com` | `Demo@1234` |
| Investor | `investor@demo.com` | `Demo@1234` |
| Admin | `admin@demo.com` | `Demo@1234` |

## Status

See [PROJECT_STATUS.md](./PROJECT_STATUS.md) for what's built and what's next.

**Foundation complete.** Day 1 deliverables (per PRD §64):
- ✅ Backend structure, FastAPI app, config, env
- ✅ Database models (all 30+ entities from PRD §41)
- ✅ JWT auth (register, login, /me, logout)
- ✅ Frontend Vite/TS/Tailwind/shadcn-style
- ✅ Sidebar, topbar, theme toggle, auth-gated routing
- ✅ Initial founder dashboard (real KPIs from backend)
- ✅ Health engine, AI service with deterministic fallback
- ✅ Smoke tests, demo seed, .env.example files

Feature modules (idea, market, competitors, business model, MVP, roadmap, tasks, metrics, funding, growth, failure diagnosis, opportunities, risks, competitions, networking, admin) — ready to build per PRD §63 implementation order.
