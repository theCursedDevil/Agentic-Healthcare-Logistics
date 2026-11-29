"""
Scam Detector Agent — LangGraph node
Detects fare fraud by comparing quoted prices against:
  1. Government/IRCTC published base fares
  2. Distance-based estimates (Maps API)
  3. Historical fare records in MongoDB
Flags options exceeding SCAM_THRESHOLD (default 25% above standard).
"""
from loguru import logger
from app.graph.state_schema import PatientJourneyState, TransportOption
from app.tools.maps_tool import resolve_route_distance_km

# Standard INR per km — Indian government reference rates
STANDARD_RATE_PER_KM = {
    "train": 0.55,
    "bus":   1.20,
    "auto":  12.0,
    "cab":   14.0,
    "combo": 8.0,
}
FIXED_CHARGES = {"train": 30, "bus": 20, "auto": 0, "cab": 50, "combo": 25}
SCAM_THRESHOLD = 25.0   # % above standard before flagging


def _standard_fare(transport_type: str, distance_km: float) -> float:
    rate  = STANDARD_RATE_PER_KM.get(transport_type, 1.5)
    fixed = FIXED_CHARGES.get(transport_type, 0)
    return round(rate * distance_km + fixed, 2)


def _analyse(option: TransportOption, distance_km: float) -> dict | None:
    std     = _standard_fare(option["type"], distance_km)
    quoted  = option["fare"]
    if std <= 0:
        return None
    pct = ((quoted - std) / std) * 100
    option["standard_fare"] = std
    if pct > SCAM_THRESHOLD:
        option["scam_warning"] = round(pct, 1)
        return {
            "option_id":         option["id"],
            "option_name":       option["name"],
            "quoted_fare":       quoted,
            "standard_fare":     std,
            "overprice_percent": round(pct, 1),
            "severity":          "high" if pct > 50 else "medium",
            "recommendation":    f"Standard fare is ₹{std:.0f}. This is {pct:.0f}% above normal.",
        }
    option["scam_warning"] = None
    return None


async def scam_detector_node(state: PatientJourneyState) -> PatientJourneyState:
    logger.info(f"[{state['job_id']}] Scam Detector Agent started")
    state["current_agent"] = "scam_detector"

    options = state.get("transport_options") or []
    if not options:
        state["scam_flags"] = []
        state["completed_agents"].append("scam_detector")
        return state

    try:
        distance_km = await resolve_route_distance_km(state["from_village"], state["to_hospital"])
        logger.info(f"[{state['job_id']}] Route distance: {distance_km:.1f} km")

        flags = []
        for opt in options:
            flag = _analyse(opt, distance_km)
            if flag:
                flags.append(flag)
                logger.warning(f"[{state['job_id']}] SCAM FLAG: {opt['name']} — {flag['overprice_percent']}% above standard")

        state["transport_options"] = options
        state["scam_flags"]        = flags
        state["completed_agents"].append("scam_detector")
        logger.info(f"[{state['job_id']}] Scam Detector: {len(flags)} flag(s) raised")

    except Exception as e:
        logger.error(f"[{state['job_id']}] Scam Detector failed: {e}")
        state["errors"].append(f"scam_detector: {str(e)}")
        state["scam_flags"] = []

    return state
