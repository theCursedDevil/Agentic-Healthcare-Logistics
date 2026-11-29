"""
Agent Router — FastAPI endpoints consumed by the Node.js API Gateway.
All endpoints are called internally (not exposed directly to the browser).
"""
import uuid
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional
from loguru import logger

from app.graph.patient_journey_graph import run_patient_journey
from app.agents.triage_agent         import triage_node
from app.agents.travel_agent         import travel_node
from app.agents.accommodation_agent  import accommodation_node
from app.agents.security_agent       import get_public_key_pem
from app.tools.hospital_tool         import get_hospital_info, check_opd_availability
from app.tools.voice_tool            import transcribe_audio, parse_voice_for_hospital
from app.graph.checkpointer          import MongoCheckpointer, get_mongo_client
from config import get_settings

router   = APIRouter(prefix="/agents", tags=["Agents"])
settings = get_settings()

# In-memory fallback cache; primary job state is persisted to MongoDB so multi-worker deployments stay consistent.
_job_status: dict[str, dict] = {}


async def _set_job_status(job_id: str, payload: dict) -> None:
    _job_status[job_id] = payload
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        await db["agent_jobs"].update_one(
            {"job_id": job_id},
            {"$set": {"job_id": job_id, **payload}},
            upsert=True,
        )
    except Exception as e:
        logger.debug(f"Job status Mongo persist skipped: {e}")


async def _get_job_status_doc(job_id: str) -> Optional[dict]:
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        doc = await db["agent_jobs"].find_one({"job_id": job_id}, {"_id": 0})
        if doc:
            return doc
    except Exception:
        pass
    return _job_status.get(job_id)


# ── Request models ─────────────────────────────────────────────────
class JourneyRequest(BaseModel):
    patient_id:       str
    patient_name:     str
    from_village:     str
    to_hospital:      str
    appointment_date: str
    appointment_time: Optional[str] = ""
    patients_count:   int           = Field(default=1, ge=1, le=20)
    special_needs:    Optional[str] = ""
    language:         str           = "en-IN"
    voice_transcript: Optional[str] = ""


class TransportRequest(BaseModel):
    from_village:     str
    to_hospital:      str
    appointment_date: str
    patients_count:   int           = 1
    special_needs:    Optional[str] = ""


class AccommodationRequest(BaseModel):
    hospital:         str
    appointment_date: Optional[str] = ""
    patients_count:   int           = 1


class TriageRequest(BaseModel):
    patient_id:    str
    patient_name:  str
    symptoms:      Optional[str] = ""
    special_needs: Optional[str] = ""
    language:      str           = "en-IN"


class HospitalRequest(BaseModel):
    hospital_name: str
    department:    Optional[str] = ""
    date:          Optional[str] = ""


# ── Full journey endpoint ──────────────────────────────────────────
@router.post("/journey")
async def run_full_journey(req: JourneyRequest, background_tasks: BackgroundTasks):
    """
    Runs the complete LangGraph pipeline:
    triage → travel → scam_detector → accommodation → security → FastPass
    Can be run async (returns job_id immediately) or sync (waits for result).
    """
    job_id = str(uuid.uuid4())
    await _set_job_status(job_id, {"status": "queued", "progress": 0})

    async def _run():
        await _set_job_status(job_id, {"status": "running", "progress": 10})
        try:
            result = await run_patient_journey(
                patient_id=req.patient_id,
                patient_name=req.patient_name,
                from_village=req.from_village,
                to_hospital=req.to_hospital,
                appointment_date=req.appointment_date,
                appointment_time=req.appointment_time or "",
                patients_count=req.patients_count,
                special_needs=req.special_needs or "",
                language=req.language,
                voice_transcript=req.voice_transcript or "",
                job_id=job_id,
            )
            await _set_job_status(job_id, {
                "status":           "completed",
                "progress":         100,
                "fast_pass_token":  result.get("fast_pass_token"),
                "triage":           result.get("triage_result"),
                "transport_count":  len(result.get("transport_options") or []),
                "accommodation_count": len(result.get("accommodation_options") or []),
                "errors":           result.get("errors", []),
            })
        except Exception as e:
            logger.error(f"Journey job {job_id} failed: {e}")
            await _set_job_status(job_id, {"status": "failed", "error": str(e), "progress": 0})

    background_tasks.add_task(_run)
    return {"job_id": job_id, "status": "queued", "message": "Journey pipeline started"}


@router.get("/journey/{job_id}/status")
async def get_job_status(job_id: str):
    """Poll the status of a background journey job."""
    status_doc = await _get_job_status_doc(job_id)
    if status_doc:
        return {"job_id": job_id, **status_doc}

    cp = MongoCheckpointer()
    state = await cp.load(job_id)
    if state:
        return {"job_id": job_id, "status": state.get("status"), "from_checkpoint": True}
    raise HTTPException(status_code=404, detail="Job not found")


