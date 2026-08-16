"""Demo seed data. Run with: `python -m app.utils.seed`"""
import app.models  # noqa: F401 — registers all models with Base.metadata
from app.core.database import SessionLocal, engine, Base
from app.core.security import hash_password
from app.models.user import User
from app.models.startup import Startup, StartupStage
from app.models.task_metric import Task, TaskStatus, TaskPriority, Metric
from app.models.analysis import Competitor


DEMO_PASSWORD = "Demo@1234"


def seed():
    # Ensure all tables exist (no-op if already created).
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Idempotent: skip if demo data already loaded.
        if db.query(User).filter(User.email == "founder@demo.com").first():
            print("Demo data already seeded.")
            return

        # --- Users
        founder = User(
            email="founder@demo.com",
            full_name="Demo Founder",
            hashed_password=hash_password(DEMO_PASSWORD),
            role="FOUNDER",
            is_active=True,
        )
        mentor = User(
            email="mentor@demo.com",
            full_name="Demo Mentor",
            hashed_password=hash_password(DEMO_PASSWORD),
            role="MENTOR",
            is_active=True,
        )
        investor = User(
            email="investor@demo.com",
            full_name="Demo Investor",
            hashed_password=hash_password(DEMO_PASSWORD),
            role="INVESTOR",
            is_active=True,
        )
        admin = User(
            email="admin@demo.com",
            full_name="Demo Admin",
            hashed_password=hash_password(DEMO_PASSWORD),
            role="ADMIN",
            is_active=True,
        )
        db.add_all([founder, mentor, investor, admin])
        db.flush()

        # --- Demo startup
        startup = Startup(
            owner_id=founder.id,
            name="StockPilot",
            one_line_idea="AI inventory intelligence for local retail shops.",
            problem="Local retailers overstock or stockout because they have no demand signal.",
            solution="Lightweight AI that predicts SKU-level demand from sales history and local events.",
            target_customers="Small retail shop owners in tier 1-2 cities, 1-5 stores.",
            industry="Retail Tech",
            location="India",
            business_model="SaaS",
            expected_pricing="₹999/month per store",
            stage=StartupStage.VALIDATION,
            team_size=2,
            estimated_budget=500000,
            current_funding=100000,
            product_status="MVP in progress",
        )
        db.add(startup)
        db.flush()

        # --- Tasks
        db.add_all([
            Task(startup_id=startup.id, title="Interview 10 shop owners", priority=TaskPriority.HIGH, status=TaskStatus.IN_PROGRESS,
                 description="Validate the overstock problem with real shop owners."),
            Task(startup_id=startup.id, title="Build SKU demand model", priority=TaskPriority.HIGH, status=TaskStatus.TODO,
                 description="Baseline forecast model on synthetic data."),
            Task(startup_id=startup.id, title="Landing page + pricing test", priority=TaskPriority.MEDIUM, status=TaskStatus.TODO,
                 description="Test ₹999 vs ₹1499 pricing."),
            Task(startup_id=startup.id, title="Onboard 3 pilot stores", priority=TaskPriority.CRITICAL, status=TaskStatus.BLOCKED,
                 description="Need at least 3 paying pilots for PMF signal."),
        ])

        # --- Metrics (a few months of dummy history)
        from datetime import datetime, timedelta
        today = datetime.utcnow()
        for i, (users, revenue) in enumerate([(12, 0), (28, 3000), (54, 9000), (95, 18000)]):
            db.add(Metric(
                startup_id=startup.id, name="users", value=users,
                recorded_at=today - timedelta(days=30 * (3 - i)),
            ))
            db.add(Metric(
                startup_id=startup.id, name="revenue", value=revenue,
                recorded_at=today - timedelta(days=30 * (3 - i)),
            ))

        # --- Competitors
        db.add_all([
            Competitor(startup_id=startup.id, name="StockTrim", product="Inventory forecasting for SMB retail",
                       pricing="$29/mo", target_audience="US/EU SMB retail",
                       strengths="Mature product", weaknesses="Not built for India", market_position="Niche"),
            Competitor(startup_id=startup.id, name="Generic Tally plugins", product="Basic reorder alerts",
                       pricing="One-time ₹5000", target_audience="Tally users in India",
                       strengths="Wide Tally install base", weaknesses="No AI/forecast", market_position="Low-end"),
        ])

        db.commit()
        print(f"Demo data seeded. Login: founder@demo.com / {DEMO_PASSWORD}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
