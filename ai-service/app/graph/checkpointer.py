"""
MongoDB-backed LangGraph checkpointer.
Persists graph state so interrupted journeys can resume.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from config import get_settings

settings = get_settings()
_client: AsyncIOMotorClient = None


def get_mongo_client() -> AsyncIOMotorClient:
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGO_URI, serverSelectionTimeoutMS=2000)
    return _client


def get_checkpoints_collection():
    client = get_mongo_client()
    return client[settings.MONGO_DB_NAME]["langgraph_checkpoints"]


class MongoCheckpointer:
    """
    Simple async checkpointer that saves/loads LangGraph state in MongoDB.
    Compatible with LangGraph's checkpoint interface.
    """

    def __init__(self):
        self.collection = get_checkpoints_collection()

    async def save(self, job_id: str, state: dict) -> None:
        await self.collection.update_one(
            {"job_id": job_id},
            {"$set": {"job_id": job_id, "state": state}},
            upsert=True,
        )

    async def load(self, job_id: str) -> dict | None:
        doc = await self.collection.find_one({"job_id": job_id})
        return doc["state"] if doc else None

    async def delete(self, job_id: str) -> None:
        await self.collection.delete_one({"job_id": job_id})
