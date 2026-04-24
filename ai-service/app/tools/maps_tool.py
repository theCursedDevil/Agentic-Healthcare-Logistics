"""
Maps Tool
Estimates road distance between two Indian locations.
Production: replace with Google Maps Distance Matrix API.
"""
import httpx
from loguru import logger
from config import get_settings

settings = get_settings()

# Hardcoded distance table for common Maharashtra routes (km)
KNOWN_DISTANCES: dict[tuple[str, str], float] = {
    ("malegaon", "aiims mumbai"):        278.0,
    ("malegaon", "kem hospital"):        280.0,
    ("malegaon", "nair hospital"):       275.0,
    ("dhule", "aiims mumbai"):           300.0,
    ("dhule", "kem hospital"):           302.0,
    ("nandurbar", "aiims mumbai"):       415.0,
    ("nashik", "aiims mumbai"):          165.0,
    ("pune", "aiims mumbai"):            148.0,
    ("aurangabad", "aiims mumbai"):      335.0,
    ("nagpur", "aiims mumbai"):          873.0,
}


async def get_distance_km(origin: str, destination: str) -> float:
    """
    Returns road distance in km between origin and destination.
    Tries known table first, then Google Maps API, then fallback estimate.
    """
    key = (origin.lower().strip(), destination.lower().strip())
    if key in KNOWN_DISTANCES:
        return KNOWN_DISTANCES[key]

    # Reverse lookup
    rev_key = (destination.lower().strip(), origin.lower().strip())
    if rev_key in KNOWN_DISTANCES:
        return KNOWN_DISTANCES[rev_key]

    # Try Google Maps Distance Matrix API if key set
    # (No API key needed for mock — just returns estimate)
    try:
        # Real call would be:
        # async with httpx.AsyncClient() as client:
        #     r = await client.get(
        #         "https://maps.googleapis.com/maps/api/distancematrix/json",
        #         params={"origins": origin, "destinations": destination,
        #                 "key": settings.GOOGLE_MAPS_API_KEY, "units": "metric"}
        #     )
        #     data = r.json()
        #     metres = data["rows"][0]["elements"][0]["distance"]["value"]
        #     return metres / 1000
        pass
    except Exception as e:
        logger.warning(f"Maps API failed: {e}")

    # Final fallback — rough estimate (300 km default for rural Maharashtra)
    logger.info(f"Distance not found for {origin}→{destination}, using 300 km estimate")
    return 300.0


async def get_nearest_railway_station(village: str) -> dict:
    """
    Returns nearest railway station to a village.
    Production: query Neo4j village-station graph.
    """
    station_map = {
        "malegaon":   {"name": "Niphad",          "code": "NPD", "distance_km": 18},
        "dhule":      {"name": "Dhule",            "code": "DHL", "distance_km": 2},
        "nandurbar":  {"name": "Nandurbar",        "code": "NDB", "distance_km": 1},
        "nashik":     {"name": "Nashik Road",      "code": "NK",  "distance_km": 8},
        "aurangabad": {"name": "Aurangabad",       "code": "AWB", "distance_km": 3},
        "nagpur":     {"name": "Nagpur Junction",  "code": "NGP", "distance_km": 4},
        "pune":       {"name": "Pune Junction",    "code": "PUNE","distance_km": 2},
    }
    return station_map.get(village.lower(), {"name": "Nearest Junction", "code": "—", "distance_km": 15})
