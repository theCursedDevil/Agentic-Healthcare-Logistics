"""
Maps Tool
Estimates road distance between two Indian locations.
Production: replace with Google Maps Distance Matrix API.
"""
import math
import httpx
from loguru import logger
from config import get_settings

settings = get_settings()

_ROUTE_DISTANCE_CACHE: dict[tuple[str, str], float] = {}
_GEOCODE_CACHE: dict[str, tuple[float, float]] = {}

KNOWN_COORDS: dict[str, tuple[float, float]] = {
    "malegaon":               (20.5579, 74.5089),
    "dhule":                  (20.9042, 74.7749),
    "nandurbar":              (21.3702, 74.2400),
    "nashik":                 (19.9975, 73.7898),
    "jalgaon":                (21.0077, 75.5626),
    "akola":                  (20.7002, 77.0082),
    "amravati":               (20.9320, 77.7523),
    "sindhudurg":             (16.3492, 73.5594),
    "pune":                   (18.5204, 73.8567),
    "aurangabad":             (19.8762, 75.3433),
    "nagpur":                 (21.1458, 79.0882),
    "delhi":                  (28.6139, 77.2090),
    "new delhi":              (28.6139, 77.2090),
    "aiims delhi":            (28.5672, 77.2100),
    "aiims mumbai":           (19.1141, 72.8715),
    "kem hospital":           (19.0014, 72.8411),
    "nair hospital":          (18.9668, 72.8199),
    "tata memorial hospital": (19.0046, 72.8414),
    "sassoon hospital pune":  (18.5230, 73.8589),
    "gmch nagpur":            (21.1355, 79.0821),
}


async def _geocode_place(client: httpx.AsyncClient, name: str) -> tuple[float, float] | None:
    key = name.lower().strip()
    if key in KNOWN_COORDS:
        return KNOWN_COORDS[key]
    if key in _GEOCODE_CACHE:
        return _GEOCODE_CACHE[key]
    resp = await client.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": f"{name}, India", "format": "json", "limit": 1},
        headers={"User-Agent": "agentic-healthcare-logistics/1.0"},
    )
    if resp.status_code == 200:
        data = resp.json()
        if data:
            coords = (float(data[0]["lat"]), float(data[0]["lon"]))
            _GEOCODE_CACHE[key] = coords
            return coords
    return None


async def _osrm_road_distance_km(origin: str, destination: str) -> float | None:
    cache_key = (origin.lower().strip(), destination.lower().strip())
    if cache_key in _ROUTE_DISTANCE_CACHE:
        return _ROUTE_DISTANCE_CACHE[cache_key]

    async with httpx.AsyncClient(timeout=2.5) as client:
        orig_coords = await _geocode_place(client, origin)
        dest_coords = await _geocode_place(client, destination)
        if not orig_coords or not dest_coords:
            return None

        url = (
            f"https://router.project-osrm.org/route/v1/driving/"
            f"{orig_coords[1]},{orig_coords[0]};{dest_coords[1]},{dest_coords[0]}"
        )
        r = await client.get(url, params={"overview": "false"})
        if r.status_code == 200:
            routes = r.json().get("routes") or []
            if routes and routes[0].get("distance"):
                km = round(float(routes[0]["distance"]) / 1000.0, 1)
                _ROUTE_DISTANCE_CACHE[cache_key] = km
                return km

        # Haversine road-factor fallback when coordinates resolve but OSRM fails
        dlat = math.radians(dest_coords[0] - orig_coords[0])
        dlng = math.radians(dest_coords[1] - orig_coords[1])
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(math.radians(orig_coords[0]))
            * math.cos(math.radians(dest_coords[0]))
            * math.sin(dlng / 2) ** 2
        )
        km = round(2 * 6371.0 * math.atan2(math.sqrt(a), math.sqrt(1 - a)) * 1.18, 1)
        _ROUTE_DISTANCE_CACHE[cache_key] = km
        return km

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

    # Try free OpenStreetMap Nominatim + OSRM road distance lookup
    try:
        osrm_km = await _osrm_road_distance_km(origin, destination)
        if osrm_km and osrm_km > 0:
            return osrm_km
    except Exception as e:
        logger.warning(f"Maps API failed: {e}")

    # Final fallback — rough estimate (300 km default for rural Maharashtra)
    logger.info(f"Distance not found for {origin}→{destination}, using 300 km estimate")
    return 300.0


async def resolve_route_distance_km(origin: str, destination: str) -> float:
    """Resolve distance via Neo4j spatial graph first, falling back to get_distance_km."""
    try:
        from app.tools.neo4j_tool import get_route_via_graph
        graph_route = await get_route_via_graph(origin, destination)
        graph_km = graph_route.get("total_km") if graph_route.get("source") == "neo4j" else None
        if graph_km and float(graph_km) > 0:
            return float(graph_km)
    except Exception as e:
        logger.debug(f"Neo4j distance lookup skipped: {e}")
    return await get_distance_km(origin, destination)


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
