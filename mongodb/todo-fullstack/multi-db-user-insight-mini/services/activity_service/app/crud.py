from typing import List, Optional
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId

COLLECTION = "activities"


def _to_read(doc) -> dict:
    return {
        "id": str(doc.get("_id")),
        "user_id": doc.get("user_id"),
        "action": doc.get("action"),
        "metadata": doc.get("metadata"),
        "created_at": doc.get("created_at"),
    }


async def list_activities(db: AsyncIOMotorClient) -> List[dict]:
    cursor = db[COLLECTION].find({}).sort("_id", 1)
    return [_to_read(doc) async for doc in cursor]


async def list_user_activities(db: AsyncIOMotorClient, user_id: int) -> List[dict]:
    cursor = db[COLLECTION].find({"user_id": user_id}).sort("_id", 1)
    return [_to_read(doc) async for doc in cursor]


async def get_activity(db: AsyncIOMotorClient, activity_id: str) -> Optional[dict]:
    doc = await db[COLLECTION].find_one({"_id": ObjectId(activity_id)})
    return _to_read(doc) if doc else None


async def create_activity(db: AsyncIOMotorClient, user_id: int, action: str, metadata: Optional[dict]):
    doc = {
        "user_id": user_id,
        "action": action,
        "metadata": metadata or {},
        "created_at": datetime.utcnow(),
    }
    res = await db[COLLECTION].insert_one(doc)
    doc["_id"] = res.inserted_id
    return _to_read(doc)
