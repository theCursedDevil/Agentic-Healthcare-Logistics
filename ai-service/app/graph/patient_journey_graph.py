"""
Patient Journey Graph — Full LangGraph pipeline
Wires: Orchestrator → Triage → Travel → ScamDetector → Accommodation → Security
"""
import uuid
from typing import Optional
from langgraph.graph import StateGraph, END
from loguru import logger

from app.graph.state_schema import PatientJourneyState
from app.graph.checkpointer import MongoCheckpointer
from app.agents.orchestrator import orchestrator_node
from app.agents.triage_agent import triage_node
from app.agents.travel_agent import travel_node
from app.agents.scam_detector_agent import scam_detector_node
from app.agents.accommodation_agent import accommodation_node
from app.agents.security_agent import security_node


def _route_after_orchestrator(state: PatientJourneyState) -> str:
    needs = (state.get("special_needs") or "").strip()
    transcript = (state.get("voice_transcript") or "").strip()
    if needs or transcript:
        return "triage"
    return "travel"


def build_patient_journey_graph():
    """
    Build and compile the LangGraph state machine.

    Graph:
        START → orchestrator
                ├─► triage (if symptoms/needs) → travel
                └─► travel (default)
                      └─► scam_detector → accommodation → security → END
    """
    graph = StateGraph(PatientJourneyState)

    graph.add_node("orchestrator", orchestrator_node)
    graph.add_node("triage", triage_node)
    graph.add_node("travel", travel_node)
    graph.add_node("scam_detector", scam_detector_node)
    graph.add_node("accommodation", accommodation_node)
    graph.add_node("security", security_node)

    graph.set_entry_point("orchestrator")

    graph.add_conditional_edges(
        "orchestrator",
        _route_after_orchestrator,
        {"triage": "triage", "travel": "travel"},
    )

    graph.add_edge("triage", "travel")
    graph.add_edge("travel", "scam_detector")
    graph.add_edge("scam_detector", "accommodation")
    graph.add_edge("accommodation", "security")
    graph.add_edge("security", END)

    compiled = graph.compile()
    logger.info("patient_journey_graph.compiled")
    return compiled


_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = build_patient_journey_graph()
    return _graph


async def run_patient_journey(
    patient_id: str,
    patient_name: str,
    from_village: str,
    to_hospital: str,
    appointment_date: str,
    appointment_time: str = "",
    patients_count: int = 1,
    special_needs: str = "",
    language: str = "en-IN",
    voice_transcript: str = "",
    job_id: Optional[str] = None,
) -> dict:
    """Execute the full LangGraph patient journey pipeline and return final state."""
    jid = job_id or str(uuid.uuid4())
    initial_state: PatientJourneyState = {
        "patient_id": patient_id,
        "patient_name": patient_name,
        "from_village": from_village,
        "to_hospital": to_hospital,
        "appointment_date": appointment_date,
        "appointment_time": appointment_time,
        "patients_count": patients_count,
        "special_needs": special_needs,
        "language": language,
        "voice_transcript": voice_transcript,
        "triage_result": None,
        "transport_options": None,
        "selected_transport": None,
        "accommodation_options": None,
        "selected_accommodation": None,
        "scam_flags": None,
        "security_result": None,
        "current_agent": "orchestrator",
        "completed_agents": [],
        "errors": [],
        "job_id": jid,
        "messages": [],
        "itinerary_id": None,
        "fast_pass_token": None,
        "status": "running",
    }

    final_state = await get_graph().ainvoke(initial_state)
    final_state["status"] = "completed" if not final_state.get("errors") else "completed_with_errors"

    try:
        serializable = {k: v for k, v in final_state.items() if k != "messages"}
        await MongoCheckpointer().save(jid, serializable)
    except Exception as e:
        logger.warning(f"[{jid}] Checkpoint save skipped: {e}")

    return final_state
