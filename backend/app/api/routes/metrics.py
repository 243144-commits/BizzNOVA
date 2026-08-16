"""Metric routes (manual entry in prototype)."""
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Metric
from app.schemas.startup import MetricCreate, MetricPublic

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


@router.get("/startup/{startup_id}", response_model=List[MetricPublic])
async def list_metrics(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all metrics for a startup."""
    _verify_owner(startup_id, current_user, db)
    metrics = (
        db.query(Metric)
        .filter(Metric.startup_id == startup_id)
        .order_by(Metric.recorded_at.asc())
        .all()
    )
    return [MetricPublic.model_validate(m) for m in metrics]


@router.post("/startup/{startup_id}", response_model=MetricPublic, status_code=status.HTTP_201_CREATED)
async def create_metric(
    startup_id: int,
    payload: MetricCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record a new metric value."""
    _verify_owner(startup_id, current_user, db)
    metric = Metric(
        startup_id=startup_id,
        name=payload.name,
        value=payload.value,
        recorded_at=payload.recorded_at or datetime.utcnow(),
        note=payload.note,
    )
    db.add(metric)
    db.commit()
    db.refresh(metric)
    return MetricPublic.model_validate(metric)
