// ══════════════════════════════════════════════════════
// Accommodation-specific queries
// ══════════════════════════════════════════════════════

// All verified free beds near a hospital
MATCH (h:Hospital)-[r:HAS_NGO_BED]->(a:Accommodation)
WHERE h.name CONTAINS $hospital_name
  AND a.price = 0
RETURN
    a.name        AS name,
    a.type        AS type,
    a.beds        AS total_beds,
    r.distance_km AS km_from_hospital
ORDER BY r.distance_km;

// Accommodation availability within budget
MATCH (h:Hospital)-[r:HAS_NGO_BED]->(a:Accommodation)
WHERE h.name CONTAINS $hospital_name
  AND a.price <= $max_price_per_night
RETURN a, r.distance_km AS distance ORDER BY a.price, r.distance_km;
