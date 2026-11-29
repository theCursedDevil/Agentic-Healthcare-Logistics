// ══════════════════════════════════════════════════════════════════
// Agentic Healthcare — Neo4j Graph Initialisation
// Run this in Neo4j Browser or via: cypher-shell -f init_graph.cypher
// ══════════════════════════════════════════════════════════════════

// ── Constraints & Indexes ─────────────────────────────────────────
CREATE CONSTRAINT village_name   IF NOT EXISTS FOR (v:Village)       REQUIRE v.name IS UNIQUE;
CREATE CONSTRAINT station_code   IF NOT EXISTS FOR (s:Station)       REQUIRE s.code IS UNIQUE;
CREATE CONSTRAINT hospital_name  IF NOT EXISTS FOR (h:Hospital)      REQUIRE h.name IS UNIQUE;
CREATE CONSTRAINT accom_name     IF NOT EXISTS FOR (a:Accommodation) REQUIRE a.name IS UNIQUE;

CREATE INDEX village_district IF NOT EXISTS FOR (v:Village)   ON (v.district);
CREATE INDEX station_city     IF NOT EXISTS FOR (s:Station)   ON (s.city);
CREATE INDEX hospital_city    IF NOT EXISTS FOR (h:Hospital)  ON (h.city);

// ── Stations ──────────────────────────────────────────────────────
MERGE (nk:Station  {code:'NK',   name:'Nashik Road',     city:'Nashik',     lat:20.0059, lng:73.7777})
MERGE (npd:Station {code:'NPD',  name:'Niphad',          city:'Niphad',     lat:20.0778, lng:74.1070})
MERGE (mmr:Station {code:'MMR',  name:'Manmad Junction', city:'Manmad',     lat:20.2487, lng:74.4381})
MERGE (dhl:Station {code:'DHL',  name:'Dhule',           city:'Dhule',      lat:20.9013, lng:74.7756})
MERGE (ndb:Station {code:'NDB',  name:'Nandurbar',       city:'Nandurbar',  lat:21.3702, lng:74.2428})
MERGE (awb:Station {code:'AWB',  name:'Aurangabad',      city:'Aurangabad', lat:19.8762, lng:75.3433})
MERGE (ngp:Station {code:'NGP',  name:'Nagpur Junction', city:'Nagpur',     lat:21.1458, lng:79.0882})
MERGE (pune:Station{code:'PUNE', name:'Pune Junction',   city:'Pune',       lat:18.5284, lng:73.8742})
MERGE (cst:Station {code:'CSMT', name:'Mumbai CST',      city:'Mumbai',     lat:18.9398, lng:72.8354})
MERGE (ltt:Station {code:'LTT',  name:'Lokmanya Tilak T',city:'Mumbai',     lat:19.0707, lng:72.9111})
MERGE (dadar:Station{code:'DDR', name:'Dadar',           city:'Mumbai',     lat:19.0186, lng:72.8436});

// ── Hospitals ─────────────────────────────────────────────────────
MERGE (aiims:Hospital {name:'AIIMS Mumbai',              city:'Mumbai', lat:19.1141, lng:72.8715, beds:1300})
MERGE (kem:Hospital   {name:'KEM Hospital',              city:'Mumbai', lat:19.0014, lng:72.8411, beds:1800})
MERGE (nair:Hospital  {name:'Nair Hospital',             city:'Mumbai', lat:18.9668, lng:72.8199, beds:1500})
MERGE (tata:Hospital  {name:'Tata Memorial Hospital',    city:'Mumbai', lat:19.0046, lng:72.8414, beds:629})
MERGE (sass:Hospital  {name:'Sassoon Hospital Pune',     city:'Pune',   lat:18.5230, lng:73.8589, beds:1400})
MERGE (ngph:Hospital  {name:'GMCH Nagpur',               city:'Nagpur', lat:21.1355, lng:79.0821, beds:1800});

// ── Villages ──────────────────────────────────────────────────────
MERGE (malegaon:Village  {name:'Malegaon',   district:'Nashik',     state:'Maharashtra', population:471000})
MERGE (dhule:Village     {name:'Dhule',      district:'Dhule',      state:'Maharashtra', population:341000})
MERGE (nandurbar:Village {name:'Nandurbar',  district:'Nandurbar',  state:'Maharashtra', population:108000})
MERGE (nashik:Village    {name:'Nashik',     district:'Nashik',     state:'Maharashtra', population:1486000})
MERGE (jalgaon:Village   {name:'Jalgaon',    district:'Jalgaon',    state:'Maharashtra', population:460000})
MERGE (akola:Village     {name:'Akola',      district:'Akola',      state:'Maharashtra', population:427000})
MERGE (amravati:Village  {name:'Amravati',   district:'Amravati',   state:'Maharashtra', population:549000})
MERGE (sindhudurg:Village{name:'Sindhudurg', district:'Sindhudurg', state:'Maharashtra', population:848000});

