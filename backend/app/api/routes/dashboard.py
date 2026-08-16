"""Dashboard data: aggregated KPIs and recent items."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Task, Metric
from app.schemas.startup import StartupPublic

router = APIRouter()


@router.get("/overview", response_model=dict)
async def overview(
    startup_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Aggregate KPI data for the founder dashboard.

    If startup_id is omitted, returns the user's most recent startup.
    """
    if startup_id:
        startup = db.query(Startup).filter(Startup.id == startup_id).first()
        if not startup or (startup.owner_id != current_user.id and current_user.role != "ADMIN"):
            raise HTTPException(status_code=404, detail="Startup not found")
    else:
        startup = (
            db.query(Startup)
            .filter(Startup.owner_id == current_user.id)
            .order_by(Startup.updated_at.desc())
            .first()
        )
    if not startup:
        return {
            "startup": None,
            "kpis": {
                "total_startups": 0,
                "open_tasks": 0,
                "completed_tasks": 0,
                "metrics_recorded": 0,
            },
            "recent_tasks": [],
        }

    open_tasks = db.query(Task).filter(
        Task.startup_id == startup.id, Task.status != "COMPLETED"
    ).count()
    completed_tasks = db.query(Task).filter(
        Task.startup_id == startup.id, Task.status == "COMPLETED"
    ).count()
    metrics_count = db.query(Metric).filter(Metric.startup_id == startup.id).count()
    total_startups = db.query(Startup).filter(Startup.owner_id == current_user.id).count()

    recent_tasks = (
        db.query(Task)
        .filter(Task.startup_id == startup.id)
        .order_by(Task.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "startup": StartupPublic.model_validate(startup).model_dump(),
        "kpis": {
            "total_startups": total_startups,
            "open_tasks": open_tasks,
            "completed_tasks": completed_tasks,
            "metrics_recorded": metrics_count,
        },
        "recent_tasks": [
            {
                "id": t.id,
                "title": t.title,
                "status": t.status.value if hasattr(t.status, "value") else t.status,
                "priority": t.priority.value if hasattr(t.priority, "value") else t.priority,
            }
            for t in recent_tasks
        ],
    }
