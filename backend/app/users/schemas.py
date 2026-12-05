from typing import Literal
from pydantic import BaseModel, ConfigDict


class PositionCreate(BaseModel):
    id: str
    title: str
    department: str
    responsibilities: str = ""


class PositionOut(PositionCreate):
    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    id: str
    full_name: str
    role: Literal["employee", "mentor", "manager"]
    position_id: str | None = None
    mentor_id: str | None = None
    deputy_id: str | None = None
    is_available: bool = True
    contact_topics: list[str] = []


class UserOut(UserCreate):
    readiness_verdict: str
    readiness_comment: str | None = None

    model_config = ConfigDict(from_attributes=True)


class AvailabilityUpdate(BaseModel):
    is_available: bool


class ReadinessUpdate(BaseModel):
    verdict: Literal["in_progress", "ready", "extra_practice", "mentor_needed"]
    comment: str


class BlueprintOut(BaseModel):
    company_name: str
    positions: list[PositionOut]
    colleagues: list[UserOut]