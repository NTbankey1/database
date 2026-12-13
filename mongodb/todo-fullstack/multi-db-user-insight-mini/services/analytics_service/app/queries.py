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