# ── Individual agent endpoints (called by Node API Gateway) ────────
@router.post("/travel")
async def find_transport(req: TransportRequest):
    """Travel Agent — returns transport options with scam analysis."""
    try:
        # Build minimal state
        dummy_state = {
            "patient_id":    "anon",
            "patient_name":  "Patient",
            "from_village":  req.from_village,
            "to_hospital":   req.to_hospital,
            "appointment_date": req.appointment_date,
            "appointment_time": "",
            "patients_count":   req.patients_count,
            "special_needs":    req.special_needs or "",
            "language":         "en-IN",
            "voice_transcript": "",
            "triage_result": None,
            "transport_options": None,
            "selected_transport": None,
            "accommodation_options": None,
            "selected_accommodation": None,
            "scam_flags": None,
            "security_result": None,
            "current_agent":    "travel",
            "completed_agents": [],
            "errors":           [],
            "job_id":           str(uuid.uuid4()),
            "messages":         [],
            "itinerary_id":     None,
            "fast_pass_token":  None,
            "status":           "running",
        }
        from app.agents.scam_detector_agent import scam_detector_node
        state_after_travel  = await travel_node(dummy_state)
        state_after_scam    = await scam_detector_node(state_after_travel)
        options = [
            {
                **opt,
                "standardFare": opt.get("standard_fare"),
                "scamWarning": opt.get("scam_warning"),
            }
            for opt in state_after_scam.get("transport_options", [])
        ]
        return {
            "options":    options,
            "scam_flags": state_after_scam.get("scam_flags", []),
        }
    except Exception as e:
        logger.error(f"Transport agent error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/accommodation")
async def find_accommodation(req: AccommodationRequest):
    """Accommodation Agent — returns verified nearby stays."""
    try:
        dummy_state = {
            "patient_id": "anon", "patient_name": "Patient",
            "from_village": "", "to_hospital": req.hospital,
            "appointment_date": req.appointment_date or "",
            "appointment_time": "", "patients_count": req.patients_count,
            "special_needs": "", "language": "en-IN", "voice_transcript": "",
            "triage_result": None, "transport_options": None,
            "selected_transport": None, "accommodation_options": None,
            "selected_accommodation": None, "scam_flags": None,
            "security_result": None, "current_agent": "accommodation",
            "completed_agents": [], "errors": [],
            "job_id": str(uuid.uuid4()), "messages": [],
            "itinerary_id": None, "fast_pass_token": None, "status": "running",
        }
        state_after = await accommodation_node(dummy_state)
        options = [
            {
                **opt,
                "price": opt.get("price", opt.get("price_per_night", 0)),
            }
            for opt in state_after.get("accommodation_options", [])
        ]
        return {"options": options}
    except Exception as e:
        logger.error(f"Accommodation agent error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/triage")
async def run_triage(req: TriageRequest):
    """Triage Agent — symptom screening and department recommendation."""
    try:
        dummy_state = {
            "patient_id":    req.patient_id,
            "patient_name":  req.patient_name,
            "from_village":  "",
            "to_hospital":   "",
            "appointment_date": "",
            "appointment_time": "",
            "patients_count":   1,
            "special_needs":    req.special_needs or "",
            "language":         req.language,
            "voice_transcript": req.symptoms or "",
            "triage_result": None, "transport_options": None,
            "selected_transport": None, "accommodation_options": None,
            "selected_accommodation": None, "scam_flags": None,
            "security_result": None, "current_agent": "triage",
            "completed_agents": [], "errors": [],
            "job_id": str(uuid.uuid4()), "messages": [],
            "itinerary_id": None, "fast_pass_token": None, "status": "running",
        }
        state_after = await triage_node(dummy_state)
        return {"triage": state_after.get("triage_result")}
    except Exception as e:
        logger.error(f"Triage agent error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Hospital lookup ────────────────────────────────────────────────
@router.post("/hospital-info")
async def hospital_info(req: HospitalRequest):
    """Return hospital metadata, OPD timings, departments."""
    info = await get_hospital_info(req.hospital_name)
    availability = None
    if req.department and req.date:
        availability = await check_opd_availability(req.hospital_name, req.department, req.date)
    return {"hospital": info, "availability": availability}


# ── Agent status ───────────────────────────────────────────────────
@router.get("/status")
async def agent_status():
    """Return real-time status of all agents (for dashboard)."""
    active_count = len([jid for jid, s in _job_status.items() if s.get("status") == "running"])
    total_count = len(_job_status)
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        active_count = await db["agent_jobs"].count_documents({"status": "running"})
        total_count = await db["agent_jobs"].count_documents({})
    except Exception:
        pass
    state_label = "running" if active_count > 0 else "idle"
    return {
        "agents": {
            "triage":        state_label,
            "travel":        state_label,
            "accommodation": state_label,
            "scam_detector": state_label,
            "security":      state_label,
            "orchestrator":  state_label,
        },
        "active_jobs":    active_count,
        "total_jobs":     total_count,
        "ai_service_health": "ok",
    }


# ── Security / Public key ──────────────────────────────────────────
@router.get("/security/public-key")
async def get_public_key():
    """Return RSA public key PEM for hospital scanner verification."""
    return {"public_key_pem": get_public_key_pem()}
