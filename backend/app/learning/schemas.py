from typing import Any, Literal
from pydantic import BaseModel, ConfigDict


class MaterialSection(BaseModel):
    id: str
    title: str
    text: str


class MaterialCreate(BaseModel):
    id: str
    title: str
    raw_text: str
    sections: list[MaterialSection] = []


class MaterialOut(MaterialCreate):
    model_config = ConfigDict(from_attributes=True)


class BlockCreate(BaseModel):
    id: str
    module_title: str
    title: str
    block_type: Literal["theory", "sandbox", "practice", "simulator"]
    theory_markdown: str = ""
    sandbox_config: dict[str, Any] | None = None
    source_material_id: str | None = None
    source_section: str | None = None


class BlockOut(BlockCreate):
    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    id: str
    block_id: str
    task_type: Literal["single_choice", "sequence", "case", "oral_exam"]
    competency_id: str
    question: str
    payload: dict[str, Any] = {}
    reference_answer: dict[str, Any] = {}
    criteria: list[str] = []
    max_attempts: int = 3


class TaskPublicOut(BaseModel):
    id: str
    block_id: str
    task_type: str
    competency_id: str
    question: str
    payload: dict[str, Any]
    criteria: list[str]
    max_attempts: int

    model_config = ConfigDict(from_attributes=True)


class TaskManagerOut(TaskPublicOut):
    reference_answer: dict[str, Any]


class BlockDetailForEmployeeOut(BlockOut):
    tasks: list[TaskPublicOut] = []


class RoadmapItemIn(BaseModel):
    block_id: str
    order_index: int
    is_blocking: bool = False


class RoadmapTemplateSetIn(BaseModel):
    items: list[RoadmapItemIn]


class AssignRoadmapIn(BaseModel):
    position_id: str | None = None  # Если не указано — берётся текущая должность сотрудника


class EmployeeStepOut(BaseModel):
    step_id: int
    block_id: str
    module_title: str
    block_title: str
    block_type: str
    order_index: int
    is_blocking: bool
    status: str


class EmployeeRoadmapOut(BaseModel):
    employee_id: str
    position_id: str | None
    total_steps: int
    completed_steps: int
    progress_percent: int
    steps: list[EmployeeStepOut]