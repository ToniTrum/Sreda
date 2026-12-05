"""Aggregate completed AI practice in SQL. Case grades are provisional."""
from sqlalchemy import case, func, select

from app.ai import schemas as s
from app.ai.context import select as select_ids
from app.ai.errors import missing
from app.ai.models import Attempt, Practice


def scoped_blocks(route_id, data):
    if route_id is None:
        return data.lessons.keys()
    if route_id in data.routes:
        return data.routes[route_id]
    raise missing()


def counts(block_ids):
    wrong = Attempt.result["status"].as_string() == "incorrect"
    return (select(Practice.block_id, Attempt.owner, func.count().label("attempts"),
                   func.sum(case((wrong, 1), else_=0)).label("errors"))
            .join_from(Attempt, Practice, Attempt.task_id == Practice.id)
            .where(Practice.block_id.in_(block_ids)).group_by(Practice.block_id, Attempt.owner))


def route_history(req, data, db):
    if req.employee_id is None:
        return []
    if req.employee_id not in data.assignments:
        raise missing()
    keys = set(req.block_ids).intersection(data.assignments[req.employee_id])
    rows = db.execute(counts(keys).where(Attempt.owner == req.employee_id))
    return [dict(block_id=key, attempts=total, incorrect=errors) for key, _, total, errors in rows]


def report(req, data, db):
    if req.employee_id not in data.assignments:
        raise missing()
    block_ids = set(data.assignments[req.employee_id]) & set(scoped_blocks(req.route_id, data))
    rows = db.execute(counts(block_ids).where(Attempt.owner == req.employee_id)).all()
    observations = []
    if rows:
        score = Attempt.result["score"].as_integer()
        status = Attempt.result["status"].as_string()
        closed = db.execute(select(func.avg(score), func.count()).join_from(Attempt, Practice)
                            .where(Attempt.owner == req.employee_id, Practice.block_id.in_(block_ids),
                                   status.in_(["correct", "incorrect"]))).one()
        if closed[1]:
            observations.append(s.Observation(fact=f"Средний балл закрытых заданий: {closed[0]:.1f} из 100.",
                                             metric_refs=["closed_score_mean", "closed_count"]))
        observations.append(s.Observation(fact=f"Есть попытки по блокам: {len(rows)} из {len(block_ids)}.",
                                         metric_refs=["attempted_blocks", "assigned_blocks"]))
    actions = []
    for key, _, total, errors in rows:
        lesson = data.lessons[key]
        observations.append(s.Observation(fact=f"{lesson.title}. Попыток: {total}. Ошибок в закрытых заданиях: {errors}.",
                                          metric_refs=[key, "attempt_count", "incorrect_count"]))
        if errors:
            actions.append(s.Recommendation(action=f"Повторить блок «{lesson.title}».",
                          reason=f"Зафиксировано ошибок: {errors}.", priority="medium",
                          competency_id=lesson.competencies[0] if len(lesson.competencies) == 1 else None))
    return s.Report(summary=f"Завершено AI-попыток: {sum(r.attempts for r in rows)}.",
                    observations=observations, recommendations=actions,
                    limitations=["Учтены только AI-попытки. Кейсы требуют проверки руководителя."] if rows else ["Нет завершённых AI-попыток."])


def analyze(req, data, db):
    materials = select_ids(data.materials, req.material_ids)
    keys = [k for k in scoped_blocks(req.route_id, data) if data.lessons[k].material in materials]
    by_person = counts(keys).subquery()
    rows = db.execute(select(by_person.c.block_id, func.count(),
                      func.sum(case((by_person.c.errors > 0, 1), else_=0))).group_by(by_person.c.block_id))
    findings = []
    for key, sample, errors in rows:
        if errors >= 2:
            lesson = data.lessons[key]
            findings.append(s.Finding(material_id=lesson.material, topic=lesson.title,
                            metric_refs=[key, "incorrect_employee_count"], sample_size=sample,
                            employees_with_errors=errors, possible_explanations=["Условие задания могло быть неоднозначным."],
                            suggested_changes=["Проверить формулировку задания и добавить разобранный пример."]))
    sample = db.scalar(select(func.count(func.distinct(by_person.c.owner))))
    return s.Analysis(sample_size=sample, findings=findings, recommendations=["Проверить примеры вручную."] if findings else [],
                      limitations=["Демо-выборка мала. Ошибки нескольких сотрудников не устанавливают причину."])
