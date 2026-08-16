"""Deterministic startup health scoring.

Mirrors PRD section #23 weights. AI explains; backend computes.
"""
from datetime import datetime, timezone
from typing import Any


_WEIGHTS = {
    "validation": 0.20,
    "market": 0.20,
    "product": 0.15,
    "traction": 0.20,
    "financial": 0.15,
    "execution": 0.10,
}


class HealthService:
    """Compute a 0-100 health score from measurable factors."""

    def compute(self, startup, db) -> dict[str, Any]:
        # Validation: presence of problem/solution + stage progress
        problem_filled = bool(startup.problem and startup.solution)
        stage = str(getattr(startup.stage, "value", startup.stage) or "IDEA").upper()
        stage_index = {"IDEA": 0, "VALIDATION": 1, "MVP": 2, "EARLY_TRACTION": 3, "GROWTH": 4, "SCALE": 5}.get(stage, 0)
        validation = min(100, 30 + (30 if problem_filled else 0) + (stage_index * 8))

        # Market: industry + target customers + competitor presence
        market = 40
        if startup.industry:
            market += 15
        if startup.target_customers:
            market += 15
        competitor_count = db.query(__import__("app").models.analysis.Competitor).filter_by(startup_id=startup.id).count() \
            if False else 0  # placeholder; real count below
        from app.models.analysis import Competitor
        competitor_count = db.query(Competitor).filter(Competitor.startup_id == startup.id).count()
        if competitor_count > 0:
            market += min(20, competitor_count * 5)
        market = min(100, market)

        # Product: MVP features / tasks completed
        from app.models.task_metric import Task
        total_tasks = db.query(Task).filter(Task.startup_id == startup.id).count()
        completed_tasks = db.query(Task).filter(
            Task.startup_id == startup.id, Task.status == "COMPLETED"
        ).count()
        product = min(100, (completed_tasks * 12) if total_tasks else 0)

        # Traction: count of metrics recorded + recent activity
        from app.models.task_metric import Metric
        metric_count = db.query(Metric).filter(Metric.startup_id == startup.id).count()
        traction = min(100, metric_count * 8 + (10 if metric_count > 0 else 0))

        # Financial: funding + budget
        financial = 30
        if startup.estimated_budget and startup.estimated_budget > 0:
            financial += 30
        if startup.current_funding and startup.current_funding > 0:
            financial += 40
        financial = min(100, financial)

        # Execution: team size + stage
        execution = min(100, startup.team_size * 15 + (stage_index * 5))

        overall = round(sum(v * _WEIGHTS[k] for k, v in {
            "validation": validation,
            "market": market,
            "product": product,
            "traction": traction,
            "financial": financial,
            "execution": execution,
        }.items()))

        weakest = min(
            (("validation", validation), ("market", market), ("product", product),
             ("traction", traction), ("financial", financial), ("execution", execution)),
            key=lambda x: x[1],
        )[0]
        strongest = max(
            (("validation", validation), ("market", market), ("product", product),
             ("traction", traction), ("financial", financial), ("execution", execution)),
            key=lambda x: x[1],
        )[0]

        recs = {
            "validation": "Add clearer problem and solution statements.",
            "market": "Add target customers and at least one competitor.",
            "product": "Create and complete MVP tasks to advance the product.",
            "traction": "Record usage metrics to demonstrate traction.",
            "financial": "Document your budget and any current funding.",
            "execution": "Add team members and progress the startup stage.",
        }
        return {
            "overall": int(overall),
            "validation": int(validation),
            "market": int(market),
            "product": int(product),
            "traction": int(traction),
            "financial": int(financial),
            "execution": int(execution),
            "trend": "stable",  # Trend needs historical snapshots; placeholder for now.
            "weakest_area": weakest,
            "strongest_area": strongest,
            "recommended_action": recs[weakest],
            "computed_at": datetime.now(timezone.utc).isoformat(),
        }


health_service = HealthService()
