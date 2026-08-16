"""Growth analytics routes — aggregated metric insights + AI commentary."""
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Metric
from app.api.routes.failure import _verify_owner

router = APIRouter()


class GrowthPoint(BaseModel):
    period: str  # 'YYYY-MM' or 'YYYY-MM-DD'
    value: float
    delta: Optional[float] = None  # change vs prior period


class GrowthSeries(BaseModel):
    name: str
    points: List[GrowthPoint]


class GrowthSummary(BaseModel):
    series: List[GrowthSeries]
    latest: dict  # name -> latest value
    changes: dict  # name -> % change from first datapoint
    summary: str
    computed_at: str


def _bucket_key(recorded_at: datetime, granularity: str) -> str:
    if granularity == "month":
        return recorded_at.strftime("%Y-%m")
    return recorded_at.strftime("%Y-%m-%d")


@router.get("/startup/{startup_id}/growth", response_model=GrowthSummary)
async def growth_summary(
    startup_id: int,
    granularity: str = "week",  # 'day' | 'week' | 'month'
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return aggregated metric series + a narrative summary."""
    startup = _verify_owner(startup_id, current_user, db)

    if granularity not in {"day", "week", "month"}:
        granularity = "week"

    metrics = (
        db.query(Metric)
        .filter(Metric.startup_id == startup_id)
        .order_by(Metric.recorded_at.asc())
        .all()
    )

    # Group by metric name -> bucket -> max value
    buckets: dict[str, dict[str, float]] = defaultdict(dict)
    for m in metrics:
        key = _bucket_key(m.recorded_at, granularity)
        # Take the max value in the bucket (so we capture peak activity, not double-count).
        buckets[m.name][key] = max(buckets[m.name].get(key, float("-inf")), float(m.value))

    series: list[GrowthSeries] = []
    latest: dict[str, float] = {}
    changes: dict[str, float] = {}

    for name, periods in buckets.items():
        # Sort periods chronologically (YYYY-MM-DD sorts lexicographically).
        sorted_keys = sorted(periods.keys())
        points: list[GrowthPoint] = []
        prev: Optional[float] = None
        for pk in sorted_keys:
            v = float(periods[pk])
            delta = (v - prev) if prev is not None else None
            points.append(GrowthPoint(period=pk, value=round(v, 2), delta=round(delta, 2) if delta is not None else None))
            prev = v
        series.append(GrowthSeries(name=name, points=points))

        if sorted_keys:
            first_v = float(periods[sorted_keys[0]])
            last_v = float(periods[sorted_keys[-1]])
            latest[name] = round(last_v, 2)
            if first_v != 0:
                changes[name] = round(((last_v - first_v) / first_v) * 100, 1)
            else:
                changes[name] = 0.0

    # Build a human-readable summary
    if not series:
        summary = "No metrics yet. Start logging weekly users, signups, and revenue to see your growth curve."
    else:
        top_growing = sorted(changes.items(), key=lambda x: x[1], reverse=True)[:2]
        top_declining = sorted(changes.items(), key=lambda x: x[1])[:2]
        bullets = []
        for name, pct in top_growing:
            bullets.append(f"{name} {pct:+.1f}%")
        for name, pct in top_declining:
            if pct < 0:
                bullets.append(f"{name} {pct:+.1f}%")
        summary = " · ".join(bullets) if bullets else "Flat across all metrics — try logging a few weeks of data."

    return GrowthSummary(
        series=series,
        latest=latest,
        changes=changes,
        summary=summary,
        computed_at=datetime.now(timezone.utc).isoformat(),
    )
