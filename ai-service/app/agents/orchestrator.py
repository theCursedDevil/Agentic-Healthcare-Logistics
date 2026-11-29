"""
Orchestrator — determines agent sequence from patient context.
Supports Groq API and local Ollama via llm_provider, with deterministic fallback.
"""
from pydantic import BaseModel, Field
from langchain_core.messages import SystemMessage, HumanMessage
from app.graph.state_schema import PatientJourneyState
from app.tools.llm_provider import invoke_structured
from loguru import logger


class AgentSequenceOutput(BaseModel):
    sequence: list[str] = Field(
        default=["triage", "travel", "scam_detector", "accommodation", "security"],
        description="Ordered list of agent node names to execute",
    )


ORCHESTRATOR_SYSTEM = """
You are the orchestrator for an agentic healthcare logistics platform.
Given patient details, determine the best sequence of AI agents to run.

Available agents:
- triage: assess symptoms and urgency
- travel: find train/bus transport
- scam_detector: verify fare fairness
- accommodation: find nearby dharamshalas/guest houses
- security: verify identity and issue Fast Pass QR

Return ONLY valid JSON matching {"sequence": [...]}.
"""

DEFAULT_SEQUENCE = ["triage", "travel", "scam_detector", "accommodation", "security"]


async def determine_agent_sequence(patient_context: dict) -> list[str]:
    """Use Groq/Ollama LLM to decide agent sequence, falling back to default."""
    prompt = f"""
Patient needs: {patient_context.get('special_needs', 'none')}
From: {patient_context.get('from_village')}
To hospital: {patient_context.get('to_hospital')}
Patients: {patient_context.get('patients_count', 1)}
Appointment: {patient_context.get('appointment_date')}

Determine the optimal agent sequence.
"""
    parsed, provider = await invoke_structured(
        AgentSequenceOutput,
        [SystemMessage(content=ORCHESTRATOR_SYSTEM), HumanMessage(content=prompt)],
    )
    if parsed and parsed.sequence:
        logger.info(f"Orchestrator ({provider}) selected sequence: {parsed.sequence}")
        return parsed.sequence

    logger.info("Using default deterministic agent sequence")
    return DEFAULT_SEQUENCE


async def orchestrator_node(state: PatientJourneyState) -> PatientJourneyState:
    """LangGraph entry node that records orchestration planning."""
    logger.info(f"[{state['job_id']}] Orchestrator started")
    state["current_agent"] = "orchestrator"
    await determine_agent_sequence(state)
    state["completed_agents"].append("orchestrator")
    return state
