"""
Neo4j Tool
Queries the Village-Station-Hospital spatial routing graph.
Graph schema:
  (Village) -[:NEAREST_STATION]-> (Station)
  (Station) -[:CONNECTS_TO]->     (Hospital)
  (Hospital) -[:HAS_NGO_BED]->    (Accommodation)
"""
from neo4j import AsyncGraphDatabase
from loguru import logger
from config import get_settings

settings = get_settings()

_driver = None


def get_driver():
    global _driver
    if _driver is None:
        try:
            _driver = AsyncGraphDatabase.driver(
                settings.NEO4J_URI,
                auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD),
            )
            logger.info("Neo4j driver initialised")
        except Exception as e:
            logger.warning(f"Neo4j connection failed: {e}")
    return _driver


async def close_driver():
    global _driver
    if _driver:
        await _driver.close()
        _driver = None


async def get_route_via_graph(village: str, hospital: str) -> dict:
    """
    Shortest path from Village → nearest Station → Hospital.
    Returns recommended route with intermediate stops.
    """
    driver = get_driver()
    if not driver:
        return _mock_route(village, hospital)

    query = """
    MATCH path = shortestPath(
        (v:Village)-[:NEAREST_STATION|CONNECTS_TO|NEAR_HOSPITAL*..8]->(h:Hospital)
    )
    WHERE toLower(v.name) = toLower($village)
      AND toLower(h.name) CONTAINS toLower($hospital)
    RETURN
        [node in nodes(path) | node.name]  AS stops,
        [rel  in rels(path)  | type(rel)]  AS connections,
        reduce(dist = 0, r in rels(path) | dist + coalesce(r.distance_km, 0)) AS total_km
    LIMIT 1
    """
    try:
        async with driver.session() as session:
            result = await session.run(query, village=village, hospital=hospital)
            record = await result.single()
            if record:
                return {
                    "stops":       record["stops"],
                    "connections": record["connections"],
                    "total_km":    record["total_km"],
                    "source":      "neo4j",
                }
    except Exception as e:
        logger.warning(f"Neo4j route query failed: {e}")

    return _mock_route(village, hospital)


async def find_nearest_accommodation(hospital: str, max_distance_km: float = 2.0) -> list[dict]:
    """
    Find NGO beds and Dharamshalas within max_distance_km of hospital.
    """
    driver = get_driver()
    if not driver:
        return []

    query = """
    MATCH (h:Hospital)-[r:HAS_NGO_BED]->(a:Accommodation)
    WHERE toLower(h.name) CONTAINS toLower($hospital)
      AND r.distance_km <= $max_dist
    RETURN
        a.name        AS name,
        a.type        AS type,
        a.price       AS price,
        a.phone       AS phone,
        r.distance_km AS distance_km
    ORDER BY r.distance_km
    LIMIT 5
    """
    try:
        async with driver.session() as session:
            result = await session.run(query, hospital=hospital, max_dist=max_distance_km)
            records = await result.data()
            return records
    except Exception as e:
        logger.warning(f"Neo4j accommodation query failed: {e}")
        return []


async def get_village_info(village_name: str) -> dict:
    """
    Get village metadata: block, district, nearest town.
    """
    driver = get_driver()
    if not driver:
        return {"name": village_name, "district": "Unknown", "state": "Maharashtra"}

    query = """
    MATCH (v:Village)
    WHERE toLower(v.name) = toLower($name)
    RETURN v.name AS name, v.block AS block,
           v.district AS district, v.state AS state,
           v.population AS population
    """
    try:
        async with driver.session() as session:
            result = await session.run(query, name=village_name)
            record = await result.single()
            return dict(record) if record else {"name": village_name}
    except Exception as e:
        logger.warning(f"Neo4j village query failed: {e}")
        return {"name": village_name}


def _mock_route(village: str, hospital: str) -> dict:
    """Fallback route when Neo4j is unavailable."""
    return {
        "stops":       [village, "Nearest Station", "CST Mumbai", hospital],
        "connections": ["NEAREST_STATION", "CONNECTS_TO", "NEAR_HOSPITAL"],
        "total_km":    300.0,
        "source":      "fallback",
    }
