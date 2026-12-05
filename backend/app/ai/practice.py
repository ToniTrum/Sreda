from uuid import uuid4

from pydantic import TypeAdapter
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.ai import schemas as s
from app.ai.errors import error, invalid_output, missing
from app.ai.models import Attempt, Practice
from app.ai.service import generate_task, matches, task_context

private_schema = TypeAdapter(s.Private)


def public(task):
    model = {"single_choice": s.Choice, "sequence": s.Sequence, "case": s.Case}[task.type]
    return model.model_validate(task.model_dump(include=set(model.model_fields)))


def issued(row):
    return s.Issued(task_id=row.id, task=public(private_schema.validate_python(row.body)))


def new_task(owner, block_id, task, repeat_of=None):
    return Practice(id=uuid4().hex, owner=owner, block_id=block_id, body=task.model_dump(), repeat_of=repeat_of)


def assign(req, data, db):
    if req.block_id not in data.assignments.get(req.employee_id, ()):
        raise missing()
    lesson, context = task_context(req, data)
    task = req.task_draft
    if not matches(task, req, lesson, context):
        raise error(422, "AI_INVALID_DRAFT", "Задание не соответствует блоку или источникам.")
    if isinstance(task, s.SequenceKey) and [item.id for item in task.items] == task.correct_order:
        task.items = task.items[1:] + task.items[:1]
    row = new_task(req.employee_id, req.block_id, task)
    db.add(row)
    db.commit()
    return issued(row)


def owned(task_id, owner, data, db):
    row = db.get(Practice, task_id)
    if not row or row.owner != owner or row.block_id not in data.assignments.get(owner, ()):
        raise missing()
    return row


def grade(task, answer, llm):
    bad = error(422, "AI_INVALID_ANSWER", "Формат ответа не соответствует заданию.")
    if isinstance(task, s.CaseKey):
        if not isinstance(answer, str):
            raise bad
        assessment = llm.generate("case", dict(task=task.model_dump(), answer=answer), s.Assessment)
        maximum = {r.id: r.max_points for r in task.rubric}
        marks = assessment.criteria_results
        if (len(marks) != len(maximum) or {m.criterion_id for m in marks} != maximum.keys()
                or any(m.awarded_points > maximum[m.criterion_id] or
                       (m.evidence_from_answer and m.evidence_from_answer not in answer) for m in marks)):
            raise invalid_output()
        awarded = sum(m.awarded_points for m in marks)
        possible = sum(maximum.values())
        score = 100 if awarded == possible else min(99, round(100 * awarded / possible))
        assessment.requires_human_review = True
        return s.Evaluation(**assessment.model_dump(), score=score, status="pending_review")
    if isinstance(task, s.ChoiceKey):
        if not isinstance(answer, str) or answer not in {opt.id for opt in task.options}:
            raise bad
        correct = answer == task.correct_option_id
    else:
        if not isinstance(answer, list) or len(answer) != len(task.items) or set(answer) != set(task.correct_order):
            raise bad
        correct = answer == task.correct_order
    return s.Evaluation(score=100 if correct else 0, status="correct" if correct else "incorrect",
                        strengths=[], weak_topics=[] if correct else [task.competency_id],
                        feedback="Верно." if correct else "Перечитайте условия и сопоставьте их с правилом урока.",
                        criteria_results=[], requires_human_review=False)


def existing(req, owner, db):
    attempt = db.scalar(select(Attempt).where(Attempt.owner == owner, Attempt.id == req.attempt_id))
    if attempt and attempt.task_id == req.task_id and attempt.answer == req.answer:
        return s.Evaluated(attempt_id=attempt.id, evaluation=attempt.result)
    if attempt or db.get(Attempt, req.task_id):
        raise error(409, "AI_ATTEMPT_CONFLICT", "Задание уже проверено или идентификатор попытки занят.")


def evaluate(req, owner, data, db, llm):
    row = owned(req.task_id, owner, data, db)
    prior = existing(req, owner, db)
    if prior:
        return prior
    result = grade(private_schema.validate_python(row.body), req.answer, llm)
    db.add(Attempt(id=req.attempt_id, owner=owner, task_id=row.id, answer=req.answer, result=result.model_dump()))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        prior = existing(req, owner, db)
        if prior:
            return prior
        raise
    return s.Evaluated(attempt_id=req.attempt_id, evaluation=result)


def remediate(req, owner, data, db, llm):
    attempt = db.scalar(select(Attempt).where(Attempt.owner == owner, Attempt.id == req.attempt_id))
    if attempt is None:
        raise missing()
    row = owned(attempt.task_id, owner, data, db)
    task = private_schema.validate_python(row.body)
    result = s.Evaluation.model_validate(attempt.result)
    explanation = result.feedback
    weak_topics = result.weak_topics
    following = None
    if result.score < 100:
        query = select(Practice).where(Practice.repeat_of == row.id)
        repeat = db.scalar(query)
        if not repeat:
            request = s.TaskIn(block_id=row.block_id, type=task.type, difficulty=task.difficulty,
                               competency_id=task.competency_id)
            draft = generate_task(request, data, llm, dict(task=public(task).model_dump(),
                                  answer=attempt.answer, feedback=result.feedback))
            repeat = new_task(owner, row.block_id, draft.task_draft, row.id)
            repeat.guidance = dict(explanation=draft.explanation, weak_topics=draft.weak_topics)
            db.add(repeat)
            try:
                db.commit()
            except IntegrityError:
                db.rollback()
                repeat = db.scalar(query)
                if repeat is None:
                    raise
        following = issued(repeat)
        explanation = repeat.guidance["explanation"]
        weak_topics = repeat.guidance["weak_topics"]
    return s.Remediation(explanation=explanation, weak_topics=weak_topics, sources=task.sources, next_task=following)
