import os
from typing import Dict

from fastapi import FastAPI
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import select

from .models import UserAnalytics, GlobalAnalytics
from .queries import metadata, user_action_counts, global_action_counts

POSTGRES_URL = os.getenv(
    "POSTGRES_URL",
    "postgresql+asyncpg://postgres:password@postgres:5432/analytics_db",
)

engine = create_async_engine(POSTGRES_URL, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

app = FastAPI(title="analytics_service", version="0.1.0")


@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(metadata.create_all)


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


@app.get("/analytics/user/{user_id}", response_model=UserAnalytics)
async def get_user_analytics(user_id: int):
    async with SessionLocal() as session:
        stmt = select(user_action_counts.c.action, user_action_counts.c.count).where(
            user_action_counts.c.user_id == user_id
        )
        result = await session.execute(stmt)
        counts: Dict[str, int] = {row[0]: int(row[1]) for row in result.all()}
        return UserAnalytics(user_id=user_id, counts=counts)


@app.get("/analytics/global", response_model=GlobalAnalytics)
async def get_global_analytics():
    async with SessionLocal() as session:
        stmt = select(global_action_counts.c.action, global_action_counts.c.count)
        result = await session.execute(stmt)
        counts: Dict[str, int] = {row[0]: int(row[1]) for row in result.all()}
        return GlobalAnalytics(counts=counts)
