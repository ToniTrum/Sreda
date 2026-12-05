"""Wire contracts for the AI router and the provider."""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Id = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
Ids = Annotated[list[Id], Field(min_length=1, max_length=24)]
Topics = Annotated[list[Id], Field(max_length=32)]
Notes = Annotated[list[Text], Field(max_length=32)]
Kind = Literal["single_choice", "sequence", "case"]
Difficulty = Literal["easy", "medium", "hard"]


class DTO(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Source(DTO):
    material_id: Id
    chunk_id: Id
    excerpt: Annotated[str, StringConstraints(min_length=1, max_length=240)] | None = None


Sources = Annotated[list[Source], Field(min_length=1, max_length=12)]


class BlocksIn(DTO):
    material_ids: Ids
    role: Id
    max_blocks: int = Field(default=4, ge=1, le=12)


class Block(DTO):
    title: Text
    objective: Text
    theory: Text
    key_points: Annotated[list[Text], Field(min_length=1, max_length=12)]
    competency_ids: Ids
    sources: Sources
    suggested_task_types: list[Kind] = Field(default_factory=list, max_length=3)


class Blocks(DTO):
    blocks: Annotated[list[Block], Field(min_length=1, max_length=12)]
    warnings: Notes = Field(default_factory=list)


class RouteIn(DTO):
    employee_id: Id | None = None
    block_ids: Ids
    role: Id
    required_topics: Topics = Field(default_factory=list)


class Step(DTO):
    block_id: Id
    position: int = Field(ge=1)
    reason: Text
    checkpoint_after: bool


class Route(DTO):
    title: Text
    role: Id
    steps: Annotated[list[Step], Field(min_length=1, max_length=24)]
    final_practice: Text


class RouteOut(DTO):
    route_draft: Route
    warnings: Notes = Field(default_factory=list)


class TaskIn(DTO):
    block_id: Id
    type: Kind
    difficulty: Difficulty = "medium"
    competency_id: Id | None = None


class Option(DTO):
    id: Id
    text: Text


Options = Annotated[list[Option], Field(min_length=2, max_length=6)]


class TaskBase(DTO):
    title: Text
    question: Text
    competency_id: Id
    difficulty: Difficulty
    sources: Sources


class Choice(TaskBase):
    type: Literal["single_choice"]
    options: Options


class Sequence(TaskBase):
    type: Literal["sequence"]
    items: Options


class Case(TaskBase):
    type: Literal["case"]
    scenario: Text


class ChoiceKey(Choice):
    correct_option_id: Id
    explanation: Text

    @model_validator(mode="after")
    def valid_options(self):
        ids = unique_options(self.options)
        if self.correct_option_id not in ids:
            raise ValueError("Unknown option")
        return self


def unique_options(options):
    ids = {v.id for v in options}
    if len(ids) != len(options) or len({v.text.casefold() for v in options}) != len(ids):
        raise ValueError("Repeated option")
    return ids


class SequenceKey(Sequence):
    correct_order: Ids

    @model_validator(mode="after")
    def valid_order(self):
        ids = unique_options(self.items)
        if len(self.correct_order) != len(ids) or set(self.correct_order) != ids:
            raise ValueError("Invalid permutation")
        return self


class Criterion(DTO):
    id: Id
    description: Text
    max_points: int = Field(ge=1, le=100)


class CaseKey(Case):
    rubric: Annotated[list[Criterion], Field(min_length=1, max_length=12)]
    expected_arguments: Annotated[list[Text], Field(min_length=1, max_length=12)]

    @model_validator(mode="after")
    def distinct_criteria(self):
        if len({c.id for c in self.rubric}) != len(self.rubric):
            raise ValueError("Repeated criterion")
        return self


Private = Annotated[ChoiceKey | SequenceKey | CaseKey, Field(discriminator="type")]
Public = Annotated[Choice | Sequence | Case, Field(discriminator="type")]


class Draft(DTO):
    task_draft: Private
    warnings: Notes = Field(default_factory=list)


class RepeatDraft(Draft):
    explanation: Text
    weak_topics: Ids


class Assign(TaskIn):
    employee_id: Id
    task_draft: Private


class Issued(DTO):
    task_id: Id
    task: Public


class ChatIn(DTO):
    message: Text
    block_id: Id | None = None


class Chat(DTO):
    answer: Text
    sources: list[Source] = Field(max_length=12)
    insufficient_context: bool
    suggest_mentor: bool


class Evaluate(DTO):
    task_id: Id
    attempt_id: Id
    answer: Text | Ids


class Mark(DTO):
    criterion_id: Id
    awarded_points: int = Field(ge=0, le=100)
    feedback: Text
    evidence_from_answer: Text | None = None


class Assessment(DTO):
    criteria_results: list[Mark] = Field(max_length=12)
    strengths: Notes
    weak_topics: Topics
    feedback: Text
    requires_human_review: bool


class Evaluation(Assessment):
    score: int = Field(ge=0, le=100)
    status: Literal["correct", "incorrect", "pending_review"]


class Evaluated(DTO):
    attempt_id: Id
    evaluation: Evaluation


class AttemptIn(DTO):
    attempt_id: Id


class Remediation(DTO):
    explanation: Text
    weak_topics: Topics
    sources: Sources
    next_task: Issued | None


class ReportIn(DTO):
    employee_id: Id
    route_id: Id | None = None


class Observation(DTO):
    fact: Text
    metric_refs: Ids


class Recommendation(DTO):
    action: Text
    reason: Text
    competency_id: Id | None = None
    priority: Literal["medium", "high"]


class Report(DTO):
    summary: Text
    observations: list[Observation]
    recommendations: list[Recommendation]
    limitations: Notes


class CheckIn(DTO):
    block_ids: Ids
    required_topics: Topics


class Gap(DTO):
    topic: Id
    severity: Literal["required", "possible"]
    reason: Text
    evidence: Text
    suggested_block_id: Id | None = None


class Check(DTO):
    gaps: list[Gap]
    warnings: Notes
    suggested_blocks: list[Id]


class AnalyzeIn(DTO):
    material_ids: Ids
    route_id: Id | None = None


class Finding(DTO):
    material_id: Id
    topic: Id
    metric_refs: Ids
    sample_size: int
    employees_with_errors: int
    possible_explanations: Notes
    suggested_changes: Notes


class Analysis(DTO):
    sample_size: int = Field(ge=0)
    findings: list[Finding]
    recommendations: Notes
    limitations: Notes
