"""
Reed Query Tool (Read/Query Tool)
Generic async query helper for MongoDB collections.
Used by agents to look up patient history, existing itineraries,
prior fast passes, and accommodation records.
"""
import re
from loguru import logger
from app.graph.checkpointer import get_mongo_client
from config import get_settings

settings = get_settings()


async def find_patient_itineraries(patient_id: str, limit: int = 5) -> list[dict]:
    """Fetch recent itineraries for a patient."""
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        cursor = db.itineraries.find(
            {"userId": patient_id},
            {"_id": 1, "toHospital": 1, "appointmentDate": 1, "status": 1,
             "transport": 1, "accommodation": 1}
        ).sort("appointmentDate", -1).limit(limit)
        docs = await cursor.to_list(length=limit)
        for d in docs:
            if "_id" in d:
                d["_id"] = str(d["_id"])
        return docs
    except Exception as e:
        logger.warning(f"reed_query: itinerary lookup failed: {e}")
        return []


async def find_active_fast_pass(patient_id: str) -> dict | None:
    """Return the most recent valid fast pass for a patient."""
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        doc = await db.fastpasses.find_one(
            {"userId": patient_id, "status": "valid"},
            sort=[("createdAt", -1)]
        )
        if doc and "_id" in doc:
            doc["_id"] = str(doc["_id"])
        return doc
    except Exception as e:
        logger.warning(f"reed_query: fast pass lookup failed: {e}")
        return None


async def find_accommodation_by_hospital(hospital_name: str) -> list[dict]:
    """Find verified accommodations near a hospital."""
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        cursor = db.accommodations.find(
            {"nearby_hospitals": {"$regex": re.escape(hospital_name), "$options": "i"},
             "verified": True},
            {"_id": 0}
        ).limit(5)
        return await cursor.to_list(length=5)
    except Exception as e:
        logger.warning(f"reed_query: accommodation lookup failed: {e}")
        return []


async def get_hospital_record(hospital_name: str) -> dict | None:
    """Fetch hospital metadata from database."""
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        return await db.hospitals.find_one(
            {"$text": {"$search": hospital_name}},
            {"_id": 0}
        )
    except Exception as e:
        logger.warning(f"reed_query: hospital lookup failed: {e}")
        return None


async def count_patient_journeys(patient_id: str) -> dict:
    """Return journey stats for a patient."""
    try:
        db = get_mongo_client()[settings.MONGO_DB_NAME]
        total     = await db.itineraries.count_documents({"userId": patient_id})
        completed = await db.itineraries.count_documents({"userId": patient_id, "status": "completed"})
        passes    = await db.fastpasses.count_documents({"userId": patient_id})
        return {"total": total, "completed": completed, "fastPasses": passes}
    except Exception as e:
        logger.warning(f"reed_query: journey count failed: {e}")
        return {"total": 0, "completed": 0, "fastPasses": 0}
