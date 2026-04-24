"""
Orchestrator — determines agent sequence from patient context.
Called before the graph runs to customise the pipeline order if needed.
"""
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from config import get_settings
from loguru import logger

settings = get_settings()


def get_llm():
    if not settings.OPENAI_API_KEY:
        return None
    return ChatOpenAI(
        model=settings.OPENAI_MODEL,
        temperature=settings.OPENAI_TEMPERATURE,
        api_key=settings.OPENAI_API_KEY,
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

Return ONLY a JSON array of agent names in order, e.g.:
["triage", "travel", "scam_detector", "accommodation", "security"]
"""


async def determine_agent_sequence(patient_context: dict) -> list[str]:
    """
    Use LLM to decide agent sequence. Falls back to default if LLM unavailable.
    """
    default_sequence = ["triage", "travel", "scam_detector", "accommodation", "security"]

    llm = get_llm()
    if not llm:
        logger.warning("OpenAI key not set — using default agent sequence")
        return default_sequence

    try:
        prompt = f"""
Patient needs: {patient_context.get('special_needs', 'none')}
From: {patient_context.get('from_village')}
To hospital: {patient_context.get('to_hospital')}
Patients: {patient_context.get('patients_count', 1)}
Appointment: {patient_context.get('appointment_date')}

Determine the optimal agent sequence.
"""
        response = await llm.ainvoke([
            SystemMessage(content=ORCHESTRATOR_SYSTEM),
            HumanMessage(content=prompt),
        ])
        import json
        sequence = json.loads(response.content.strip())
        logger.info(f"Orchestrator selected sequence: {sequence}")
        return sequence
    except Exception as e:
        logger.warning(f"Orchestrator LLM failed ({e}), using default sequence")
        return default_sequence
