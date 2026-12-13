#!/usr/bin/env python3
import os
import asyncio
import requests
from collections import Counter, defaultdict
from typing import Dict

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import select, insert, update

POSTGRES_URL = os.getenv(
    "POSTGRES_URL",
    "postgresql+asyncpg://postgres:password@localhost:5432/analytics_db",
)
USER_SERVICE_URL = os.getenv("USER_SERVICE_URL", "http://localhost:8000")
ACTIVITY_SERVICE_URL = os.getenv("ACTIVITY_SERVICE_URL", "http://localhost:8001")

# Table definitions mirrored (simple inline to avoid import path issues)
from sqlalchemy import Table, Column, Integer, String, MetaData, UniqueConstraint
metadata = MetaData()
user_action_counts = Table(
    "user_action_counts",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", Integer, nullable=False, index=True),
    Column("action", String(50), nullable=False),
    Column("count", Integer, nullable=False, default=0),
    UniqueConstraint("user_id", "action", name="uq_user_action"),
)

global_action_counts = Table(
    "global_action_counts",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("action", String(50), nullable=False, unique=True),
    Column("count", Integer, nullable=False, default=0),
)


async def ensure_tables(engine):
    async with engine.begin() as conn:
        await conn.run_sync(metadata.create_all)


def fetch_users():
    r = requests.get(f"{USER_SERVICE_URL}/users")
    r.raise_for_status()
    return r.json()


def fetch_activities_for_user(user_id: int):
    r = requests.get(f"{ACTIVITY_SERVICE_URL}/activities/user/{user_id}")
    r.raise_for_status()
    return r.json()


async def upsert_user_counts(session: AsyncSession, user_id: int, counts: Dict[str, int]):
    for action, cnt in counts.items():
        # Try update, if 0 rows affected then insert
        res = await session.execute(
            update(user_action_counts)
            .where(user_action_counts.c.user_id == user_id, user_action_counts.c.action == action)
            .values(count=cnt)
        )
        if res.rowcount == 0:
            await session.execute(
                insert(user_action_counts).values(user_id=user_id, action=action, count=cnt)
            )


async def upsert_global_counts(session: AsyncSession, counts: Dict[str, int]):
    for action, cnt in counts.items():
        res = await session.execute(
            update(global_action_counts)
            .where(global_action_counts.c.action == action)
            .values(count=cnt)
        )
        if res.rowcount == 0:
            await session.execute(insert(global_action_counts).values(action=action, count=cnt))


async def main():
    engine = create_async_engine(POSTGRES_URL, pool_pre_ping=True)
    await ensure_tables(engine)
    SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

    users = fetch_users()

    global_counter = Counter()

    async with SessionLocal() as session:
        for u in users:
            user_id = u["id"]
            activities = fetch_activities_for_user(user_id)
            counter = Counter(a["action"] for a in activities)
            global_counter.update(counter)
            await upsert_user_counts(session, user_id, dict(counter))
        await upsert_global_counts(session, dict(global_counter))
        await session.commit()

    await engine.dispose()
    print("Aggregation complete.")

if __name__ == "__main__":
    asyncio.run(main())
