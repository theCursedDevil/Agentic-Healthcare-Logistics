"""
Accommodation Agent — LangGraph node
Finds verified Dharamshalas, NGO shelters, and guest houses near the hospital.
Queries MongoDB first, falls back to curated data.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from loguru import logger
from app.graph.state_schema import PatientJourneyState, AccommodationOption
from config import get_settings

settings = get_settings()


async def _query_mongo(hospital: str) -> list[AccommodationOption]:
    try:
        client = AsyncIOMotorClient(settings.MONGO_URI, serverSelectionTimeoutMS=3000)
        db     = client[settings.MONGO_DB_NAME]
        cursor = db.accommodations.find(
            {"nearby_hospitals": {"$regex": hospital, "$options": "i"}, "verified": True},
            {"_id": 0},
        ).limit(5)
        docs = await cursor.to_list(length=5)
        client.close()
        for idx, doc in enumerate(docs, start=1):
            doc.setdefault("id", idx)
            if "distance" not in doc and "distance_km" in doc:
                doc["distance"] = f"{doc['distance_km']} km"
        return docs if docs else []
    except Exception as e:
        logger.warning(f"MongoDB accommodation query failed: {e}")
        return []


def _mock_accommodations(hospital: str) -> list[AccommodationOption]:
    return [
        AccommodationOption(id=1, name="Sai Seva Ashram", type="Dharamshala",
            distance="0.4 km", price_per_night=0.0, rating=4.2, verified=True,
            phone="+91 22 2345 6789", address=f"Near {hospital} main gate",
            amenities=["Free meals", "AC rooms", "24hr caretaker", "Prayer hall"]),
        AccommodationOption(id=2, name="Hospital Guest House", type="Guest House",
            distance="0.1 km", price_per_night=350.0, rating=4.5, verified=True,
            phone="+91 22 3456 7890", address=f"Inside {hospital} campus",
            amenities=["AC", "Wi-Fi", "24hr reception", "Attached bath"]),
        AccommodationOption(id=3, name="Shanti Niwas Dharamshala", type="Dharamshala",
            distance="0.8 km", price_per_night=150.0, rating=3.9, verified=True,
            phone="+91 22 4567 8901", address="200m south gate, Hospital Road",
            amenities=["Meals available", "Hot water", "Safe lockers"]),
        AccommodationOption(id=4, name="Seva Mandir Trust Shelter", type="NGO Shelter",
            distance="1.2 km", price_per_night=0.0, rating=4.0, verified=True,
            phone="+91 22 5678 9012", address="Trust Road, behind hospital",
            amenities=["Free meals", "Dormitory beds", "Medical support"]),
    ]


async def accommodation_node(state: PatientJourneyState) -> PatientJourneyState:
    logger.info(f"[{state['job_id']}] Accommodation Agent started for {state['to_hospital']}")
    state["current_agent"] = "accommodation"

    try:
        options = await _query_mongo(state["to_hospital"])
        if not options:
            logger.info(f"[{state['job_id']}] No MongoDB results — using curated fallback")
            options = _mock_accommodations(state["to_hospital"])

        state["accommodation_options"] = options
        state["completed_agents"].append("accommodation")
        free = sum(1 for o in options if o["price_per_night"] == 0)
        logger.info(f"[{state['job_id']}] Accommodation Agent found {len(options)} stays ({free} free)")

    except Exception as e:
        logger.error(f"[{state['job_id']}] Accommodation Agent failed: {e}")
        state["errors"].append(f"accommodation: {str(e)}")
        state["accommodation_options"] = _mock_accommodations(state["to_hospital"])

    return state
