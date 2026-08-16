"""Failure diagnosis routes — "Why is my startup failing?" module."""
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Metric, Task
from app.models.analysis import Competitor
from app.models.business import AIAnalysis

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


class FailureSignal(BaseModel):
    category: str  # market, product, traction, financial, team, execution
    severity: str  # LOW, MEDIUM, HIGH, CRITICAL
    title: str
    evidence: str
    recommendation: str


class FailureDiagnosisResponse(BaseModel):
    overall_risk_score: int  # 0-100, higher = more at risk
    risk_level: str  # LOW, MEDIUM, HIGH, CRITICAL
    headline: str
    signals: List[FailureSignal]
    survival_actions: List[str]
    diagnosed_at: str
    source: str


def _diagnose(startup, db) -> dict:
    """Deterministic failure diagnosis from observable metrics."""
    signals: list[FailureSignal] = []

    # 1. Traction signals — growth & engagement
    metrics = db.query(Metric).filter(Metric.startup_id == startup.id).order_by(Metric.recorded_at.asc()).all()
    users_metrics = [m for m in metrics if m.name.lower() in {"users", "active_users", "signups"}]
    revenue_metrics = [m for m in metrics if m.name.lower() in {"revenue", "mrr", "arr"}]

    if len(users_metrics) >= 2:
        first, last = users_metrics[0].value, users_metrics[-1].value
        if first > 0 and last <= first:
            signals.append(FailureSignal(
                category="traction",
                severity="HIGH",
                title="User growth is flat or declining",
                evidence=f"Users went from {first:g} to {last:g} over {len(users_metrics)} datapoints.",
                recommendation="Audit your acquisition funnel and run 5 user interviews this week.",
            ))

    if len(revenue_metrics) >= 2:
        first, last = revenue_metrics[0].value, revenue_metrics[-1].value
        if last < first:
            signals.append(FailureSignal(
                category="financial",
                severity="HIGH",
                title="Revenue is trending down",
                evidence=f"Revenue went from {first:g} to {last:g}.",
                recommendation="Talk to 5 churned customers in the next 7 days.",
            ))

    if not metrics:
        signals.append(FailureSignal(
            category="traction",
            severity="MEDIUM",
            title="No traction metrics recorded",
            evidence="Zero metric entries — you can't see what's working.",
            recommendation="Start logging weekly users, signups, and revenue.",
        ))

    # 2. Market signals
    if not startup.target_customers:
        signals.append(FailureSignal(
            category="market",
            severity="HIGH",
            title="No target customer defined",
            evidence="Startup.target_customers is empty.",
            recommendation="Write one sentence: who exactly has the problem you solve?",
        ))
    if not startup.problem:
        signals.append(FailureSignal(
            category="market",
            severity="MEDIUM",
            title="Problem statement is empty",
            evidence="No problem description.",
            recommendation="Document the pain in the customer's words.",
        ))

    competitor_count = db.query(Competitor).filter(Competitor.startup_id == startup.id).count()
    if competitor_count == 0:
        signals.append(FailureSignal(
            category="market",
            severity="MEDIUM",
            title="No competitor research on file",
            evidence="Zero competitors tracked.",
            recommendation="Map at least 3 direct + 3 indirect competitors.",
        ))

    # 3. Execution signals
    task_total = db.query(Task).filter(Task.startup_id == startup.id).count()
    task_done = db.query(Task).filter(
        Task.startup_id == startup.id, Task.status == "COMPLETED"
    ).count()
    if task_total == 0:
        signals.append(FailureSignal(
            category="execution",
            severity="HIGH",
            title="No tasks tracked",
            evidence="Zero tasks in your backlog.",
            recommendation="Create the 5 most important tasks for this week.",
        ))
    elif task_done == 0:
        signals.append(FailureSignal(
            category="execution",
            severity="MEDIUM",
            title="Nothing completed yet",
            evidence=f"{task_total} tasks created, 0 marked COMPLETED.",
            recommendation="Close out at least one task today to build momentum.",
        ))
    elif task_total > 0 and (task_done / task_total) < 0.2:
        signals.append(FailureSignal(
            category="execution",
            severity="MEDIUM",
            title="Completion rate is low",
            evidence=f"Only {task_done}/{task_total} tasks completed.",
            recommendation="Cut scope — pick the 3 tasks that actually matter.",
        ))

    # 4. Financial signals
    if not startup.estimated_budget:
        signals.append(FailureSignal(
            category="financial",
            severity="LOW",
            title="No budget recorded",
            evidence="estimated_budget is 0.",
            recommendation="Set a realistic 6-month runway estimate.",
        ))
    if startup.current_funding and startup.estimated_budget:
        if startup.current_funding < (startup.estimated_budget * 0.1):
            signals.append(FailureSignal(
                category="financial",
                severity="MEDIUM",
                title="Funding is below 10% of budget",
                evidence=f"Funding {startup.current_funding:g} vs budget {startup.estimated_budget:g}.",
                recommendation="Decide: bootstrap longer, cut budget, or raise now.",
            ))

    # 5. Team signals
    if (startup.team_size or 0) <= 1 and task_total > 10:
        signals.append(FailureSignal(
            category="team",
            severity="MEDIUM",
            title="Solo founder with a heavy backlog",
            evidence=f"Team size 1, {task_total} tasks open.",
            recommendation="Find a co-founder or your first hire.",
        ))

    # Score
    severity_weights = {"LOW": 5, "MEDIUM": 15, "HIGH": 25, "CRITICAL": 40}
    risk_score = min(100, sum(severity_weights.get(s.severity, 0) for s in signals))
    if risk_score >= 70:
        risk_level = "CRITICAL"
    elif risk_score >= 45:
        risk_level = "HIGH"
    elif risk_score >= 20:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # Headline
    if not signals:
        headline = "No major failure signals detected. Keep shipping and logging metrics."
    else:
        top = max(signals, key=lambda s: severity_weights.get(s.severity, 0))
        headline = f"Top risk: {top.title}"

    # Survival actions
    survival_actions: list[str] = []
    seen_actions: set[str] = set()
    for s in sorted(signals, key=lambda x: severity_weights.get(x.severity, 0), reverse=True)[:5]:
        if s.recommendation not in seen_actions:
            survival_actions.append(s.recommendation)
            seen_actions.add(s.recommendation)

    return {
        "overall_risk_score": risk_score,
        "risk_level": risk_level,
        "headline": headline,
        "signals": [s.model_dump() for s in signals],
        "survival_actions": survival_actions,
        "diagnosed_at": datetime.now(timezone.utc).isoformat(),
        "source": "deterministic-diagnosis",
    }


@router.get("/startup/{startup_id}/failure-diagnosis", response_model=FailureDiagnosisResponse)
async def failure_diagnosis(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run deterministic failure diagnosis for the active startup."""
    startup = _verify_owner(startup_id, current_user, db)
    result = _diagnose(startup, db)
    db.add(AIAnalysis(
        startup_id=startup.id,
        analysis_type="failure",
        response=result,
        model="deterministic-diagnosis",
    ))
    db.commit()
    return FailureDiagnosisResponse(**result)
