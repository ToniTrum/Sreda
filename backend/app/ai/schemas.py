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


class ExamMessage(BaseModel):
    role: Literal["assistant", "user"]
    text: str


class OralExamStartIn(BaseModel):
    employee_id: str
    task_id: str
    max_turns: int = 3


class OralExamAnswerIn(BaseModel):
    answer_text: str


class OralExamStateOut(BaseModel):
    session_id: str
    employee_id: str
    task_id: str
    status: Literal["in_progress", "finished"]
    turn_count: int
    max_turns: int
    ai_reply: str
    messages: list[ExamMessage]
    score: int | None = None
    passed: bool | None = None
    mistakes: list[str] = []
    study_recommendations: list[str] = []
    attempt_id: int | None = None
    used_llm: bool = True


class CheckRoadmapIn(BaseModel):
    position_id: str
    material_id: str | None = None


class CheckRoadmapOut(BaseModel):
    position_id: str
    coverage_score: int  # 0..100
    covered_topics: list[str]
    missing_topics: list[str]
    recommendations: list[str]
    used_llm: bool