"""
Triage Agent — screens patient symptoms and assigns urgency/department.
Uses Groq / Ollama via llm_provider with structured Pydantic validation,
falling back to rule-based triage when no LLM provider is reachable.
"""
from typing import Literal
from pydantic import BaseModel, Field
from langchain_core.messages import SystemMessage, HumanMessage
from app.graph.state_schema import PatientJourneyState, TriageResult
from app.tools.llm_provider import invoke_structured
from loguru import logger


class TriageOutput(BaseModel):
    severity: Literal["mild", "moderate", "severe", "critical"] = "moderate"
    recommended_department: str = Field(default="General Medicine")
    urgency: str = Field(default="Within 48 hours")
    notes: str = Field(default="")


TRIAGE_SYSTEM = """
You are a medical triage AI for a rural healthcare logistics platform in India.
Given a patient's situation, return ONLY a JSON object with these fields:
{
  "severity": "mild | moderate | severe | critical",
  "recommended_department": "<department name>",
  "urgency": "<timeframe string>",
  "notes": "<brief clinical note>"
}
Do not include any other text.
"""

URGENCY_MAP = {
    "mild":     "Within 1 week",
    "moderate": "Within 48 hours",
    "severe":   "Within 24 hours",
    "critical": "Immediately — go to emergency",
}


async def triage_node(state: PatientJourneyState) -> PatientJourneyState:
    logger.info(f"[{state['job_id']}] Triage Agent started")
    state["current_agent"] = "triage"

    try:
        result = await _run_triage(state)
        state["triage_result"] = result
        state["completed_agents"].append("triage")
        logger.info(f"[{state['job_id']}] Triage complete: {result['severity']} → {result['recommended_department']}")
    except Exception as e:
        logger.error(f"[{state['job_id']}] Triage failed: {e}")
        state["errors"].append(f"triage: {str(e)}")
        state["triage_result"] = TriageResult(
            severity="moderate",
            recommended_department="General Medicine",
            urgency="Within 48 hours",
            notes="Triage AI unavailable. Please consult the doctor on arrival.",
        )

    return state


async def _run_triage(state: PatientJourneyState) -> TriageResult:
    special_needs = state.get("special_needs", "") or ""
    transcript = state.get("voice_transcript", "") or ""

    prompt = f"""
Patient: {state['patient_name']}
Travelling from: {state['from_village']} to {state['to_hospital']}
Reported symptoms / needs: {special_needs or transcript or 'Not specified'}
Number of patients: {state['patients_count']}
"""
    parsed, provider = await invoke_structured(
        TriageOutput,
        [SystemMessage(content=TRIAGE_SYSTEM), HumanMessage(content=prompt)],
    )
    if parsed:
        logger.info(f"Triage evaluated via {provider}: {parsed.severity}")
        return TriageResult(
            severity=parsed.severity,
            recommended_department=parsed.recommended_department,
            urgency=parsed.urgency,
            notes=parsed.notes,
        )

    # Rule-based fallback
    text = (special_needs + " " + transcript).lower()
    if any(w in text for w in ["chest pain", "breathless", "unconscious", "stroke", "heart"]):
        sev = "critical"
    elif any(w in text for w in ["fracture", "bleeding", "severe", "high fever", "cancer"]):
        sev = "severe"
    elif any(w in text for w in ["diabetes", "bp", "knee", "back pain", "cough"]):
        sev = "moderate"
    else:
        sev = "mild"

    dept_map = {
        "critical": "Emergency / Cardiology",
        "severe":   "Surgery / Orthopedics",
        "moderate": "General Medicine",
        "mild":     "OPD / General",
    }

    return TriageResult(
        severity=sev,
        recommended_department=dept_map[sev],
        urgency=URGENCY_MAP[sev],
        notes=f"Rule-based triage. Severity: {sev}. Please confirm with doctor.",
    )
