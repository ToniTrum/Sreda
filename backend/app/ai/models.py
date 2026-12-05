"""Issued AI practice is independent of the core's readiness decision."""
from sqlalchemy import ForeignKey, JSON, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Practice(Base):
    __tablename__ = "ai_practice"
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    owner: Mapped[str] = mapped_column(String(80), index=True)
    block_id: Mapped[str] = mapped_column(String(80))
    body: Mapped[dict] = mapped_column(JSON)
    guidance: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    repeat_of: Mapped[str | None] = mapped_column(ForeignKey("ai_practice.id"), unique=True)


class Attempt(Base):
    __tablename__ = "ai_attempt"
    __table_args__ = (UniqueConstraint("owner", "id"),)
    task_id: Mapped[str] = mapped_column(ForeignKey("ai_practice.id"), primary_key=True)
    owner: Mapped[str] = mapped_column(String(80))
    id: Mapped[str] = mapped_column(String(80))
    answer: Mapped[str | list] = mapped_column(JSON)
    result: Mapped[dict] = mapped_column(JSON)
