"""Competitions + Notifications + Admin routes."""
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.community import (
    Competition, CompetitionEntry, CompetitionScore,
    AuditLog,
)
from app.models.business import AIAnalysis, Notification
from app.services.ai_service import ai_service

router = APIRouter()


# ---------- Schemas ----------
class CompetitionCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    deadline: Optional[datetime] = None
    prize: Optional[str] = None


class CompetitionPublic(BaseModel):
    id: int
    title: str
    description: Optional[str]
    category: Optional[str]
    deadline: Optional[datetime]
    prize: Optional[str]
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True


class EntryCreate(BaseModel):
    competition_id: int
    startup_id: int
    submission_text: Optional[str] = None


class EntryPublic(BaseModel):
    id: int
    competition_id: int
    startup_id: int
    submission_text: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class ScorePublic(BaseModel):
    id: int
    entry_id: int
    innovation_score: int
    problem_score: int
    market_score: int
    execution_score: int
    business_model_score: int
    total_score: int
    judge_notes: Optional[str]

    class Config:
        from_attributes = True


class JudgeRequest(BaseModel):
    entry_id: int
    innovation_score: int
    problem_score: int
    market_score: int
    execution_score: int
    business_model_score: int
    judge_notes: Optional[str] = None


class NotificationPublic(BaseModel):
    id: int
    user_id: int
    title: str
    body: Optional[str]
    type: Optional[str]
    is_read: int
    related_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class AdminStats(BaseModel):
    total_users: int
    total_startups: int
    total_competitions: int
    total_ai_analyses: int
    by_role: dict


class AdminUserPublic(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Competitions ----------
@router.get("/competitions", response_model=List[CompetitionPublic])
async def list_competitions(
    category: Optional[str] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Competition)
    if active_only:
        q = q.filter(Competition.is_active == 1)
    if category:
        q = q.filter(Competition.category == category)
    return q.order_by(Competition.deadline.asc().nullslast()).all()


@router.post("/competitions", response_model=CompetitionPublic)
async def create_competition(
    payload: CompetitionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    comp = Competition(**payload.model_dump(), is_active=1)
    db.add(comp)
    db.commit()
    db.refresh(comp)
    db.add(AuditLog(actor_id=current_user.id, action="competition.create", entity_type="competition", entity_id=comp.id))
    db.commit()
    return comp


@router.post("/competitions/{comp_id}/enter", response_model=EntryPublic)
async def enter_competition(
    comp_id: int,
    startup_id: int,
    submission_text: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    comp = db.query(Competition).filter(Competition.id == comp_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Competition not found")
    if not comp.is_active:
        raise HTTPException(status_code=400, detail="Competition is closed")
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup or startup.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your startup")
    existing = db.query(CompetitionEntry).filter(
        CompetitionEntry.competition_id == comp_id,
        CompetitionEntry.startup_id == startup_id,
    ).first()
    if existing:
        return existing
    entry = CompetitionEntry(
        competition_id=comp_id, startup_id=startup_id,
        submission_text=submission_text,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/competitions/{comp_id}/entries", response_model=List[EntryPublic])
async def list_entries(
    comp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(CompetitionEntry).filter(CompetitionEntry.competition_id == comp_id).all()


@router.post("/competitions/{comp_id}/judge", response_model=ScorePublic)
async def judge_entry(
    comp_id: int,
    payload: JudgeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "INVESTOR")),
):
    entry = db.query(CompetitionEntry).filter(CompetitionEntry.id == payload.entry_id).first()
    if not entry or entry.competition_id != comp_id:
        raise HTTPException(status_code=404, detail="Entry not found")
    existing = db.query(CompetitionScore).filter(CompetitionScore.entry_id == payload.entry_id).first()
    total = (
        payload.innovation_score + payload.problem_score + payload.market_score
        + payload.execution_score + payload.business_model_score
    )
    if existing:
        for k, v in payload.model_dump(exclude={"entry_id"}).items():
            setattr(existing, k, v)
        existing.total_score = total
    else:
        existing = CompetitionScore(entry_id=payload.entry_id, total_score=total, **payload.model_dump(exclude={"entry_id"}))
        db.add(existing)
    db.commit()
    db.refresh(existing)
    return existing


@router.get("/competitions/{comp_id}/leaderboard")
async def leaderboard(
    comp_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    entries = db.query(CompetitionEntry).filter(CompetitionEntry.competition_id == comp_id).all()
    rows = []
    for e in entries:
        score = db.query(CompetitionScore).filter(CompetitionScore.entry_id == e.id).first()
        startup = db.query(Startup).filter(Startup.id == e.startup_id).first()
        rows.append({
            "entry_id": e.id,
            "startup_id": e.startup_id,
            "startup_name": startup.name if startup else None,
            "total_score": score.total_score if score else 0,
            "innovation_score": score.innovation_score if score else 0,
            "problem_score": score.problem_score if score else 0,
            "market_score": score.market_score if score else 0,
            "execution_score": score.execution_score if score else 0,
            "business_model_score": score.business_model_score if score else 0,
        })
    rows.sort(key=lambda r: r["total_score"], reverse=True)
    return rows


# ---------- Notifications ----------
@router.get("/notifications", response_model=List[NotificationPublic])
async def list_notifications(
    unread_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        q = q.filter(Notification.is_read == 0)
    return q.order_by(Notification.created_at.desc()).limit(100).all()


@router.patch("/notifications/{notif_id}", response_model=NotificationPublic)
async def mark_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if not n or n.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = 1
    db.commit()
    db.refresh(n)
    return n


@router.post("/notifications/mark-all-read")
async def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id, Notification.is_read == 0
    ).update({"is_read": 1})
    db.commit()
    return {"status": "ok"}


def _emit_notification(db: Session, user_id: int, title: str, body: str, type_: str, related_url: str | None = None):
    n = Notification(user_id=user_id, title=title, body=body, type=type_, related_url=related_url)
    db.add(n)
    db.commit()
    return n


# ---------- Admin ----------
@router.get("/admin/stats", response_model=AdminStats)
async def admin_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    by_role = dict(db.query(User.role, func.count(User.id)).group_by(User.role).all())
    return AdminStats(
        total_users=db.query(User).count(),
        total_startups=db.query(Startup).count(),
        total_competitions=db.query(Competition).count(),
        total_ai_analyses=db.query(AIAnalysis).count(),
        by_role=by_role,
    )


@router.get("/admin/users", response_model=List[AdminUserPublic])
async def admin_users(
    role: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    return q.order_by(User.created_at.desc()).limit(200).all()


@router.patch("/admin/users/{user_id}/toggle-active", response_model=AdminUserPublic)
async def toggle_active(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    u.is_active = not u.is_active
    db.add(AuditLog(actor_id=current_user.id, action="user.toggle_active", entity_type="user", entity_id=u.id, details={"new_state": u.is_active}))
    db.commit()
    db.refresh(u)
    return u
