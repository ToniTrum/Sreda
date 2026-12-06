from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.ai.service import evaluate_open_answer
from app.ai.models import ExamSession
from app.learning.models import Attempt, EmployeeRoadmapStep, LearningBlock, Task, PositionRoadmapItem
from app.learning.schemas import AttemptOut, CompetencyStatOut, EmployeeReportOut, EmployeeSummaryOut, ManagerOverviewOut
from app.users.models import User
from app.support.models import SupportRequest


def sync_roadmap_locks(db: Session, employee_id: str) -> None:
    steps = (
        db.query(EmployeeRoadmapStep)
        .filter(EmployeeRoadmapStep.employee_id == employee_id)
        .order_by(EmployeeRoadmapStep.order_index)
        .all()
    )

    blocked = False
    for step in steps:
        if step.status == "completed":
            continue
        if blocked:
            step.status = "locked"
        else:
            step.status = "available"
            if step.is_blocking:
                blocked = True


def check_and_complete_block(db: Session, employee_id: str, block_id: str) -> None:
    step = (
        db.query(EmployeeRoadmapStep)
        .filter(
            EmployeeRoadmapStep.employee_id == employee_id,
            EmployeeRoadmapStep.block_id == block_id,
        )
        .first()
    )
    if not step:
        return

    tasks = db.query(Task).filter(Task.block_id == block_id).all()
    if not tasks:
        step.status = "completed"
        sync_roadmap_locks(db, employee_id)
        return

    all_passed = True
    for task in tasks:
        passed_attempt = (
            db.query(Attempt)
            .filter(
                Attempt.employee_id == employee_id,
                Attempt.task_id == task.id,
                Attempt.passed.is_(True),
            )
            .first()
        )
        if not passed_attempt:
            all_passed = False
            break

    if all_passed:
        step.status = "completed"
        sync_roadmap_locks(db, employee_id)


def submit_task_attempt(
    db: Session, employee_id: str, task_id: str, user_answer: dict
) -> AttemptOut:
    employee = db.query(User).filter(User.id == employee_id).with_for_update().first()
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")

    step = (
        db.query(EmployeeRoadmapStep)
        .filter(
            EmployeeRoadmapStep.employee_id == employee_id,
            EmployeeRoadmapStep.block_id == task.block_id,
        )
        .first()
    )
    if step and step.status == "locked":
        raise HTTPException(status_code=403, detail="Блок пока заблокирован. Завершите предыдущий обязательный этап.")

    prev_attempts = (
        db.query(Attempt)
        .filter(Attempt.employee_id == employee_id, Attempt.task_id == task_id)
        .count()
    )
    if prev_attempts >= task.max_attempts:
        raise HTTPException(
            status_code=400,
            detail="Лимит попыток исчерпан. Требуется разбор с наставником или руководителем.",
        )

    block = db.get(LearningBlock, task.block_id)

    if task.task_type in ("case", "oral_exam") and not str(user_answer.get("text", "")).strip():
        raise HTTPException(422, "Напишите ответ")
    if len(str(user_answer.get("text", ""))) > 8000:
        raise HTTPException(422, "Ответ длиннее 8000 символов")

    if task.task_type in ("single_choice", "sequence"):
        is_correct = user_answer == task.reference_answer
        feedback = {
            "score": 100 if is_correct else 0,
            "passed": is_correct,
            "summary": (
                "Верно! Задание зачтено."
                if is_correct
                else "Есть ошибка. Повторите теорию из рекомендованного раздела и попробуйте снова."
            ),
            "mistakes": [] if is_correct else ["Ответ не соответствует регламенту компании."],
            "source_citation": block.source_section if block else None,
            "recommended_block_id": None if is_correct else task.block_id,
        }
    else:
        feedback = evaluate_open_answer(task=task, block=block, user_answer=user_answer)

    attempt = Attempt(
        employee_id=employee_id,
        task_id=task_id,
        attempt_number=prev_attempts + 1,
        user_answer=user_answer,
        score=feedback["score"],
        passed=feedback["passed"],
        ai_feedback=feedback,
        recommended_block_id=feedback.get("recommended_block_id"),
    )
    db.add(attempt)
    db.flush()

    if attempt.passed:
        check_and_complete_block(db, employee_id, task.block_id)

    db.commit()
    db.refresh(attempt)

    out = AttemptOut.model_validate(attempt)
    out.attempts_left = max(0, task.max_attempts - attempt.attempt_number)
    return out


def verify_attempt_by_manager(
    db: Session, attempt_id: int, score: int, passed: bool, comment: str | None
) -> AttemptOut:
    attempt = db.get(Attempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail="Попытка не найдена")

    attempt.score = score
    attempt.passed = passed
    attempt.manager_verified = True
    attempt.manager_comment = comment
    db.flush()

    task = db.get(Task, attempt.task_id)
    if task and passed:
        check_and_complete_block(db, attempt.employee_id, task.block_id)

    db.commit()
    db.refresh(attempt)

    out = AttemptOut.model_validate(attempt)
    if task:
        total_used = (
            db.query(Attempt)
            .filter(Attempt.employee_id == attempt.employee_id, Attempt.task_id == task.id)
            .count()
        )
        out.attempts_left = max(0, task.max_attempts - total_used)
    return out


