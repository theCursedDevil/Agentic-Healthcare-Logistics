# Database Layer

> MongoDB (patient data + itineraries) + Neo4j (Village→Station→Hospital routing graph)

---

## Quick Start

```bash
# Start databases only (standalone)
docker-compose -f docker-compose.db.yml up -d

# Seed MongoDB with demo data
cd mongodb/seeds && node runAllSeeds.js

# Seed Neo4j graph
cd .. && python seed_graph.py
```

Dashboards after startup:
- **Mongo Express**: http://localhost:8081 — user: `admin` / `admin123`
- **Neo4j Browser**: http://localhost:7474 — user: `neo4j` / `healthcare123`

---

## MongoDB Collections

| Collection | Description |
|------------|-------------|
| `users` | Patient/doctor/admin accounts (bcrypt passwords) |
| `patients` | Extended patient profiles, medical history, location |
| `itineraries` | Journey plans — transport + accommodation + appointment |
| `fastpasses` | Single-use RSA-signed QR tokens (MongoDB TTL auto-expire) |
| `accommodations` | 12 verified Dharamshalas + NGO shelters across Maharashtra |
| `hospitals` | Government hospital metadata, OPD timings, departments |
| `auditlogs` | Immutable security + action event log (write-once) |
| `langgraph_checkpoints` | LangGraph state persistence for resumable agent jobs |

### Schemas

```
mongodb/schemas/
├── Patient.js          Full patient profile + medical history
├── Accommodation.js    Dharamshalas, shelters, guest houses
└── Hospital.js         Government hospital registry
```

(User, Itinerary, FastPass, AuditLog schemas live in `/api-gateway/src/models/`)

---

## MongoDB Seeds

```
mongodb/seeds/
├── mockPatients.js         Demo users (patient + doctor) + hospitals
├── mockAccommodations.js   12 verified stays across Maharashtra
├── mockItineraries.js      Sample journey data for demo patient
└── runAllSeeds.js          Master runner — executes all 3 in order
```

Run all at once:
```bash
cd mongodb/seeds
node runAllSeeds.js
```

---

## Neo4j Graph Schema

```
(Village) -[:NEAREST_STATION {distance_km, mode}]→ (Station)
(Station) -[:CONNECTS_TO    {distance_km, fare, duration_min}]→ (Station)
(Station) -[:NEAR_HOSPITAL  {distance_km, walk_min}]→ (Hospital)
(Hospital)-[:HAS_NGO_BED    {distance_km}]→ (Accommodation)
```

### Seeded Data

| Node type | Count |
|-----------|-------|
| Villages | 8 (Maharashtra) |
| Stations | 11 (Maharashtra + Mumbai) |
| Hospitals | 6 |
| Accommodations | 4 |

### Cypher Scripts

```
neo4j/cypher/
├── init_graph.cypher       Full graph initialisation (nodes + rels + indexes)
├── routing_queries.cypher  Sample shortest-path + reachability queries
└── accommodation.cypher    Free bed availability queries
```

Load via Python seeder:
```bash
python seed_graph.py
```

Or directly in Neo4j Browser:
```cypher
:source /var/lib/neo4j/import/init_graph.cypher
```

---

## Sample Queries

```cypher
// Shortest path: Malegaon → AIIMS Mumbai
MATCH path = shortestPath(
    (v:Village {name:"Malegaon"})-[:NEAREST_STATION|CONNECTS_TO|NEAR_HOSPITAL*..8]->
    (h:Hospital {name:"AIIMS Mumbai"})
)
RETURN [n IN nodes(path) | n.name] AS stops,
       reduce(c=0, r IN rels(path) | c + coalesce(r.fare,0)) AS total_fare;

// Free beds near KEM Hospital
MATCH (h:Hospital {name:"KEM Hospital"})-[r:HAS_NGO_BED]->(a:Accommodation)
WHERE a.price = 0
RETURN a.name, a.beds, r.distance_km ORDER BY r.distance_km;
```
