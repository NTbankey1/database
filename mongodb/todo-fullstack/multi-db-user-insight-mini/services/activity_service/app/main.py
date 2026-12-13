import os
from typing import List

from fastapi import FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient

from .models import ActivityCreate, ActivityRead
from . import crud

MONGO_URL = os.getenv("MONGO_URL", "mongodb://mongo:27017")
MONGO_DB = os.getenv("MONGO_DB", "activity_db")

app = FastAPI(title="activity_service", version="0.1.0")

client: AsyncIOMotorClient | None = None

def get_db():
    if client is None:
        raise RuntimeError("Mongo client not initialized")
    return client[MONGO_DB]


@app.on_event("startup")
async def startup():
    global client
    client = AsyncIOMotorClient(MONGO_URL)


@app.on_event("shutdown")
async def shutdown():
    global client
    if client is not None:
        client.close()
        client = None


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


@app.get("/activities", response_model=List[ActivityRead])
async def list_activities():
    db = get_db()
    return await crud.list_activities(db)


@app.get("/activities/user/{user_id}", response_model=List[ActivityRead])
async def list_user_activities(user_id: int):
    db = get_db()
    return await crud.list_user_activities(db, user_id)


@app.post("/activities", response_model=ActivityRead, status_code=201)
async def create_activity(payload: ActivityCreate):
    db = get_db()
    return await crud.create_activity(db, payload.user_id, payload.action, payload.metadata)
