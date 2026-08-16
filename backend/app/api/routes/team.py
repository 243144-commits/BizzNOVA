"""Team + mentor + connections routes."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.community import Connection, MentorRequest
from app.models.startup import Startup, StartupMember

router = APIRouter()


# ---------- Schemas ----------
class MentorCard(BaseModel):
    id: int
    full_name: Optional[str]
    bio: Optional[str]
    location: Optional[str]
    expertise: List[str]
    industry: Optional[str]
    years_experience: int
    is_available: bool


class InvestorCard(BaseModel):
    id: int
    full_name: Optional[str]
    bio: Optional[str]
    location: Optional[str]
    firm_name: Optional[str]
    investment_range_min: int
    investment_range_max: int
    preferred_industries: List[str]
    preferred_stages: List[str]


class ConnectionCreate(BaseModel):
    receiver_id: int
    message: Optional[str] = None


class ConnectionPublic(BaseModel):
    id: int
    requester_id: int
    receiver_id: int
    status: str
    message: Optional[str]
    created_at: str

    class Config:
        from_attributes = True


class MentorRequestCreate(BaseModel):
    mentor_id: int
    startup_id: Optional[int] = None
    topic: Optional[str] = None
    message: Optional[str] = None


class MentorRequestPublic(BaseModel):
    id: int
    founder_id: int
    mentor_id: int
    startup_id: Optional[int]
    topic: Optional[str]
    message: Optional[str]
    status: str
    created_at: str

    class Config:
        from_attributes = True


class AddMemberRequest(BaseModel):
    user_id: int
    role: Optional[str] = None
    is_cofounder: int = 0


class StartupMemberPublic(BaseModel):
    id: int
    startup_id: int
    user_id: int
    role: Optional[str]
    is_cofounder: int
    user: dict  # {id, email, full_name}

    class Config:
        from_attributes = True


import json


def _parse_list(val: Optional[str]) -> list:
    if not val:
        return []
    try:
        return json.loads(val)
    except Exception:
        return [x.strip() for x in val.split(",") if x.strip()]


# ---------- Mentors ----------
@router.get("/mentors", response_model=List[MentorCard])
async def list_mentors(
    industry: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(User).filter(User.role == "MENTOR")
    mentors = q.all()
    cards = []
    for m in mentors:
        mp = m.mentor_profile
        if industry and mp and mp.industry and industry.lower() not in (mp.industry or "").lower():
            continue
        cards.append(MentorCard(
            id=m.id,
            full_name=m.full_name,
            bio=m.bio,
            location=m.location,
            expertise=_parse_list(mp.expertise if mp else None),
            industry=mp.industry if mp else None,
            years_experience=mp.years_experience if mp else 0,
            is_available=bool(mp.is_available) if mp else True,
        ))
    return cards


@router.get("/investors", response_model=List[InvestorCard])
async def list_investors(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    investors = db.query(User).filter(User.role == "INVESTOR").all()
    cards = []
    for inv in investors:
        ip = inv.investor_profile
        cards.append(InvestorCard(
            id=inv.id,
            full_name=inv.full_name,
            bio=inv.bio,
            location=inv.location,
            firm_name=ip.firm_name if ip else None,
            investment_range_min=ip.investment_range_min if ip else 0,
            investment_range_max=ip.investment_range_max if ip else 0,
            preferred_industries=_parse_list(ip.preferred_industries if ip else None),
            preferred_stages=_parse_list(ip.preferred_stages if ip else None),
        ))
    return cards


# ---------- Connections ----------
@router.get("/connections", response_model=List[ConnectionPublic])
async def list_connections(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = db.query(Connection).filter(
        (Connection.requester_id == current_user.id) | (Connection.receiver_id == current_user.id)
    ).order_by(Connection.created_at.desc()).all()
    return rows


@router.post("/connections", response_model=ConnectionPublic)
async def create_connection(
    payload: ConnectionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.receiver_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot connect to yourself")
    receiver = db.query(User).filter(User.id == payload.receiver_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="User not found")
    # Idempotent: if an existing connection exists, return it.
    existing = db.query(Connection).filter(
        ((Connection.requester_id == current_user.id) & (Connection.receiver_id == payload.receiver_id)) |
        ((Connection.requester_id == payload.receiver_id) & (Connection.receiver_id == current_user.id))
    ).first()
    if existing:
        return existing
    conn = Connection(
        requester_id=current_user.id,
        receiver_id=payload.receiver_id,
        status="PENDING",
        message=payload.message,
    )
    db.add(conn)
    db.commit()
    db.refresh(conn)
    return conn


@router.patch("/connections/{conn_id}", response_model=ConnectionPublic)
async def update_connection(
    conn_id: int,
    status: str,  # ACCEPTED or REJECTED
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if status not in {"ACCEPTED", "REJECTED", "PENDING"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    conn = db.query(Connection).filter(Connection.id == conn_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    if conn.receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the receiver can update")
    conn.status = status
    db.commit()
    db.refresh(conn)
    return conn


# ---------- Mentor requests ----------
@router.get("/mentor-requests", response_model=List[MentorRequestPublic])
async def list_mentor_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "MENTOR":
        return db.query(MentorRequest).filter(MentorRequest.mentor_id == current_user.id).all()
    return db.query(MentorRequest).filter(MentorRequest.founder_id == current_user.id).all()


@router.post("/mentor-requests", response_model=MentorRequestPublic)
async def create_mentor_request(
    payload: MentorRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mentor = db.query(User).filter(User.id == payload.mentor_id, User.role == "MENTOR").first()
    if not mentor:
        raise HTTPException(status_code=404, detail="Mentor not found")
    if payload.startup_id:
        startup = db.query(Startup).filter(Startup.id == payload.startup_id).first()
        if not startup:
            raise HTTPException(status_code=404, detail="Startup not found")
        if startup.owner_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not your startup")
    req = MentorRequest(
        founder_id=current_user.id,
        mentor_id=payload.mentor_id,
        startup_id=payload.startup_id,
        topic=payload.topic,
        message=payload.message,
        status="PENDING",
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.patch("/mentor-requests/{req_id}", response_model=MentorRequestPublic)
async def update_mentor_request(
    req_id: int,
    status: str,  # ACCEPTED, DECLINED, COMPLETED
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if status not in {"ACCEPTED", "DECLINED", "COMPLETED"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    req = db.query(MentorRequest).filter(MentorRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if current_user.id not in (req.founder_id, req.mentor_id):
        raise HTTPException(status_code=403, detail="Not your request")
    req.status = status
    db.commit()
    db.refresh(req)
    return req


# ---------- Startup members ----------
@router.get("/startup/{startup_id}/members", response_model=List[StartupMemberPublic])
async def list_members(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    members = db.query(StartupMember).filter(StartupMember.startup_id == startup_id).all()
    result = []
    for m in members:
        u = db.query(User).filter(User.id == m.user_id).first()
        result.append(StartupMemberPublic(
            id=m.id, startup_id=m.startup_id, user_id=m.user_id,
            role=m.role, is_cofounder=m.is_cofounder,
            user={"id": u.id, "email": u.email, "full_name": u.full_name} if u else {},
        ))
    return result


@router.post("/startup/{startup_id}/members", response_model=StartupMemberPublic)
async def add_member(
    startup_id: int,
    payload: AddMemberRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can add members")
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    member = StartupMember(
        startup_id=startup_id, user_id=payload.user_id,
        role=payload.role, is_cofounder=payload.is_cofounder,
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return StartupMemberPublic(
        id=member.id, startup_id=member.startup_id, user_id=member.user_id,
        role=member.role, is_cofounder=member.is_cofounder,
        user={"id": user.id, "email": user.email, "full_name": user.full_name},
    )


@router.delete("/startup/{startup_id}/members/{member_id}", status_code=204)
async def remove_member(
    startup_id: int,
    member_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can remove members")
    member = db.query(StartupMember).filter(
        StartupMember.startup_id == startup_id, StartupMember.id == member_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(member)
    db.commit()
