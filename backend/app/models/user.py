"""User-related models: User, FounderProfile, MentorProfile, InvestorProfile."""
from sqlalchemy import Column, String, Boolean, ForeignKey, Integer, Text
from sqlalchemy.orm import relationship

from app.models.base import BaseModel


class User(BaseModel):
    """Core user record. Role determines authorization rules."""
    __tablename__ = "users"

    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), nullable=False, default="FOUNDER")  # FOUNDER, MENTOR, INVESTOR, ADMIN
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    avatar_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    location = Column(String(255), nullable=True)

    # Role-specific profiles (one-to-one)
    founder_profile = relationship("FounderProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    mentor_profile = relationship("MentorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    investor_profile = relationship("InvestorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")

    # Reverse relationships
    startups_owned = relationship("Startup", back_populates="owner", cascade="all, delete-orphan")


class FounderProfile(BaseModel):
    """Extra fields for FOUNDER users."""
    __tablename__ = "founder_profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    skills = Column(Text, nullable=True)  # JSON string
    experience = Column(Text, nullable=True)
    industries = Column(Text, nullable=True)  # JSON string
    availability = Column(String(50), default="FULL_TIME")
    role_wanted = Column(String(255), nullable=True)

    user = relationship("User", back_populates="founder_profile")


class MentorProfile(BaseModel):
    """Extra fields for MENTOR users."""
    __tablename__ = "mentor_profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    expertise = Column(Text, nullable=True)  # JSON string
    industry = Column(String(255), nullable=True)
    years_experience = Column(Integer, default=0)
    is_available = Column(Boolean, default=True, nullable=False)

    user = relationship("User", back_populates="mentor_profile")


class InvestorProfile(BaseModel):
    """Extra fields for INVESTOR users."""
    __tablename__ = "investor_profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    firm_name = Column(String(255), nullable=True)
    investment_range_min = Column(Integer, default=0)
    investment_range_max = Column(Integer, default=0)
    preferred_industries = Column(Text, nullable=True)  # JSON string
    preferred_stages = Column(Text, nullable=True)  # JSON string

    user = relationship("User", back_populates="investor_profile")
