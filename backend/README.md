# BizzNova Backend

FastAPI + SQLAlchemy + PostgreSQL.

## Quick start

```bash
# 1. Copy environment template and fill in secrets
cp .env.example .env

# 2. Install dependencies
pip install -r requirements.txt

# 3. (Optional) Seed demo data
python -m app.utils.seed

# 4. Run the server
uvicorn app.main:app --reload --port 8000
```

API: http://localhost:8000
Docs: http://localhost:8000/api/docs

## Demo accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Founder | founder@demo.com | Demo@1234 |
| Mentor | mentor@demo.com | Demo@1234 |
| Investor | investor@demo.com | Demo@1234 |
| Admin | admin@demo.com | Demo@1234 |

## Tests

```bash
pytest
```
