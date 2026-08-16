"""BizzNova FastAPI Application Entry Point.

This module initializes the FastAPI application, configures middleware,
registers routers, and sets up error handlers.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from app.core.config import settings
from app.core.database import engine
from app.models.base import Base
from app.api.routes import auth, users, startups, ai, dashboard, tasks, metrics, health, market, competitors, business, roadmap, opportunities, failure, growth, funding, legal, team, community


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: create tables on startup (prototype only)."""
    # In production use Alembic migrations instead of create_all.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="BizzNova API",
    description="AI-Powered Startup Intelligence, Validation & Growth Platform",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS middleware - restrict origins via env in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return uniform 422 response for validation errors."""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors(), "body": str(exc.body)},
    )


@app.get("/", tags=["root"])
async def root():
    """Root health endpoint."""
    return {
        "name": "BizzNova API",
        "version": "0.1.0",
        "status": "operational",
        "docs": "/api/docs",
    }


@app.get("/health", tags=["health"])
async def health_check():
    """Health check endpoint for monitoring."""
    return {"status": "healthy", "service": "bizznova-api"}


# Register routers
app.include_router(auth.router, prefix="/api/auth", tags=["authentication"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(startups.router, prefix="/api/startups", tags=["startups"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(metrics.router, prefix="/api/metrics", tags=["metrics"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(health.router, prefix="/api/startups", tags=["startup-health"])
app.include_router(market.router, prefix="/api/market", tags=["market"])
app.include_router(competitors.router, prefix="/api/competitors", tags=["competitors"])
app.include_router(business.router, prefix="/api/startups", tags=["business"])
app.include_router(roadmap.router, prefix="/api/startups", tags=["roadmap"])
app.include_router(opportunities.router, prefix="/api/radar", tags=["radar"])
app.include_router(failure.router, prefix="/api/failure", tags=["failure"])
app.include_router(growth.router, prefix="/api/growth", tags=["growth"])
app.include_router(funding.router, prefix="/api/funding", tags=["funding"])
app.include_router(legal.router, prefix="/api/legal", tags=["legal"])
app.include_router(team.router, prefix="/api/team", tags=["team"])
app.include_router(community.router, prefix="/api", tags=["community"])
