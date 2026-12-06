from typing import Any, Literal
from pydantic import BaseModel, Field, model_validator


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
    max_blocks: int = Field(default=3, ge=1, le=8)
    save_to_db: bool = False
    instructions: str = Field(default="", max_length=2000)


class GeneratedTaskDraft(BaseModel):
    id: str = Field(min_length=1, max_length=50)
    task_type: Literal["single_choice", "sequence", "case", "oral_exam"]
    competency_id: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1, max_length=8000)
    payload: dict[str, Any]
    reference_answer: dict[str, Any]
    criteria: list[str] = []


    @model_validator(mode="after")
    def validate_template(self):
        if not self.question.strip() or not self.criteria or any(not c.strip() for c in self.criteria):
            raise ValueError("У задания нужны вопрос и критерии")
        choice = self.task_type == "single_choice" or (self.task_type == "case" and "options" in self.payload)
        if choice or self.task_type == "sequence":
            values = self.payload.get("options" if choice else "items")
            if not isinstance(values, list) or not 2 <= len(values) <= 12:
                raise ValueError("Нужно от 2 до 12 вариантов или шагов")
            if any(not isinstance(v, dict) or not isinstance(v.get("id"), str) or not v["id"].strip() or not isinstance(v.get("text"), str) or not v["text"].strip() for v in values):
                raise ValueError("У каждого варианта нужны id и text")
            ids = [v["id"] for v in values]
            if len(set(ids)) != len(ids):
                raise ValueError("ID вариантов должны быть уникальны")
            if choice and self.reference_answer.get("selected") not in ids:
                raise ValueError("Правильный вариант отсутствует")
            if not choice:
                order = self.reference_answer.get("order")
                if not isinstance(order, list) or len(order) != len(ids) or any(not isinstance(v, str) for v in order) or set(order) != set(ids):
                    raise ValueError("Эталон порядка должен содержать все шаги ровно один раз")
        else:
            points = self.reference_answer.get("key_points")
            if not isinstance(points, list) or not points or any(not isinstance(p, str) or not p.strip() for p in points):
                raise ValueError("Для открытого ответа нужны key_points")
        allowed_payload = {"options", "hint"} if choice else {"items", "hint"} if self.task_type == "sequence" else {"hint"}
        allowed_reference = {"selected"} if choice else {"order"} if self.task_type == "sequence" else {"key_points"}
        if set(self.payload) - allowed_payload or set(self.reference_answer) != allowed_reference:
            raise ValueError("Данные задания не соответствуют шаблону")
        if (choice or self.task_type == "sequence") and any(set(v) != {"id", "text"} for v in values):
            raise ValueError("Варианты содержат только id и text, без признака правильности")
        return self


class GeneratedBlockDraft(BaseModel):
    id: str = Field(min_length=1, max_length=50)
    module_title: str = Field(min_length=1, max_length=200)
    title: str = Field(min_length=1, max_length=200)
    block_type: Literal["theory", "practice", "simulator"]
    theory_markdown: str = Field(min_length=1, max_length=60000)
    source_section: str | None = Field(default=None, max_length=255)
    tasks: list[GeneratedTaskDraft] = Field(min_length=1, max_length=12)


    @model_validator(mode="after")
    def meaningful_content(self):
        if not self.module_title.strip() or not self.title.strip() or not self.theory_markdown.strip():
            raise ValueError("Название модуля, блока и конспект не могут быть пустыми")
        return self


class GenerateBlocksOut(BaseModel):
    material_id: str
    saved_to_db: bool
    used_llm: bool
    blocks: list[GeneratedBlockDraft]


class PublishBlocksIn(BaseModel):
    material_id: str
    blocks: list[GeneratedBlockDraft] = Field(min_length=1, max_length=8)

    @model_validator(mode="after")
    def unique_ids(self):
        ids = [b.id for b in self.blocks] + [t.id for b in self.blocks for t in b.tasks]
        if len(set(ids)) != len(ids):
            raise ValueError("ID блоков и заданий должны быть уникальны")
        return self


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
    max_turns: int = Field(default=3, ge=1, le=5)


class OralExamAnswerIn(BaseModel):
    answer_text: str = Field(min_length=1, max_length=8000)
    expected_turn: int | None = Field(default=None, ge=0, le=4)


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