"""
Travel Agent — finds cheapest/fastest transport options.
Queries Indian Railways mock API + Neo4j Village-Station graph.
"""
import httpx
from app.graph.state_schema import PatientJourneyState, TransportOption
from app.tools.maps_tool import get_distance_km
from app.tools.train_api_tool import search_trains
from config import get_settings
from loguru import logger

settings = get_settings()

# Standard fare rates per km (INR) — used by scam detector baseline
FARE_PER_KM = {"train": 0.55, "bus": 0.75, "auto": 2.5, "cab": 12.0}


async def travel_node(state: PatientJourneyState) -> PatientJourneyState:
    logger.info(f"[{state['job_id']}] Travel Agent started: {state['from_village']} → {state['to_hospital']}")
    state["current_agent"] = "travel"

    try:
        options = await _find_transport(state)
        state["transport_options"] = options
        state["completed_agents"].append("travel")
        logger.info(f"[{state['job_id']}] Travel Agent found {len(options)} options")
    except Exception as e:
        logger.error(f"[{state['job_id']}] Travel Agent failed: {e}")
        state["errors"].append(f"travel: {str(e)}")
        state["transport_options"] = _fallback_options(state)

    return state


async def _find_transport(state: PatientJourneyState) -> list[TransportOption]:
    from_v  = state["from_village"]
    to_h    = state["to_hospital"]
    date    = state["appointment_date"]

    # Estimate distance
    dist_km = await get_distance_km(from_v, to_h)

    # Fetch trains
    trains = await search_trains(from_v, to_h, date)

    options: list[TransportOption] = []

    for i, t in enumerate(trains[:2]):
        std_fare = round(dist_km * FARE_PER_KM["train"])
        actual   = t.get("fare", std_fare)
        options.append(TransportOption(
            id=i + 1,
            name=t.get("name", f"Train {i+1}"),
            icon="🚂",
            type="train",
            fare=actual,
            standard_fare=std_fare,
            duration=t.get("duration", "—"),
            departure=t.get("departure", "—"),
            arrival=t.get("arrival", "—"),
            provider="Indian Railways",
            scam_warning=_scam_pct(actual, std_fare),
        ))

    # Add MSRTC bus option
    bus_std  = round(dist_km * FARE_PER_KM["bus"])
    options.append(TransportOption(
        id=len(options) + 1,
        name=f"MSRTC Bus — {from_v} to {to_h}",
        icon="🚌",
        type="bus",
        fare=bus_std,
        standard_fare=bus_std,
        duration=f"{int(dist_km/50)}h {int((dist_km/50 % 1)*60)}m",
        departure="07:00 AM",
        arrival="—",
        provider="MSRTC",
        scam_warning=None,
    ))

    return options


def _scam_pct(actual: float, standard: float) -> float | None:
    if standard <= 0:
        return None
    pct = ((actual - standard) / standard) * 100
    return round(pct, 1) if pct > 20 else None


def _fallback_options(state: PatientJourneyState) -> list[TransportOption]:
    from_v = state["from_village"]
    to_h   = state["to_hospital"]
    return [
        TransportOption(id=1, name=f"{from_v} → {to_h} Express", icon="🚂", type="train",
                        fare=180, standard_fare=180, duration="5h 20m", departure="06:10 AM",
                        arrival="11:30 AM", provider="Indian Railways", scam_warning=None),
        TransportOption(id=2, name=f"MSRTC Bus — {from_v}", icon="🚌", type="bus",
                        fare=220, standard_fare=200, duration="6h 45m", departure="07:00 AM",
                        arrival="01:45 PM", provider="MSRTC", scam_warning=None),
        TransportOption(id=3, name="Private Cab (aggregator)", icon="🚕", type="cab",
                        fare=950, standard_fare=550, duration="4h 30m", departure="On demand",
                        arrival="—", provider="Ola/Uber", scam_warning=72.7),
    ]
