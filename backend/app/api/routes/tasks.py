"""Task management routes scoped to a startup."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Task, TaskStatus, TaskPriority
from app.schemas.startup import TaskCreate, TaskUpdate, TaskPublic

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your startup")
    return startup


@router.get("/startup/{startup_id}", response_model=List[TaskPublic])
async def list_tasks(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all tasks for a startup."""
    _verify_owner(startup_id, current_user, db)
    tasks = db.query(Task).filter(Task.startup_id == startup_id).order_by(Task.created_at.desc()).all()
    return [TaskPublic.model_validate(t) for t in tasks]


@router.post("/startup/{startup_id}", response_model=TaskPublic, status_code=status.HTTP_201_CREATED)
async def create_task(
    startup_id: int,
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new task for a startup."""
    _verify_owner(startup_id, current_user, db)
    # Validate enum values
    try:
        priority = TaskPriority(payload.priority)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid priority. Use {[p.value for p in TaskPriority]}")
    try:
        status_v = TaskStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status. Use {[s.value for s in TaskStatus]}")

    task = Task(
        startup_id=startup_id,
        title=payload.title,
        description=payload.description,
        priority=priority,
        status=status_v,
        deadline=payload.deadline,
        assigned_user_id=payload.assigned_user_id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return TaskPublic.model_validate(task)


@router.patch("/{task_id}", response_model=TaskPublic)
async def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    _verify_owner(task.startup_id, current_user, db)

    data = payload.model_dump(exclude_unset=True)
    if "priority" in data:
        try:
            data["priority"] = TaskPriority(data["priority"])
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid priority")
    if "status" in data:
        try:
            data["status"] = TaskStatus(data["status"])
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid status")

    for k, v in data.items():
        setattr(task, k, v)
    db.commit()
    db.refresh(task)
    return TaskPublic.model_validate(task)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    _verify_owner(task.startup_id, current_user, db)
    db.delete(task)
    db.commit()
    return None
