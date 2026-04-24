"""
Health check router — used by Docker, load balancers, and monitoring.
"""
import time
from fastapi import APIRouter
from motor.motor_asyncio import AsyncIOMotorClient
from app.tools.neo4j_tool import get_driver
from config import get_settings
from loguru import logger

router   = APIRouter(tags=["Health"])
settings = get_settings()
START_TIME = time.time()


@router.get("/health")
async def health_check():
    """Basic liveness probe."""
    return {
        "status":    "ok",
        "service":   "agentic-healthcare-ai-service",
        "uptime_s":  round(time.time() - START_TIME, 1),
    }


@router.get("/health/detailed")
async def detailed_health():
    """Detailed readiness probe — checks all downstream dependencies."""
    results = {
        "service": "ok",
        "mongodb": "unknown",
        "neo4j":   "unknown",
        "openai":  "configured" if settings.OPENAI_API_KEY else "not_configured",
    }

    # Check MongoDB
    try:
        client = AsyncIOMotorClient(settings.MONGO_URI, serverSelectionTimeoutMS=2000)
        await client.admin.command("ping")
        await client.close()
        results["mongodb"] = "ok"
    except Exception as e:
        results["mongodb"] = f"error: {str(e)[:60]}"

    # Check Neo4j
    try:
        driver = get_driver()
        if driver:
            async with driver.session() as s:
                await s.run("RETURN 1")
            results["neo4j"] = "ok"
        else:
            results["neo4j"] = "unavailable"
    except Exception as e:
        results["neo4j"] = f"error: {str(e)[:60]}"

    overall = "ok" if all(v in ("ok", "not_configured", "configured") for v in results.values()) else "degraded"
    return {"status": overall, "checks": results, "uptime_s": round(time.time() - START_TIME, 1)}
