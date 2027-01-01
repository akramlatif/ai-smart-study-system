from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Table, Text, func
from pgvector.sqlalchemy import Vector

from app.core.database import Base

materials = Table(
    "materials", Base.metadata,
    Column("id", String(36), primary_key=True),
    Column("owner", String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("title", String(180), nullable=False),
    Column("created", DateTime, server_default=func.now(), nullable=False),
)

passages = Table(
    "passages", Base.metadata,
    Column("material", String(36), ForeignKey("materials.id", ondelete="CASCADE"), primary_key=True),
    Column("ordinal", Integer, primary_key=True),
    Column("page", Integer),
    Column("start", Integer, nullable=False),
    Column("content", Text, nullable=False),
    Column("embedding", Vector(512).with_variant(JSON(none_as_null=True), "sqlite")),
)
