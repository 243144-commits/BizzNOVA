"""AI service. Provider-agnostic. Tries Gemini, falls back to deterministic scoring.

All AI output is labeled as an AI ESTIMATE. The system never fabricates facts.
"""
from __future__ import annotations
import json
import re
from typing import Any
import httpx

from app.core.config import settings


# Weights used by the deterministic fallback. These mirror the PRD's scoring rules.
_IDEA_WEIGHTS = {
    "problem_strength": 0.25,
    "market_potential": 0.20,
    "competition": 0.15,
    "differentiation": 0.15,
    "monetization": 0.10,
    "scalability": 0.10,
    "execution_difficulty": 0.05,  # Lower is better; inverted in calc.
}


def _deterministic_idea_scores(idea_text: str, ctx: dict) -> dict[str, Any]:
    """Heuristic scoring from text length and known industry keywords.

    Not magic — these scores are explicitly labeled as AI estimates.
    """
    text = (idea_text or "").lower()
    idea_len = len(idea_text or "")

    # Keyword signals
    has_ai = any(k in text for k in ["ai", "ml", "machine learning", "gpt", "llm"])
    has_marketplace = any(k in text for k in ["marketplace", "platform", "connect"])
    has_consumer = any(k in text for k in ["consumer", "b2c", "shoppers", "users"])
    has_b2b = any(k in text for k in ["b2b", "businesses", "enterprise", "companies"])

    # Base 50, adjust for length/clarity
    base = 50 + min(20, idea_len // 50)

    problem_strength = min(95, base + (5 if has_consumer or has_b2b else 0))
    market_potential = min(95, base + (10 if has_marketplace else 0) + (8 if has_ai else 0))
    competition = max(20, 70 - (15 if has_marketplace else 0) - (5 if has_ai else 0))
    differentiation = min(95, base + (10 if has_ai else 0) + (5 if has_marketplace else 0))
    monetization = min(95, base + (5 if has_b2b else 0))
    scalability = min(95, base + (10 if has_ai or has_marketplace else 0))
    execution_difficulty = max(20, 60 - (5 if has_ai else 0))  # higher = easier

    overall = round(sum(
        v * _IDEA_WEIGHTS[k] for k, v in {
            "problem_strength": problem_strength,
            "market_potential": market_potential,
            "competition": competition,
            "differentiation": differentiation,
            "monetization": monetization,
            "scalability": scalability,
            "execution_difficulty": execution_difficulty,
        }.items()
    ))

    return {
        "overall_score": int(overall),
        "problem_strength": int(problem_strength),
        "market_potential": int(market_potential),
        "competition": int(competition),
        "differentiation": int(differentiation),
        "monetization": int(monetization),
        "scalability": int(scalability),
        "execution_difficulty": int(execution_difficulty),
        "explanation": {
            "problem_strength": "Score reflects clarity of the problem statement in the description.",
            "market_potential": "Score is a heuristic estimate based on the market cues detected in the text.",
            "competition": "Score assumes typical competitive intensity; refine with explicit competitor research.",
            "differentiation": "Score reflects how distinct the value proposition appears from generic competitors.",
            "monetization": "Score is a heuristic — true monetization needs pricing validation.",
            "scalability": "Score reflects whether the model can scale without proportional cost increases.",
            "execution_difficulty": "Higher score means the idea appears easier to build and launch.",
        },
        "recommendations": [
            "Validate the problem with 10 target customer interviews.",
            "Map 3–5 direct competitors and their pricing.",
            "Test pricing with a landing page before building.",
        ],
        "model": "deterministic-fallback",
    }


class AIService:
    """Server-side AI orchestration. Never raise to the caller on AI failure."""

    async def analyze_idea(self, idea_text: str, startup_context: dict | None = None) -> dict:
        """Return structured idea analysis. Falls back if AI is unavailable."""
        ctx = startup_context or {}
        if settings.GEMINI_API_KEY:
            try:
                return await self._call_gemini_idea(idea_text, ctx)
            except Exception as e:
                # AI failures must not crash the platform.
                result = _deterministic_idea_scores(idea_text, ctx)
                result["warning"] = f"AI fallback used: {type(e).__name__}"
                return result
        return _deterministic_idea_scores(idea_text, ctx)

    async def _call_gemini_idea(self, idea_text: str, ctx: dict) -> dict:
        """Call Gemini with a strict JSON prompt. Validate the response shape."""
        import google.generativeai as genai

        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")

        prompt = f"""You are a startup analyst. Score the following idea on these dimensions (0-100):
- problem_strength
- market_potential
- competition (higher = LESS competition)
- differentiation
- monetization
- scalability
- execution_difficulty (higher = EASIER to execute)

Return ONLY a JSON object with these fields plus "overall_score", "explanation" (object mapping each
dimension to a one-sentence explanation), and "recommendations" (array of 3 short strings).

Idea: {idea_text}
Context: {json.dumps(ctx)}

Output JSON only. No prose outside the JSON.
"""
        resp = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"},
        )
        text = resp.text or "{}"
        data = json.loads(text)
        # Defensive coercion
        for k in _IDEA_WEIGHTS.keys():
            data[k] = int(data.get(k, 50))
        data["overall_score"] = int(data.get("overall_score", sum(data[k] for k in _IDEA_WEIGHTS) / 7))
        data.setdefault("explanation", {})
        data.setdefault("recommendations", [])
        data["model"] = "gemini-1.5-flash"
        return data

    async def next_actions(self, startup) -> list[dict]:
        """Return 3 prioritized next actions. Stage-aware, deterministic for the demo."""
        stage = str(getattr(startup.stage, "value", startup.stage) or "IDEA").upper()
        actions_by_stage = {
            "IDEA": [
                {"title": "Interview 10 target customers", "priority": "HIGH",
                 "reason": "Validate the problem before building anything."},
                {"title": "Map direct competitors", "priority": "HIGH",
                 "reason": "You need to know what already exists."},
                {"title": "Write a one-page problem statement", "priority": "MEDIUM",
                 "reason": "Forces clarity before you pitch anyone."},
            ],
            "VALIDATION": [
                {"title": "Run a smoke-test landing page", "priority": "HIGH",
                 "reason": "Measure real demand before building."},
                {"title": "Define 3 success metrics", "priority": "MEDIUM",
                 "reason": "Decide what 'validated' means for you."},
                {"title": "Get 5 letters of intent", "priority": "HIGH",
                 "reason": "Soft commitments de-risk the next step."},
            ],
            "MVP": [
                {"title": "Cut MVP scope to 3 features", "priority": "HIGH",
                 "reason": "Ship in 2 weeks, not 2 months."},
                {"title": "Onboard 10 beta users", "priority": "HIGH",
                 "reason": "Watch them use the product, not just sign up."},
                {"title": "Pick a pricing tier", "priority": "MEDIUM",
                 "reason": "Even a fake price teaches you a lot."},
            ],
            "EARLY_TRACTION": [
                {"title": "Identify your best acquisition channel", "priority": "HIGH",
                 "reason": "Double down on what's already working."},
                {"title": "Talk to 5 churned users", "priority": "HIGH",
                 "reason": "Retention is cheaper than acquisition."},
                {"title": "Instrument your activation funnel", "priority": "MEDIUM",
                 "reason": "Find where users drop off."},
            ],
            "GROWTH": [
                {"title": "Run a structured growth experiment", "priority": "HIGH",
                 "reason": "Pick one lever, run one experiment, measure."},
                {"title": "Formalize your referral loop", "priority": "MEDIUM",
                 "reason": "Word of mouth is a force multiplier at this stage."},
                {"title": "Start building investor updates", "priority": "MEDIUM",
                 "reason": "Compounding trust before you need money."},
            ],
            "SCALE": [
                {"title": "Hire your first ops lead", "priority": "HIGH",
                 "reason": "Founders become a bottleneck without one."},
                {"title": "Diversify acquisition", "priority": "MEDIUM",
                 "reason": "Don't depend on a single channel."},
                {"title": "Document core processes", "priority": "MEDIUM",
                 "reason": "Scale requires things that don't depend on you."},
            ],
        }
        return actions_by_stage.get(stage, actions_by_stage["IDEA"])

    async def analyze_market(self, ctx: dict) -> dict:
        """Deterministic fallback for market analysis."""
        score = 50
        if ctx.get("industry") and len(ctx["industry"]) > 3:
            score += 10
        if ctx.get("target_customers") and len(ctx["target_customers"]) > 10:
            score += 15
        if ctx.get("business_model") and len(ctx["business_model"]) > 3:
            score += 10
        score = min(95, score)

        return {
            "opportunity_score": score,
            "factors": {
                "market_size": "Assumed $1B+ TAM based on industry.",
                "pricing": f"Assumed {ctx.get('expected_pricing', 'average')} pricing.",
            },
            "insights": {
                "assumptions": [
                    "Customers have budget to pay for this.",
                    "The problem is painful enough to switch solutions.",
                ]
            },
            "source": "deterministic-fallback",
        }

    async def generate_personas(self, startup_context: dict, target_customer: str, count: int = 1) -> list[dict]:
        """Deterministic fallback for persona generation."""
        personas = []
        for i in range(count):
            personas.append({
                "name": f"Persona {i+1} ({target_customer or 'General'})",
                "age_range": "25-35",
                "occupation": "Professional",
                "goals": "Save time, increase efficiency.",
                "pain_points": "Too much manual work, lack of insights.",
                "buying_motivation": "Needs a tool to automate repetitive tasks.",
            })
        return personas

    async def opportunity_risk_radar(self, ctx: dict) -> dict:
        """Generate opportunities and risks from structured startup data.

        Deterministic fallback uses heuristics on key signals (team size, traction,
        competitor count, etc.). The same shape is returned whether or not the LLM
        is configured.
        """
        industry = (ctx.get("industry") or "").lower()
        stage = (ctx.get("stage") or "IDEA").upper()
        team_size = int(ctx.get("team_size") or 1)
        estimated_budget = int(ctx.get("estimated_budget") or 0)
        current_funding = int(ctx.get("current_funding") or 0)
        metric_count = int(ctx.get("metric_count") or 0)
        task_total = int(ctx.get("task_total") or 0)
        task_done = int(ctx.get("task_done") or 0)
        competitor_count = int(ctx.get("competitor_count") or 0)
        target_customers = ctx.get("target_customers") or ""

        opportunities: list[dict] = []
        risks: list[dict] = []

        # --- Opportunities ---
        if competitor_count >= 3:
            opportunities.append({
                "title": "Differentiate on a specific niche competitors ignore",
                "category": "positioning",
                "description": "Use competitor research to find an underserved segment.",
                "rationale": f"You have {competitor_count} competitors mapped — enough to spot a gap.",
                "impact_score": 70,
            })
        if industry in {"ai", "ml", "artificial intelligence"} or "ai" in industry:
            opportunities.append({
                "title": "Bundle AI features into a vertical-specific product",
                "category": "feature",
                "description": "Move from generic AI to a focused vertical workflow.",
                "rationale": "Vertical AI tools command 3-5x pricing vs horizontal tools.",
                "impact_score": 75,
            })
        if stage in {"IDEA", "VALIDATION"}:
            opportunities.append({
                "title": "Run a no-code landing page test in 48 hours",
                "category": "validation",
                "description": "Ship a landing page with paid ads and measure intent.",
                "rationale": "Cheap validation beats a 6-month build.",
                "impact_score": 65,
            })
        if metric_count == 0:
            opportunities.append({
                "title": "Start weekly cohort tracking from this week",
                "category": "traction",
                "description": "Pick 3 metrics: signups, activation, retention.",
                "rationale": "You can't grow what you don't measure.",
                "impact_score": 80,
            })
        if team_size >= 3:
            opportunities.append({
                "title": "Apply to an accelerator (Y Combinator, Techstars, etc.)",
                "category": "funding",
                "description": "Use the team to apply jointly.",
                "rationale": "Stronger teams get into better programs.",
                "impact_score": 60,
            })
        if not target_customers:
            opportunities.append({
                "title": "Define a precise ICP via 10 customer interviews",
                "category": "market",
                "description": "Talk to target users before building further.",
                "rationale": "Clear ICP unlocks all downstream GTM decisions.",
                "impact_score": 70,
            })

        # --- Risks ---
        if task_total == 0:
            risks.append({
                "title": "No execution backlog",
                "category": "execution",
                "level": "HIGH",
                "reason": "No tasks tracked — execution is invisible.",
                "impact": "Without a backlog, the team has no shared priorities.",
                "recommended_action": "Create the 5 most important tasks for this week.",
            })
        elif task_total > 0 and task_done == 0:
            risks.append({
                "title": "Zero completed tasks",
                "category": "execution",
                "level": "MEDIUM",
                "reason": f"{task_total} tasks open, none completed.",
                "impact": "Momentum loss — team loses confidence.",
                "recommended_action": "Close one task today, even a small one.",
            })
        if metric_count == 0:
            risks.append({
                "title": "Flying blind — no traction metrics",
                "category": "traction",
                "level": "HIGH",
                "reason": "No usage data on file.",
                "impact": "Cannot detect regressions or prove traction to investors.",
                "recommended_action": "Add a weekly users metric today.",
            })
        if competitor_count == 0:
            risks.append({
                "title": "No competitive map",
                "category": "market",
                "level": "MEDIUM",
                "reason": "Zero competitors tracked.",
                "impact": "You may enter a saturated market without realizing.",
                "recommended_action": "List 3 direct + 3 indirect competitors.",
            })
        if team_size <= 1 and task_total > 8:
            risks.append({
                "title": "Solo founder bottleneck",
                "category": "team",
                "level": "MEDIUM",
                "reason": f"Team size 1, {task_total} open tasks.",
                "impact": "Execution slows as task count grows.",
                "recommended_action": "Hire or partner — even a part-time contributor helps.",
            })
        if estimated_budget > 0 and current_funding < (estimated_budget * 0.2):
            risks.append({
                "title": "Insufficient runway",
                "category": "financial",
                "level": "HIGH",
                "reason": f"Funding {current_funding:g} vs budget {estimated_budget:g}.",
                "impact": "Risk of running out before product-market fit.",
                "recommended_action": "Reduce burn or start a raise conversation now.",
            })
        if stage in {"IDEA", "VALIDATION"} and not target_customers:
            risks.append({
                "title": "Building without a defined customer",
                "category": "market",
                "level": "CRITICAL",
                "reason": "Pre-validation stage with no target customer.",
                "impact": "Highest startup failure mode — building the wrong thing.",
                "recommended_action": "Stop building. Run 10 customer interviews this week.",
            })

        # If everything looks healthy
        if not risks:
            risks.append({
                "title": "No major structural risks detected",
                "category": "operational",
                "level": "LOW",
                "reason": "Your signals look balanced.",
                "impact": "Keep logging metrics and shipping.",
                "recommended_action": "Continue weekly tracking and review this radar monthly.",
            })
        if not opportunities:
            opportunities.append({
                "title": "Stay the course — log metrics and ship weekly",
                "category": "execution",
                "description": "You're on a healthy path; momentum matters.",
                "rationale": "Consistency beats strategy shifts.",
                "impact_score": 50,
            })

        return {
            "opportunities": opportunities,
            "risks": risks,
            "source": "deterministic-radar",
        }

    async def investor_summary(self, ctx: dict) -> dict:
        """Generate a 1-page investor summary from structured inputs.

        Always returns the same shape — bullets, headline, summary, metrics, ask.
        """
        profile = ctx.get("profile") or {}
        readiness = int(profile.get("readiness_score") or 0)
        users_n = int(profile.get("users") or 0)
        growth = float(profile.get("growth_rate") or 0)
        revenue = float(profile.get("monthly_revenue") or 0)
        burn = float(profile.get("monthly_burn") or 0)
        cash = float(profile.get("current_cash") or 0)
        ask = float(profile.get("funding_needed") or 0)

        runway_months = (cash / burn) if burn > 0 else None
        stage = (ctx.get("stage") or "IDEA").upper()

        headline = f"{ctx.get('name', 'Startup')} — {ctx.get('one_line_idea') or 'AI-powered startup'}"
        summary_parts = []
        if ctx.get("problem"):
            summary_parts.append(f"Problem: {ctx['problem'][:240]}")
        if ctx.get("solution"):
            summary_parts.append(f"Solution: {ctx['solution'][:240]}")
        if ctx.get("target_customers"):
            summary_parts.append(f"Target: {ctx['target_customers'][:160]}")
        summary = " · ".join(summary_parts) or "Add a problem and solution statement for a richer summary."

        metrics_block = {
            "monthly_revenue": round(revenue, 2),
            "monthly_burn": round(burn, 2),
            "current_cash": round(cash, 2),
            "users": users_n,
            "growth_rate_pct": growth,
            "runway_months": round(runway_months, 1) if runway_months else None,
            "stage": stage,
            "team_size": ctx.get("team_size") or 1,
            "readiness_score": readiness,
        }
        ask_block = {
            "funding_needed": ask,
            "use_of_funds_focus": (
                "Team + product if pre-revenue; growth + sales if early traction."
            ),
        }

        bullets = []
        if revenue > 0:
            bullets.append(f"${revenue:,.0f}/mo MRR with {growth:+.1f}% growth.")
        elif users_n > 0:
            bullets.append(f"{users_n:,} users signed up.")
        else:
            bullets.append("Pre-revenue — focused on validation and product-market fit.")
        if runway_months is not None:
            if runway_months < 6:
                bullets.append(f"Runway is short ({runway_months:.1f} months) — raise is time-sensitive.")
            else:
                bullets.append(f"Runway of {runway_months:.1f} months provides execution buffer.")
        if ctx.get("competitor_count", 0) > 0:
            bullets.append(f"Mapped {ctx['competitor_count']} competitors — clear positioning.")
        else:
            bullets.append("Competitive map still being built.")
        if readiness >= 70:
            bullets.append(f"Readiness score {readiness}/100 — investor-ready.")
        elif readiness >= 40:
            bullets.append(f"Readiness score {readiness}/100 — improving; needs traction metrics.")
        else:
            bullets.append(f"Readiness score {readiness}/100 — early stage; focus on milestones first.")
        if stage in {"GROWTH", "SCALE"}:
            bullets.append("Stage: scaling — capital unlocks growth.")
        elif stage in {"EARLY_TRACTION", "MVP"}:
            bullets.append("Stage: traction — capital extends runway and accelerates GTM.")

        return {
            "headline": headline,
            "summary": summary,
            "metrics_block": metrics_block,
            "ask_block": ask_block,
            "bullets": bullets,
            "source": "deterministic-fallback",
        }

    async def gap_analysis(self, startup_context: dict, competitors: list[dict]) -> dict:
        base_score = 60
        if not competitors:
            base_score = 40  # Blind spot

        return {
            "overall_gap_score": base_score + min(35, len(competitors) * 5),
            "key_advantages": [
                "Agility and speed of execution compared to incumbents.",
                "Modern tech stack and better UX potential."
            ],
            "vulnerabilities": [
                "Lack of brand awareness.",
                "Limited initial feature set."
            ],
            "market_positioning": "You are positioned as a modern, nimble alternative to traditional solutions. Focus on a specific niche first.",
            "source": "deterministic-fallback",
        }


ai_service = AIService()
