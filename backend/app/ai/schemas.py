from typing import Any, Literal
from pydantic import BaseModel


class ChatRequestIn(BaseModel):
    employee_id: str
    message: str
    block_id: str | None = None


class ChatResponseOut(BaseModel):
    answer: str
    found_in_kb: bool
    source_material: str | None = None
    source_section: str | None = None
    used_llm: bool = True


class GenerateBlocksIn(BaseModel):
    material_id: str
    max_blocks: int = 3
    save_to_db: bool = True


class GeneratedTaskDraft(BaseModel):
    id: str
    task_type: Literal["single_choice", "sequence", "case"]
    competency_id: str
    question: str
    payload: dict[str, Any]
    reference_answer: dict[str, Any]
    criteria: list[str] = []


class GeneratedBlockDraft(BaseModel):
    id: str
    module_title: str
    title: str
    block_type: Literal["theory", "practice", "simulator"]
    theory_markdown: str
    source_section: str | None = None
    tasks: list[GeneratedTaskDraft] = []


class GenerateBlocksOut(BaseModel):
    material_id: str
    saved_to_db: bool
    used_llm: bool
    blocks: list[GeneratedBlockDraft]


class ProblemBlockStat(BaseModel):
    block_id: str
    block_title: str
    failed_attempts: int
    support_questions: int


class TrainingAnalyticsOut(BaseModel):
    total_attempts: int
    failed_attempts: int
    total_support_requests: int
    problem_blocks: list[ProblemBlockStat]
    frequent_questions: list[str]
    ai_recommendations: list[str]
    used_llm: bool