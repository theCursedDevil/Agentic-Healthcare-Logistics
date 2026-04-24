"""
Agentic Healthcare — AI Service
FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from loguru import logger
import sys

from app.routers.agent_router  import router as agent_router
from app.routers.voice_router  import router as voice_router
from app.routers.health_router import router as health_router
from app.tools.neo4j_tool      import get_driver, close_driver
from config import get_settings

settings = get_settings()

# ── Loguru setup ───────────────────────────────────────────────────
logger.remove()
logger.add(
    sys.stdout,
    format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan> - {message}",
    level=settings.LOG_LEVEL,
    colorize=True,
)
logger.add(
    "logs/ai_service.log",
    rotation="10 MB",
    retention="7 days",
    level="INFO",
    serialize=False,
)


# ── Lifespan (startup / shutdown) ─────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("=== Agentic Healthcare AI Service starting ===")
    logger.info(f"OpenAI model : {settings.OPENAI_MODEL}")
    logger.info(f"MongoDB URI  : {settings.MONGO_URI}")
    logger.info(f"Neo4j URI    : {settings.NEO4J_URI}")

    # Pre-initialise Neo4j driver
    get_driver()

    # Pre-generate RSA keys
    from app.agents.security_agent import _get_rsa_keys
    _get_rsa_keys()

    yield

    # Shutdown
    logger.info("Shutting down AI Service...")
    await close_driver()
    logger.info("Goodbye.")


# ── App factory ────────────────────────────────────────────────────
app = FastAPI(
    title="Agentic Healthcare AI Service",
    description="""
Multi-agent reasoning service for the Agentic Healthcare Logistics Platform.

Agents:
- **Triage Agent** — symptom screening and urgency assessment
- **Travel Agent** — train/bus route finder via IRCTC + Neo4j
- **Scam Detector** — fare fraud detection vs standard rates
- **Accommodation Agent** — verified Dharamshalas near hospital
- **Security Agent** — Aadhaar identity + RSA-2048 Fast Pass signing
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ───────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5000",
        settings.API_GATEWAY_URL,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────
app.include_router(health_router)
app.include_router(agent_router)
app.include_router(voice_router)


# ── Root ───────────────────────────────────────────────────────────
@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "Agentic Healthcare AI Service",
        "version": "1.0.0",
        "docs":    "/docs",
        "agents":  ["triage", "travel", "scam_detector", "accommodation", "security"],
        "status":  "running",
    }


# ── Dev entrypoint ─────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=True,
        log_level=settings.LOG_LEVEL.lower(),
    )