// ── Village → Nearest Station ─────────────────────────────────────
MERGE (malegaon)-[:NEAREST_STATION  {distance_km:18, mode:'shared_auto'}]->(npd)
MERGE (dhule)-[:NEAREST_STATION     {distance_km:2,  mode:'auto'}]->(dhl)
MERGE (nandurbar)-[:NEAREST_STATION {distance_km:1,  mode:'walk'}]->(ndb)
MERGE (nashik)-[:NEAREST_STATION    {distance_km:8,  mode:'auto'}]->(nk)
MERGE (jalgaon)-[:NEAREST_STATION   {distance_km:3,  mode:'auto'}]->(awb)
MERGE (akola)-[:NEAREST_STATION     {distance_km:5,  mode:'auto'}]->(ngp)
MERGE (amravati)-[:NEAREST_STATION  {distance_km:4,  mode:'auto'}]->(ngp)
MERGE (sindhudurg)-[:NEAREST_STATION{distance_km:20, mode:'bus'}]->(pune);

// ── Station → Station (rail connections) ─────────────────────────
MERGE (npd)-[:CONNECTS_TO  {distance_km:22,  duration_min:30,  fare:20}]->(mmr)
MERGE (mmr)-[:CONNECTS_TO  {distance_km:185, duration_min:210, fare:95}]->(cst)
MERGE (dhl)-[:CONNECTS_TO  {distance_km:80,  duration_min:90,  fare:45}]->(mmr)
MERGE (ndb)-[:CONNECTS_TO  {distance_km:130, duration_min:150, fare:70}]->(mmr)
MERGE (nk)-[:CONNECTS_TO   {distance_km:165, duration_min:165, fare:100}]->(cst)
MERGE (awb)-[:CONNECTS_TO  {distance_km:335, duration_min:480, fare:180}]->(cst)
MERGE (ngp)-[:CONNECTS_TO  {distance_km:873, duration_min:810, fare:450}]->(cst)
MERGE (pune)-[:CONNECTS_TO {distance_km:192, duration_min:210, fare:130}]->(cst)
MERGE (cst)-[:CONNECTS_TO  {distance_km:5,   duration_min:10,  fare:5}]->(dadar)
MERGE (ltt)-[:CONNECTS_TO  {distance_km:3,   duration_min:8,   fare:5}]->(dadar);

// ── Station → Hospital (proximity) ────────────────────────────────
MERGE (dadar)-[:NEAR_HOSPITAL {distance_km:0.5, walk_min:8}]->(kem)
MERGE (dadar)-[:NEAR_HOSPITAL {distance_km:1.2, walk_min:18}]->(tata)
MERGE (ltt)-[:NEAR_HOSPITAL   {distance_km:2.0, auto_min:10}]->(aiims)
MERGE (cst)-[:NEAR_HOSPITAL   {distance_km:3.0, auto_min:15}]->(nair)
MERGE (pune)-[:NEAR_HOSPITAL  {distance_km:1.5, auto_min:8}]->(sass)
MERGE (ngp)-[:NEAR_HOSPITAL   {distance_km:2.5, auto_min:12}]->(ngph);

// ── Accommodations near hospitals ─────────────────────────────────
MERGE (sai:Accommodation    {name:'Sai Seva Ashram',       type:'Dharamshala', price:0,   beds:60})
MERGE (ghose:Accommodation  {name:'Hospital Guest House',  type:'Guest House', price:350, beds:30})
MERGE (shanti:Accommodation {name:'Shanti Niwas',          type:'Dharamshala', price:150, beds:80})
MERGE (seva:Accommodation   {name:'Seva Mandir Trust',     type:'NGO Shelter', price:0,   beds:120})

MERGE (aiims)-[:HAS_NGO_BED {distance_km:0.4}]->(sai)
MERGE (aiims)-[:HAS_NGO_BED {distance_km:0.1}]->(ghose)
MERGE (kem)-[:HAS_NGO_BED   {distance_km:0.8}]->(shanti)
MERGE (kem)-[:HAS_NGO_BED   {distance_km:1.2}]->(seva)
MERGE (tata)-[:HAS_NGO_BED  {distance_km:0.5}]->(seva)
MERGE (nair)-[:HAS_NGO_BED  {distance_km:1.0}]->(shanti);

RETURN "Graph initialised ✓" AS status;
