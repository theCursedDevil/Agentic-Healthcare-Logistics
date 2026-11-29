# Agentic-Healthcare-Logistics

> **Zero-Middleman Care Coordination** — AI-powered MERN + FastAPI prototype that helps rural patients navigate their entire healthcare journey — symptom triage, transport, fare-scam checks, verified stays, and QR hospital entry.

> **Demo Video:** [Watch DemoAHL.mp4](demo/DemoAHL.mp4)

---

## Table of Contents

- [Prototype Highlights & Limitations](#-prototype-highlights--limitations)
- [Project Structure](#-project-structure)
- [Quick Start](#-quick-start)
- [Services & Ports](#-services--ports)
- [Environment Variables](#-environment-variables)
- [AI Agent Pipeline](#-ai-agent-pipeline)
- [API Reference](#-api-reference)
- [Database](#-database)
- [Security Features](#-security-features)
- [ngrok Setup](#-ngrok-setup)
- [DevOps & CI/CD](#-devops--cicd)
- [Team Roles](#-team-roles)
- [Demo Credentials](#-demo-credentials)
- [Tests](#-tests)
- [Troubleshooting](#-troubleshooting)

---

## ✨ Prototype Highlights & Limitations

### What Works Well Today
- **Multi-Agent Care Pipeline:** Coordinates symptom triage, travel options, fare-scam detection (`>25%` above public reference rates), nearby stay matching, and security token issuance via LangGraph + Groq (`openai/gpt-oss-120b` / Whisper) + local Ollama + deterministic fallbacks.
- **Voice & Multilingual Planning:** Supports English, Hindi, Marathi, and Tamil intake via Web Speech API (with Whisper audio upload fallback).
- **Interactive Maps & Zero-Key Directions:** Uses live browser GPS (`navigator.geolocation`), OpenStreetMap/Leaflet route visualization, OSRM road distances, and one-tap Google Maps / OSM directions links.
- **Cryptographic Fast Pass Lifecycle:** Issues single-use RSA-2048 signed QR passes, auto-regenerates expired passes if a trip is still active/pending, immediately revokes passes on trip completion or cancellation, and records immutable audit logs with AES-256-GCM PII encryption.

### Known Flaws & Prototype Limitations
- **No Emergency Time-Window Hospital Rerouting:** If symptom triage detects an urgent/critical window (e.g., needing care within 30 minutes–2 hours) but the user selects a hospital many hours away, the system does **not yet** automatically recommend a closer emergency-capable hospital reachable within the safe treatment window.
- **No Live Travel or Stay Inventory Yet:** Train schedules/fares (`TRAIN_DATABASE`) and Dharamshala/guest house listings (seeded MongoDB records + curated fallbacks) are prototype datasets rather than live IRCTC/railway feeds or real-time hospital shelter bed availability APIs.
- **Simulated Identity & Facility Scanners:** Aadhaar/ABHA verification is mocked for prototype safety (`aadhaarAdapter.js`), and hospital gate scanning assumes external hospital reception adoption.

---

## 📁 Project Structure

```
Agentic-Healthcare-Logistics/
├── frontend/                   React 18 — responsive patient UI
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.svg
│   └── src/
│       ├── components/
│       │   ├── Sidebar.jsx         Responsive nav (desktop / tablet / mobile)
│       │   └── OfflineBanner.jsx   Preview/offline indicator
│       ├── context/
│       │   ├── AuthContext.jsx      JWT auth + Axios instance
│       │   └── AgentStatusContext.jsx  WebSocket live agent feed
│       ├── hooks/
│       │   └── useVoice.js          Web Speech API + Whisper fallback
│       ├── pages/
│       │   ├── Login.jsx            Login + Register (two-panel)
│       │   ├── Onboarding.jsx       First-time welcome
│       │   ├── Dashboard.jsx        Stats + itineraries + agent status
│       │   ├── JourneyPlanner.jsx   4-step AI journey wizard (voice → Fast Pass)
│       │   ├── HospitalEntry.jsx    Fast Pass QR with countdown timer
│       │   ├── Itineraries.jsx      Filterable itinerary list
│       │   ├── AgentMonitor.jsx     Real-time LangGraph agent grid
│       │   └── Scanner.jsx          Doctor/admin Fast Pass gate scanner
│       ├── utils/
│       │   ├── languageMap.js       Multilingual UI copy + BCP-47 codes
│       │   └── fareCalculator.js    Scam detection & INR formatting
│       └── styles/globals.css       Clean light clinical design tokens
│
├── api-gateway/                Node.js + Express — central routing + WebSocket
│   ├── server.js               App entry point (HTTP + WebSocket)
│   └── src/
│       ├── config/
│       │   ├── db.js               MongoDB connection with reconnect
│       │   └── env.js              Env var validation + defaults
│       ├── models/
│       │   ├── User.js             Mongoose schema + bcrypt hooks
│       │   └── Itinerary.js        Itinerary + FastPass + AuditLog models
│       ├── routes/
│       │   ├── authRoutes.js       /api/auth/* (register, login, profile)
│       │   ├── itineraryRoutes.js  /api/itineraries/* + FastPass creation
│       │   ├── agentRoutes.js      /api/agents/* (proxy to AI service)
│       │   └── fastPassRoutes.js   /api/fastpass/*
│       ├── middleware/
│       │   ├── authMiddleware.js   JWT verify + requireRole
│       │   └── utils.js            Rate limiter, Winston logger, error handler
│       └── services/
│           └── websocketService.js  Real-time agent broadcasting per user
│
├── ai-service/                 Python + FastAPI + LangGraph — 5 AI agents
│   ├── main.py                 FastAPI entry point
│   ├── config.py               Pydantic settings
│   └── app/
│       ├── agents/
│       │   ├── orchestrator.py     LLM-based agent sequence planner
│       │   ├── triage_agent.py     Symptom screening + urgency assessment
│       │   ├── travel_agent.py     IRCTC + Neo4j train/bus route finder
│       │   ├── scam_detector_agent.py  Fare fraud detection (>25% threshold)
│       │   ├── accommodation_agent.py  Dharamshala + NGO bed finder
│       │   └── security_agent.py   Aadhaar identity + RSA-2048 QR signing
│       ├── graph/
│       │   ├── state_schema.py     PatientJourneyState TypedDict
│       │   ├── patient_journey_graph.py  LangGraph pipeline definition
│       │   └── checkpointer.py     MongoDB-backed state persistence
│       ├── routers/
│       │   ├── agent_router.py     /agents/* API endpoints
│       │   ├── voice_router.py     /voice/transcribe (Whisper)
│       │   └── health_router.py    /health + /health/detailed
│       └── tools/
│           ├── llm_provider.py     Groq API + local Ollama + structured output
│           ├── maps_tool.py        Distance calculation (Neo4j / table fallback)
│           ├── train_api_tool.py   IRCTC train search (mock + real)
│           ├── voice_tool.py       Whisper transcription + language detection
│           ├── hospital_tool.py    Hospital metadata + OPD availability
│           ├── neo4j_tool.py       Village→Station→Hospital graph queries
│           └── reed_query_tool.py  Generic MongoDB query helper
│
├── security-service/           Node.js — PII vault + cryptographic tokens
│   ├── server.js               Express service on port 4000
│   └── src/
│       ├── vault/
│       │   ├── piiEncryptor.js     AES-256-GCM field-level encryption
│       │   ├── piiDecryptor.js     Decrypt PII fields from MongoDB docs
│       │   └── keyManager.js       RSA-2048 key generation + signing
│       ├── identity/
│       │   ├── aadhaarAdapter.js   Aadhaar / ABHA identity verification
│       │   ├── tokenIssuer.js      Issues signed Fast Pass tokens
│       │   └── tokenValidator.js   Hospital scanner token validation
│       └── audit/
│           ├── auditLogger.js      Immutable MongoDB audit trail
│           └── auditSchema.js      Standard audit action codes
│
├── database/
│   ├── README.md               Database-specific setup guide
│   ├── seed_graph.py           Python script to load Neo4j graph
│   ├── docker-compose.db.yml   Standalone DB stack (Mongo + Neo4j + Mongo Express)
│   ├── mongodb/
│   │   ├── schemas/
│   │   │   ├── Patient.js          Extended patient profile schema
│   │   │   ├── Accommodation.js    Dharamshala / shelter schema
│   │   │   └── Hospital.js         Hospital registry schema
│   │   └── seeds/
│   │       ├── runAllSeeds.js      Master runner (executes all seeds in order)
│   │       ├── mockPatients.js     Demo users + hospitals
│   │       ├── mockAccommodations.js  12 verified stays across Maharashtra
│   │       └── mockItineraries.js  Sample journey data + Fast Pass
│   └── neo4j/cypher/
│       ├── init_graph.cypher       Full graph (villages, stations, hospitals, stays)
│       ├── routing_queries.cypher  Shortest-path + reachability queries
│       └── accommodation.cypher    Free bed availability queries
│
├── .github/workflows/
│   └── ci.yml                  GitHub Actions CI/CD
├── devops/
│   ├── jenkins/Jenkinsfile      Build → Test → Push → Deploy pipeline
│   └── nginx/nginx.conf         Reverse proxy (frontend + API + WebSocket)
│
├── ngrok.yml                   Multi-tunnel config (frontend + api + ai-service)
├── docker-compose.yml          Full production stack (6 containers)
├── docker-compose.dev.yml      Dev overrides (hot reload + Mongo Express)
├── Makefile                    One-command dev workflow
├── package.json                Root dev/test runner scripts
├── LICENSE                     MIT License
├── .env.example                Root secrets template
└── README.md                   This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Docker + Docker Compose** (recommended) — or Node.js 20 + Python 3.11 + MongoDB 7

### Option A — Docker (one command)

```bash
git clone https://github.com/theCursedDevil/Agentic-Healthcare-Logistics.git
cd Agentic-Healthcare-Logistics

# Copy and fill environment variables
cp .env.example .env
# Edit .env — set JWT_SECRET and GROQ_API_KEY (or Ollama) at minimum

# Start all 6 services
make prod

# Seed demo data (run once after first startup)
make seed       # MongoDB demo users + accommodations
make neo4j      # Neo4j Village→Station→Hospital graph
```

Everything runs at:

| URL | Service |
|-----|---------|
| http://localhost:3000 | Frontend |
| http://localhost:5000 | API Gateway |
| http://localhost:8000/docs | AI Service (Swagger UI) |
| http://localhost:4000 | Security Service |
| http://localhost:7474 | Neo4j Browser |
| http://localhost:8081 | Mongo Express (dev only) |

### Option B — Manual (4 terminals)

```bash
make install    # install all Node + Python dependencies

# Terminal 1 — MongoDB + Neo4j (Docker)
docker-compose -f database/docker-compose.db.yml up -d

# Terminal 2 — API Gateway
cd api-gateway && cp .env.example .env
# fill in MONGO_URI and JWT_SECRET
npm run dev

# Terminal 3 — AI Service
cd ai-service && cp .env.example .env
# fill in GROQ_API_KEY or run local Ollama (optional — agents have rule-based fallbacks)
python main.py

# Terminal 4 — Security Service
cd security-service && cp .env.example .env
npm run dev

# Terminal 5 — Frontend
cd frontend && npm start
```

---

## 📡 Services & Ports

| Service | Port | Technology | Description |
|---------|------|-----------|-------------|
| Frontend | 3000 | React 18 | Patient UI — voice, dashboard, QR |
| API Gateway | 5000 | Node.js + Express | Auth, routing, WebSocket |
| AI Service | 8000 | Python + FastAPI | 5 LangGraph agents |
| Security Service | 4000 | Node.js | PII vault, RSA signing |
| MongoDB | 27017 | MongoDB 7 | Patient data, itineraries |
| Neo4j | 7474 / 7687 | Neo4j 5 | Village→Station→Hospital graph |
| Mongo Express | 8081 | mongo-express | Visual DB browser (dev only) |

---

## 🔑 Environment Variables

### Root `.env` (shared across docker-compose)

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | ✅ | Min 32 chars — signs all auth tokens |
| `LLM_PROVIDER` | ⚡ Optional | `auto` (Groq → Ollama → rule-based), `groq`, or `ollama` |
| `GROQ_API_KEY` | ⚡ Optional | Powers Groq Llama triage/orchestration + Whisper voice |
| `OLLAMA_BASE_URL` | ⚡ Optional | Local Ollama endpoint (default `http://localhost:11434/v1`) |
| `PII_ENCRYPTION_KEY` | ✅ | 32-char AES-256 key for Aadhaar/phone encryption |
| `PII_HASH_SALT` | ✅ | HMAC salt for Aadhaar deduplication hashes |
| `INTERNAL_API_SECRET` | ⚡ Optional | Shared secret protecting internal service calls |

### `api-gateway/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 5000 | Express server port |
| `MONGO_URI` | `mongodb://localhost:27017/healthcare` | MongoDB connection string |
| `JWT_SECRET` | — | Must match root `.env` |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:3000` | Allowed CORS origin |
| `AI_SERVICE_URL` | `http://localhost:8000` | AI service base URL |
| `LOG_LEVEL` | `info` | Winston log level |

### `ai-service/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 8000 | Uvicorn port |
| `LLM_PROVIDER` | `auto` | `auto`, `groq`, `ollama`, or `openai` |
| `GROQ_API_KEY` | — | Optional — enables Groq Llama + Whisper |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Groq chat model |
| `OLLAMA_BASE_URL` | `http://localhost:11434/v1` | Local Ollama OpenAI-compatible URL |
| `OLLAMA_MODEL` | `llama3.2` | Local Ollama model name |
| `MONGO_URI` | `mongodb://localhost:27017/healthcare` | For accommodation + patient queries |
| `NEO4J_URI` | `bolt://localhost:7687` | Graph database |
| `NEO4J_USER` | `neo4j` | Neo4j username |
| `NEO4J_PASSWORD` | `healthcare123` | Neo4j password |

### `security-service/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `SECURITY_PORT` | 4000 | Service port |
| `MONGO_URI` | `mongodb://localhost:27017/healthcare` | For audit log writes |
| `PII_ENCRYPTION_KEY` | — | AES-256 encryption key (min 32 chars) |
| `PII_HASH_SALT` | — | HMAC salt for lookup hashes |

---

## 🤖 AI Agent Pipeline

All agents are LangGraph nodes in a sequential, stateful, resumable pipeline.

```
Patient speaks
    ↓
① Triage Agent     — Groq / Ollama symptom screening → urgency + department
    ↓
② Travel Agent     — IRCTC + Neo4j graph → cheapest train/bus route
    ↓
③ Scam Detector    — flags fares > 25% above government standard rate
    ↓
④ Accommodation    — finds verified Dharamshalas / NGO beds near hospital
    ↓
⑤ Security Agent   — Aadhaar identity + RSA-2048 signs QR payload
    ↓
Fast Pass QR issued → MongoDB audit log created
```

### Agent fallbacks

Every agent has a rule-based fallback that activates if Groq and Ollama are unavailable — the platform works fully without an API key, just with simpler logic.

### Accessing the AI service

Interactive Swagger docs: http://localhost:8000/docs

Key endpoints:

| Method | Path | Description |
|--------|------|-------------|
| POST | `/agents/journey` | Run full 5-agent pipeline (async, returns `job_id`) |
| GET | `/agents/journey/{job_id}/status` | Poll job status |
| POST | `/agents/travel` | Travel agent only |
| POST | `/agents/accommodation` | Accommodation agent only |
| POST | `/agents/triage` | Triage agent only |
| POST | `/voice/transcribe` | Upload audio → Whisper transcript |
| GET | `/health/detailed` | MongoDB + Neo4j + LLM provider status |

---

## 📡 API Reference

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/api/auth/register` | — | `{firstName, lastName, email, password, phone}` | Create patient account → JWT |
| POST | `/api/auth/login` | — | `{email, password}` | Sign in → JWT |
| GET | `/api/auth/me` | JWT | — | Current user profile |
| PUT | `/api/auth/profile` | JWT | `{firstName, lastName, phone, language}` | Update profile |
| POST | `/api/auth/change-password` | JWT | `{currentPassword, newPassword}` | Change password |

### Itineraries — `/api/itineraries`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/itineraries` | JWT | List user's itineraries (`?status=active&limit=10&page=1`) |
| POST | `/api/itineraries` | JWT | Create itinerary + generate Fast Pass |
| GET | `/api/itineraries/:id` | JWT | Get single itinerary with Fast Pass |
| PATCH | `/api/itineraries/:id/status` | JWT | Update status (`pending/active/completed/cancelled`) |

**POST `/api/itineraries` body:**
```json
{
  "fromVillage": "Malegaon",
  "toHospital": "AIIMS Mumbai",
  "appointmentDate": "2024-06-15",
  "appointmentTime": "10:30",
  "patientsCount": 1,
  "doctor": "Dr. Priya Sharma",
  "department": "Cardiology",
  "specialNeeds": ""
}
```

### Fast Pass — `/api/fastpass`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/fastpass` | JWT | All user's Fast Passes |
| GET | `/api/fastpass/:id/qr` | JWT | Get QR code as base64 data URL |
| POST | `/api/fastpass/verify` | JWT (doctor/admin) | Hospital scanner verification (also aliased at `/api/itineraries/fastpass/verify`) |

### Agents — `/api/agents`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/agents/transport` | JWT | Find transport options with scam analysis |
| POST | `/api/agents/accommodation` | JWT | Find nearby verified stays |
| POST | `/api/agents/triage` | JWT | Symptom assessment |
| GET | `/api/agents/status` | JWT | All agents' real-time status |
| GET | `/api/patients/stats` | JWT | Dashboard stats (`itineraries`, `fastPasses`, `journeysCompleted`) |

### Security Service — `/` (port 4000, internal)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Liveness check |
| GET | `/public-key` | RSA public key PEM for scanner verification |
| POST | `/verify/aadhaar` | Aadhaar identity verification |
| POST | `/token/issue` | Issue a signed Fast Pass token |
| POST | `/token/validate` | Validate + mark token used |
| POST | `/sign` | Sign arbitrary payload with RSA-2048 |

---

## 🗄 Database

### MongoDB Collections

| Collection | Key Fields | Notes |
|------------|-----------|-------|
| `users` | email, role, password (bcrypt) | Password never returned in API |
| `patients` | userId, village, bloodGroup, language | Extends User with medical data |
| `itineraries` | userId, fromVillage, toHospital, status | Linked to fastPassId |
| `fastpasses` | token, status, expiresAt | MongoDB TTL auto-deletes expired |
| `accommodations` | name, nearby_hospitals, price_per_night | Full-text indexed |
| `hospitals` | name, departments, opd_timings | Text indexed |
| `auditlogs` | action, userId, ipAddress | Write-once, no updates allowed |
| `langgraph_checkpoints` | job_id, state | LangGraph resumable jobs |

### Neo4j Graph

```
(Village) -[:NEAREST_STATION {distance_km, mode}]→ (Station)
(Station) -[:CONNECTS_TO    {distance_km, fare, duration_min}]→ (Station)
(Station) -[:NEAR_HOSPITAL  {distance_km, walk_min}]→ (Hospital)
(Hospital)-[:HAS_NGO_BED    {distance_km}]→ (Accommodation)
```

**Seeded:** 8 villages · 11 stations · 6 hospitals · 4 Neo4j accommodations + 12 MongoDB accommodations (Maharashtra)

### Seeding

```bash
# MongoDB (all 3 seed files in sequence)
cd database/mongodb/seeds && node runAllSeeds.js

# Neo4j
cd database && python seed_graph.py

# Or via Makefile
make seed && make neo4j
```

---

## 🔐 Security Features

| Layer | Implementation | Details |
|-------|---------------|---------|
| Authentication | JWT + bcrypt | 7-day tokens, bcrypt cost-12 |
| PII Encryption | AES-256-GCM | Field-level — Aadhaar, phone, medical notes |
| Fast Pass | RSA-2048 PSS | Payload signed, single-use, TTL 3 days |
| Audit Log | MongoDB | Immutable (updates blocked at schema level) |
| Rate Limiting | express-rate-limit | 10 auth/15min · 200 general/15min |
| HTTP Security | Helmet.js | CSP, HSTS, XSS protection headers |
| Aadhaar | UIDAI simulated | Production: swap for UIDAI eKYC API |

### Fast Pass Token Flow

1. Patient identity verified via Aadhaar simulation → ABHA ID assigned
2. Journey payload JSON assembled and signed with RSA-2048 private key
3. Single-use token `HC-{20 hex chars}` generated with 3-day TTL
4. Hospital scanner POSTs token to `/token/validate` → signature checked + TTL verified
5. Token marked `used` in MongoDB — cannot be reused

---

## 🌐 ngrok Setup

Share your local dev environment publicly (demo, testing with mobile).

```bash
# One-time auth setup
ngrok config add-authtoken YOUR_AUTHTOKEN
# Get token at: https://dashboard.ngrok.com/get-started/your-authtoken

# Copy config
cp ngrok.yml ~/.config/ngrok/ngrok.yml

# Start 3 tunnels at once
make ngrok
# or: ngrok start --config ngrok.yml --all
```

This exposes 3 public HTTPS URLs:

| Tunnel | Local Port | Public URL |
|--------|-----------|------------|
| `frontend` | 3000 | `https://xxxx.ngrok.io` |
| `api-gateway` | 5000 | `https://yyyy.ngrok.io` |
| `ai-service` | 8000 | `https://zzzz.ngrok.io` |

> **Paid ngrok plan**: set fixed subdomains in `ngrok.yml` (`subdomain: hc-api`)

---

## ⚙ DevOps & CI/CD

### Docker commands

```bash
make dev        # Start with hot reload (uses docker-compose.dev.yml overlay)
make prod       # Start production stack
make stop       # Stop all containers
make clean      # Remove containers + volumes (WARNING: deletes data)
make logs       # Tail all service logs
```

### Jenkins Pipeline

Located at `devops/jenkins/Jenkinsfile`. Stages:

1. **Build** — Docker images for all 4 services in parallel
2. **Test** — Jest (Node.js) + pytest (Python)
3. **Push** — GitHub Container Registry (main branch only)
4. **Deploy** — `docker-compose pull && up -d` via SSH

### GitHub Actions

Located at `.github/workflows/ci.yml`. Triggers on push to `main`/`develop` and PRs.

---

## 👥 Team Roles

| Role | Focus | Key Responsibilities |
|------|-------|---------------------|
| **System Architect** | Backend & DevOps | Microservice architecture, Node.js API Gateway, Jenkins CI/CD, Nginx reverse proxy, environment config |
| **AI & Data Science Lead** | Logic & Optimisation | LangGraph multi-agent workflow, Python FastAPI, Neo4j graph design, patient routing algorithms, scam detection |
| **Security & Cloud Engineer** | Identity & Compliance | AES-256 PII encryption, Aadhaar/Aadhar identity, RSA QR token generation, JWT middleware, immutable audit log |
| **Frontend & Product Lead** | UI/UX & Agile | React.js accessible UI, Web Speech + Whisper voice, multilingual UI, WebSocket streaming, Agile coordination |

---

## 🧪 Demo Credentials

```
Patient:  demo@healthcare.in    / Demo@1234
Doctor:   doctor@healthcare.in  / Demo@1234
```

Or register a new account at http://localhost:3000/login

---

## 🧪 Tests

```bash
# Run all tests
make test

# API Gateway (Jest)
cd api-gateway && npm test

# AI Service (pytest)
cd ai-service && python -m pytest tests/ -v

# With coverage
cd api-gateway && npm test -- --coverage
cd ai-service  && python -m pytest tests/ -v --cov=app
```

Test files:
- `api-gateway/tests/auth.test.js` — register, login, JWT, profile
- `api-gateway/tests/itinerary.test.js` — create, list, fast pass
- `ai-service/tests/test_agents.py` — all 5 agents + tools

---

## 🔧 Troubleshooting

### MongoDB won't connect
```bash
# Check if MongoDB is running
docker ps | grep mongo
# Start just the database
docker-compose -f database/docker-compose.db.yml up -d mongo
```

### Neo4j graph is empty
```bash
# Reseed the graph
make neo4j
# Or directly
cd database && python seed_graph.py
```

### AI agents return fallback data (not LLM responses)
This is expected when neither `GROQ_API_KEY` nor a running Ollama instance is configured. The agents use rule-based fallbacks. To enable LLM mode, configure Groq or Ollama in `ai-service/.env`:
```
LLM_PROVIDER=auto
GROQ_API_KEY=gsk_your-key-here
# or local Ollama:
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=llama3.2
```

### Port already in use
```bash
# Find what's using port 5000
lsof -i :5000
# Kill it or change PORT in .env
```

### JWT errors after env change
The JWT secret must match between `api-gateway` and `security-service`. If you change `JWT_SECRET`, all existing tokens are invalidated — users need to log in again.

### ngrok "too many connections" error
Free ngrok plan allows only 1 agent. Use `ngrok http 3000` for frontend only, or upgrade to a paid plan for all 3 tunnels simultaneously.

### Docker build fails on Python dependencies
```bash
# Clean and rebuild
docker-compose build --no-cache ai-service
```

### Seed script fails with "Demo user not found"
Run seeds in order — `mockPatients.js` must run before `mockItineraries.js`:
```bash
cd database/mongodb/seeds && node runAllSeeds.js
```
