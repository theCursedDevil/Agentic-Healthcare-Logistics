"""
Patient Journey Graph — Full LangGraph pipeline
Wires: Orchestrator → Triage → Travel → ScamDetector → Accommodation → Security
"""

from langgraph.graph import StateGraph, END
from app.graph.state_schema import PatientJourneyState
from app.agents.orchestrator import orchestrator_agent
from app.agents.triage_agent import triage_agent
from app.agents.travel_agent import travel_agent
from app.agents.scam_detector_agent import scam_detector_agent
from app.agents.accommodation_agent import accommodation_agent
from app.agents.security_agent import security_agent
import structlog

log = structlog.get_logger(__name__)


def _route_after_orchestrator(state: PatientJourneyState) -> str:
    if state.get("symptoms") and state["symptoms"].strip():
        return "triage"
    return "travel"


def build_patient_journey_graph():
    """
    Build and compile the LangGraph state machine.

    Graph:
        START → orchestrator
                ├─► triage (if symptoms) → travel
                └─► travel (default)
                      └─► scam_detector → accommodation → security → END
    """
    graph = StateGraph(PatientJourneyState)

    graph.add_node("orchestrator", orchestrator_agent)
    graph.add_node("triage", triage_agent)
    graph.add_node("travel", travel_agent)
    graph.add_node("scam_detector", scam_detector_agent)
    graph.add_node("accommodation", accommodation_agent)
    graph.add_node("security", security_agent)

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
    log.info("patient_journey_graph.compiled")
    return compiled


_graph = None

def get_graph():
    global _graph
    if _graph is None:
        _graph = build_patient_journey_graph()
    return _graph
