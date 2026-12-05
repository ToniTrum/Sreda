from sqlalchemy import Boolean, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Position(Base):
    __tablename__ = "positions"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title: Mapped[str] = mapped_column(String(150))
    department: Mapped[str] = mapped_column(String(150))
    responsibilities: Mapped[str] = mapped_column(Text, default="")


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(150))
    role: Mapped[str] = mapped_column(String(20))
    position_id: Mapped[str | None] = mapped_column(ForeignKey("positions.id"), default=None)

    mentor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), default=None)
    deputy_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), default=None)

    is_available: Mapped[bool] = mapped_column(Boolean, default=True)

    contact_topics: Mapped[list[str]] = mapped_column(JSON, default=list)

    readiness_verdict: Mapped[str] = mapped_column(
        String(30), default="in_progress"
    )
    readiness_comment: Mapped[str | None] = mapped_column(Text, default=None)