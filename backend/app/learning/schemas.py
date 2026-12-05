from typing import Any, Literal
from datetime import datetime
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

class MediaItem(BaseModel):
    type: Literal["image", "video"]
    url: str
    title: str = ""
    caption: str = ""


class BlockCreate(BaseModel):
    id: str
    module_title: str
    title: str
    block_type: Literal["theory", "sandbox", "practice", "simulator"]
    theory_markdown: str = ""
    sandbox_config: dict[str, Any] | None = None
    media_items: list[MediaItem] = []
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


class AiFeedbackOut(BaseModel):
    score: int
    passed: bool
    summary: str
    mistakes: list[str] = []
    source_citation: str | None = None
    recommended_block_id: str | None = None


class AttemptSubmitIn(BaseModel):
    employee_id: str
    # Примеры:
    # single_choice -> {"selected": "b"}
    # sequence      -> {"order": ["step_spec", "step_kp", "step_cert", "step_pay"]}
    # case          -> {"selected": "sup_b", "text": "Выбираю СеверСтрой, т.к. ..."}
    user_answer: dict[str, Any]


class AttemptOut(BaseModel):
    id: int
    employee_id: str
    task_id: str
    attempt_number: int
    user_answer: dict[str, Any]
    score: int
    passed: bool
    ai_feedback: dict[str, Any]
    recommended_block_id: str | None = None
    manager_verified: bool
    manager_comment: str | None = None
    attempts_left: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CompleteBlockIn(BaseModel):
    employee_id: str


class ManagerVerifyIn(BaseModel):
    score: int
    passed: bool
    comment: str | None = None


class CompetencyStatOut(BaseModel):
    competency_id: str
    best_score: int
    attempts_count: int
    status: Literal["not_started", "needs_practice", "mastered"]


class EmployeeReportOut(BaseModel):
    employee_id: str
    full_name: str
    position_id: str | None
    readiness_verdict: str
    readiness_comment: str | None
    progress_percent: int
    completed_steps: int
    total_steps: int
    total_attempts: int
    competencies: list[CompetencyStatOut]
    weak_tasks: list[str]
    attempts: list[AttemptOut]


class BlockUpdate(BaseModel):
    module_title: str | None = None
    title: str | None = None
    block_type: Literal["theory", "sandbox", "practice", "simulator"] | None = None
    theory_markdown: str | None = None
    sandbox_config: dict[str, Any] | None = None
    media_items: list[MediaItem] | None = None
    source_material_id: str | None = None
    source_section: str | None = None


class TaskUpdate(BaseModel):
    task_type: Literal["single_choice", "sequence", "case", "oral_exam"] | None = None
    competency_id: str | None = None
    question: str | None = None
    payload: dict[str, Any] | None = None
    reference_answer: dict[str, Any] | None = None
    criteria: list[str] | None = None
    max_attempts: int | None = None


class BlockManageOut(BlockOut):
    """Полная карточка блока для конструктора руководителя (включая эталоны заданий)."""
    tasks: list[TaskManagerOut] = []


class PositionRoadmapItemOut(BaseModel):
    block_id: str
    module_title: str
    block_title: str
    block_type: str
    order_index: int
    is_blocking: bool


class EmployeeSummaryOut(BaseModel):
    employee_id: str
    full_name: str
    position_id: str | None
    progress_percent: int
    completed_steps: int
    total_steps: int
    failed_attempts: int
    unverified_attempts: int
    open_support_requests: int
    needs_help: bool
    readiness_verdict: str


class ManagerOverviewOut(BaseModel):
    total_employees: int
    needs_help_count: int
    ready_count: int
    open_support_requests: int
    pending_verifications: int
    employees: list[EmployeeSummaryOut]