def build_employee_report(db: Session, employee_id: str) -> EmployeeReportOut:
    employee = db.get(User, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    steps = (
        db.query(EmployeeRoadmapStep)
        .filter(EmployeeRoadmapStep.employee_id == employee_id)
        .all()
    )
    total_steps = len(steps)
    completed_steps = sum(1 for s in steps if s.status == "completed")
    progress = round((completed_steps / total_steps) * 100) if total_steps else 0

    block_ids = [s.block_id for s in steps]
    tasks = db.query(Task).filter(Task.block_id.in_(block_ids)).all() if block_ids else []
    task_map = {t.id: t for t in tasks}

    attempts = (
        db.query(Attempt)
        .filter(Attempt.employee_id == employee_id)
        .order_by(Attempt.created_at.desc())
        .all()
    )

    comp_data: dict[str, dict] = {}
    for task in tasks:
        comp_data.setdefault(task.competency_id, {"best_score": 0, "attempts_count": 0, "passed": False})

    failed_task_ids: set[str] = set()
    for att in attempts:
        task = task_map.get(att.task_id)
        if not task:
            continue
        entry = comp_data[task.competency_id]
        entry["attempts_count"] += 1
        entry["best_score"] = max(entry["best_score"], att.score)
        if att.passed:
            entry["passed"] = True
        else:
            failed_task_ids.add(task.id)

    competencies = []
    for comp_id, info in comp_data.items():
        if info["attempts_count"] == 0:
            status = "not_started"
        elif info["passed"] and info["best_score"] >= 70:
            status = "mastered"
        else:
            status = "needs_practice"
        competencies.append(
            CompetencyStatOut(
                competency_id=comp_id,
                best_score=info["best_score"],
                attempts_count=info["attempts_count"],
                status=status,
            )
        )

    attempt_outs = [AttemptOut.model_validate(a) for a in attempts]

    return EmployeeReportOut(
        employee_id=employee.id,
        full_name=employee.full_name,
        position_id=employee.position_id,
        readiness_verdict=employee.readiness_verdict,
        readiness_comment=employee.readiness_comment,
        progress_percent=progress,
        completed_steps=completed_steps,
        total_steps=total_steps,
        total_attempts=len(attempts),
        competencies=competencies,
        weak_tasks=sorted(failed_task_ids),
        attempts=attempt_outs,
    )


def delete_task_safely(db: Session, task_id: str) -> None:
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")

    db.query(ExamSession).filter(ExamSession.task_id == task_id).delete()
    db.query(Attempt).filter(Attempt.task_id == task_id).delete()
    db.delete(task)
    db.commit()


def delete_block_safely(db: Session, block_id: str) -> None:
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Учебный блок не найден")

    db.query(SupportRequest).filter(SupportRequest.block_id == block_id).update(
        {SupportRequest.block_id: None}
    )
    db.query(Attempt).filter(Attempt.recommended_block_id == block_id).update(
        {Attempt.recommended_block_id: None}
    )

    task_ids = [t.id for t in db.query(Task).filter(Task.block_id == block_id).all()]
    if task_ids:
        db.query(ExamSession).filter(ExamSession.task_id.in_(task_ids)).delete(
            synchronize_session=False
        )
        db.query(Attempt).filter(Attempt.task_id.in_(task_ids)).delete(
            synchronize_session=False
        )
        db.query(Task).filter(Task.id.in_(task_ids)).delete(synchronize_session=False)

    db.query(PositionRoadmapItem).filter(
        PositionRoadmapItem.block_id == block_id
    ).delete()
    db.query(EmployeeRoadmapStep).filter(
        EmployeeRoadmapStep.block_id == block_id
    ).delete()

    db.delete(block)
    db.commit()


def build_manager_overview(db: Session) -> ManagerOverviewOut:
    employees = db.query(User).filter(User.role == "employee").all()
    summaries: list[EmployeeSummaryOut] = []

    total_open_tickets = 0
    total_pending_verifications = 0

    for emp in employees:
        steps = (
            db.query(EmployeeRoadmapStep)
            .filter(EmployeeRoadmapStep.employee_id == emp.id)
            .all()
        )
        total_steps = len(steps)
        completed_steps = sum(1 for s in steps if s.status == "completed")
        progress = round((completed_steps / total_steps) * 100) if total_steps else 0

        attempts = db.query(Attempt).filter(Attempt.employee_id == emp.id).all()
        failed_attempts = sum(1 for a in attempts if not a.passed)
        unverified_attempts = sum(
            1 for a in attempts if a.passed and not a.manager_verified
        )

        open_tickets = (
            db.query(SupportRequest)
            .filter(
                SupportRequest.employee_id == emp.id,
                SupportRequest.status == "open",
            )
            .count()
        )

        needs_help = (
            open_tickets > 0
            or failed_attempts >= 2
            or emp.readiness_verdict in ("extra_practice", "mentor_needed")
        )

        total_open_tickets += open_tickets
        total_pending_verifications += unverified_attempts

        summaries.append(
            EmployeeSummaryOut(
                employee_id=emp.id,
                full_name=emp.full_name,
                position_id=emp.position_id,
                progress_percent=progress,
                completed_steps=completed_steps,
                total_steps=total_steps,
                failed_attempts=failed_attempts,
                unverified_attempts=unverified_attempts,
                open_support_requests=open_tickets,
                needs_help=needs_help,
                readiness_verdict=emp.readiness_verdict,
            )
        )

    return ManagerOverviewOut(
        total_employees=len(summaries),
        needs_help_count=sum(1 for s in summaries if s.needs_help),
        ready_count=sum(1 for s in summaries if s.readiness_verdict == "ready"),
        open_support_requests=total_open_tickets,
        pending_verifications=total_pending_verifications,
        employees=summaries,
    )