"""Import all models so SQLAlchemy registers them with Base.metadata."""
from app.models.base import Base, BaseModel  # noqa: F401
from app.models.user import User, FounderProfile, MentorProfile, InvestorProfile  # noqa: F401
from app.models.startup import Startup, StartupMember, StartupIdea, StartupStage  # noqa: F401
from app.models.task_metric import Task, TaskStatus, TaskPriority, Metric, Roadmap, Milestone  # noqa: F401
from app.models.analysis import (  # noqa: F401
    Competitor,
    MarketAnalysis,
    CustomerPersona,
    Opportunity,
    Risk,
    RiskLevel,
)
from app.models.business import (  # noqa: F401
    BusinessModel,
    RevenueScenario,
    FundingProfile,
    FundingPlan,
    LegalChecklist,
    Notification,
    AIAnalysis,
)
from app.models.community import (  # noqa: F401
    Connection,
    MentorRequest,
    Competition,
    CompetitionEntry,
    CompetitionScore,
    AuditLog,
    Document,
)
