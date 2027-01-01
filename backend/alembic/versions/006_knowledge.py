"""Persistent personal study library."""
from alembic import op
import sqlalchemy as sa
from pgvector.sqlalchemy import Vector

revision = "006_knowledge"
down_revision = "5f9dcf2b9cd4"


def upgrade():
    postgres = op.get_bind().dialect.name == "postgresql"
    if postgres:
        op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.create_table(
        "materials",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("owner", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(180), nullable=False),
        sa.Column("created", sa.DateTime, server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_materials_owner", "materials", ["owner"])
    op.create_table(
        "passages",
        sa.Column("material", sa.String(36), sa.ForeignKey("materials.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("ordinal", sa.Integer, primary_key=True),
        sa.Column("page", sa.Integer),
        sa.Column("start", sa.Integer, nullable=False),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column("embedding", Vector(512) if postgres else sa.JSON()),
    )


def downgrade():
    op.drop_table("passages")
    op.drop_table("materials")
