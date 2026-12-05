from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class SupportCreateIn(BaseModel):
    employee_id: str
    block_id: str | None = None
    question: str


class SupportReplyIn(BaseModel):
    answer: str
    # Если True — ответ автоматически добавляется как новый раздел в базу знаний
    save_to_kb: bool = False
    kb_section_title: str | None = None


class SupportRequestOut(BaseModel):
    id: int
    employee_id: str
    employee_name: str
    assignee_id: str
    assignee_name: str
    block_id: str | None = None
    question: str
    answer: str | None = None
    status: Literal["open", "answered", "saved_to_kb"]
    escalated_to_deputy: bool
    escalation_reason: str | None = None
    created_at: datetime
    answered_at: datetime | None = None