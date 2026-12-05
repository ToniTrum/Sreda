from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Material(Base):
    __tablename__ = "materials"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    raw_text: Mapped[str] = mapped_column(Text)
    sections: Mapped[list] = mapped_column(JSON, default=list)


class LearningBlock(Base):
    __tablename__ = "learning_blocks"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    module_title: Mapped[str] = mapped_column(String(200))
    title: Mapped[str] = mapped_column(String(200))
    block_type: Mapped[str] = mapped_column(String(30))  # theory | sandbox | practice | simulator
    theory_markdown: Mapped[str] = mapped_column(Text, default="")

    sandbox_config: Mapped[dict | None] = mapped_column(JSON, default=None)

    media_items: Mapped[list] = mapped_column(JSON, default=list)

    source_material_id: Mapped[str | None] = mapped_column(ForeignKey("materials.id"), default=None)
    source_section: Mapped[str | None] = mapped_column(String(255), default=None)


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    block_id: Mapped[str] = mapped_column(ForeignKey("learning_blocks.id"))
    task_type: Mapped[str] = mapped_column(String(30))  # single_choice | sequence | case | oral_exam
    competency_id: Mapped[str] = mapped_column(String(100))
    question: Mapped[str] = mapped_column(Text)

    payload: Mapped[dict] = mapped_column(JSON, default=dict)

    reference_answer: Mapped[dict] = mapped_column(JSON, default=dict)
    criteria: Mapped[list] = mapped_column(JSON, default=list)
    max_attempts: Mapped[int] = mapped_column(Integer, default=3)


class PositionRoadmapItem(Base):
    __tablename__ = "position_roadmap_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    position_id: Mapped[str] = mapped_column(ForeignKey("positions.id"))
    block_id: Mapped[str] = mapped_column(ForeignKey("learning_blocks.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    is_blocking: Mapped[bool] = mapped_column(Boolean, default=False)


class EmployeeRoadmapStep(Base):
    __tablename__ = "employee_roadmap_steps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    block_id: Mapped[str] = mapped_column(ForeignKey("learning_blocks.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    is_blocking: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(20), default="available")  # locked | available | completed


class Attempt(Base):
    __tablename__ = "attempts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    task_id: Mapped[str] = mapped_column(ForeignKey("tasks.id"))
    attempt_number: Mapped[int] = mapped_column(Integer)
    user_answer: Mapped[dict] = mapped_column(JSON)

    score: Mapped[int] = mapped_column(Integer, default=0)  # 0..100
    passed: Mapped[bool] = mapped_column(Boolean, default=False)
    ai_feedback: Mapped[dict] = mapped_column(JSON, default=dict)
    recommended_block_id: Mapped[str | None] = mapped_column(
        ForeignKey("learning_blocks.id"), default=None
    )

    manager_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    manager_comment: Mapped[str | None] = mapped_column(Text, default=None)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )