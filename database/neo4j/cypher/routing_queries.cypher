// ══════════════════════════════════════════════════════
// Sample routing queries for the travel agent
// ══════════════════════════════════════════════════════

// 1. Shortest path from village to hospital (all modes)
MATCH path = shortestPath(
    (v:Village {name: 'Malegaon'})-
    [:NEAREST_STATION|CONNECTS_TO|NEAR_HOSPITAL*..8]->
    (h:Hospital {name: 'AIIMS Mumbai'})
)
RETURN
    [n IN nodes(path) | n.name] AS stops,
    reduce(d=0, r IN rels(path) | d + coalesce(r.distance_km,0)) AS total_km,
    reduce(c=0, r IN rels(path) | c + coalesce(r.fare,0)) AS total_fare_inr;

// 2. All hospitals reachable from a station within N hops
MATCH (s:Station {code:'CSMT'})-[:NEAR_HOSPITAL]->(h:Hospital)
RETURN h.name, h.beds, h.city ORDER BY h.beds DESC;

// 3. Nearest free accommodation to a hospital
MATCH (h:Hospital {name:'KEM Hospital'})-[r:HAS_NGO_BED]->(a:Accommodation)
WHERE a.price = 0
RETURN a.name, a.type, a.beds, r.distance_km
ORDER BY r.distance_km;

// 4. Full route plan: village → station → train → Mumbai → hospital → stay
MATCH (v:Village {name: $village})-[:NEAREST_STATION]->(s1:Station)
MATCH (s1)-[:CONNECTS_TO*..3]->(s2:Station)
MATCH (s2)-[:NEAR_HOSPITAL]->(h:Hospital)
WHERE h.name CONTAINS $hospital
MATCH (h)-[ar:HAS_NGO_BED]->(a:Accommodation)
WHERE a.price = 0 OR a.price <= $max_price
RETURN v.name, s1.name, s2.name, h.name, a.name, a.price
ORDER BY a.price LIMIT 5;
