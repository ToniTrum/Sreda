import uuid
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.ai.client import call_llm_json
from app.ai.models import ExamSession
from app.ai.schemas import ExamMessage, OralExamStateOut
from app.learning.models import Attempt, EmployeeRoadmapStep, LearningBlock, Task
from app.learning.service import check_and_complete_block
from app.users.models import User


def _format_transcript(messages: list[dict]) -> str:
    lines = []
    for m in messages:
        speaker = "Экзаменатор" if m["role"] == "assistant" else "Сотрудник"
        lines.append(f"{speaker}: {m['text']}")
    return "\n".join(lines)


def start_oral_exam(
    db: Session, employee_id: str, task_id: str, max_turns: int = 3
) -> OralExamStateOut:
    if not db.get(User, employee_id):
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")
    if task.task_type != "oral_exam":
        raise HTTPException(
            status_code=400,
            detail=f"Задание '{task_id}' имеет тип '{task.task_type}', а требуется 'oral_exam'",
        )

    step = (
        db.query(EmployeeRoadmapStep)
        .filter(
            EmployeeRoadmapStep.employee_id == employee_id,
            EmployeeRoadmapStep.block_id == task.block_id,
        )
        .first()
    )
    if step and step.status == "locked":
        raise HTTPException(
            status_code=403,
            detail="Блок пока заблокирован. Завершите предыдущий обязательный этап.",
        )

    prev_attempts = (
        db.query(Attempt)
        .filter(Attempt.employee_id == employee_id, Attempt.task_id == task_id)
        .count()
    )
    if prev_attempts >= task.max_attempts:
        raise HTTPException(
            status_code=400,
            detail="Лимит попыток устного экзамена исчерпан. Обратитесь к наставнику.",
        )

    system_prompt = (
        "Ты — доброжелательный, но внимательный наставник-экзаменатор компании «Примконструкт». "
        "Начни короткий устный зачёт: поприветствуй новичка в 1 предложении и задай основной вопрос "
        "живым разговорным языком.\n"
        'Верни ТОЛЬКО JSON: {"opening_question": "..."}'
    )
    user_prompt = f"Тема/вопрос зачёта: {task.question}\nКритерии проверки: {task.criteria}"

    llm_res = call_llm_json(system_prompt, user_prompt, temperature=0.3)
    if llm_res and llm_res.get("opening_question"):
        opening = str(llm_res["opening_question"])
        used_llm = True
    else:
        opening = f"Привет! Давай проведём короткий устный зачёт. {task.question}"
        used_llm = False

    session = ExamSession(
        id=f"exam-{uuid.uuid4().hex[:8]}",
        employee_id=employee_id,
        task_id=task_id,
        status="in_progress",
        turn_count=0,
        max_turns=max(1, min(max_turns, 5)),
        messages=[{"role": "assistant", "text": opening}],
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return OralExamStateOut(
        session_id=session.id,
        employee_id=session.employee_id,
        task_id=session.task_id,
        status=session.status,
        turn_count=session.turn_count,
        max_turns=session.max_turns,
        ai_reply=opening,
        messages=[ExamMessage(**m) for m in session.messages],
        used_llm=used_llm,
    )


def submit_oral_answer(
    db: Session, session_id: str, answer_text: str
) -> OralExamStateOut:
    session = db.get(ExamSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Сессия устного экзамена не найдена")
    if session.status == "finished":
        raise HTTPException(status_code=400, detail="Эта сессия экзамена уже завершена")

    cleaned_answer = answer_text.strip()
    if not cleaned_answer:
        raise HTTPException(status_code=400, detail="Ответ не может быть пустым") 

    task = db.get(Task, session.task_id)
    block = db.get(LearningBlock, task.block_id) if task else None

    updated_messages = [*(session.messages or []), {"role": "user", "text": cleaned_answer}]
    next_turn = session.turn_count + 1
    must_finish = next_turn >= session.max_turns

    finish_rule = (
        "Это ПОСЛЕДНИЙ раунд диалога — ты ОБЯЗАН установить action='finish' и выставить итоговую оценку."
        if must_finish
        else (
            "Если сотрудник уже полно и верно раскрыл все критерии — ставь action='finish'. "
            "Если ответ поверхностный, неполный или есть сомнения — ставь action='follow_up' и задай "
            "1 конкретный наводящий или ситуативный уточняющий вопрос."
        )
    )

    system_prompt = (
        "Ты — ИИ-экзаменатор устного зачёта системы адаптации «Среда» (компания «Примконструкт»). "
        "Оцени диалог с новичком строго по критериям и эталону.\n"
        f"{finish_rule}\n"
        "Верни ТОЛЬКО валидный JSON:\n"
        '{"action": "follow_up" | "finish", '
        '"reply": "твоя устная реплика сотруднику (вопрос или итог)", '
        '"score": int (0..100, заполняется при finish, иначе null), '
        '"passed": bool (true если score >= 70, при finish, иначе null), '
        '"summary": "краткий итог для отчёта руководителя", '
        '"mistakes": ["пробел 1", ...], '
        '"study_recommendations": ["что повторить из регламента", ...]}'
    )
    user_prompt = (
        f"Основной вопрос: {task.question}\n"
        f"Критерии: {task.criteria}\n"
        f"Эталон: {task.reference_answer}\n"
        f"Раздел базы знаний: {block.source_section if block else 'Не указан'}\n"
        f"Текущий раунд: {next_turn} из {session.max_turns}\n\n"
        f"ДИАЛОГ:\n{_format_transcript(updated_messages)}"
    )

    llm_res = call_llm_json(system_prompt, user_prompt, temperature=0.2)
    used_llm = bool(llm_res and llm_res.get("reply"))

    if used_llm:
        action = "finish" if must_finish else str(llm_res.get("action", "follow_up"))
        if action not in ("follow_up", "finish"):
            action = "finish" if must_finish else "follow_up"
        ai_reply = str(llm_res["reply"])
    else:
        if not must_finish and len(cleaned_answer) < 50:
            action = "follow_up"
            ai_reply = "Можешь раскрыть ответ подробнее? На какой регламент или критерий ты опираешься?"
        else:
            action = "finish"
            ai_reply = "Спасибо за ответы! Устный зачёт завершён, результаты переданы в отчёт."

    updated_messages = [*updated_messages, {"role": "assistant", "text": ai_reply}]
    session.messages = updated_messages
    session.turn_count = next_turn

    score: int | None = None
    passed: bool | None = None
    mistakes: list[str] = []
    study_recs: list[str] = []

    if action == "finish":
        session.status = "finished"
        if used_llm and llm_res.get("score") is not None:
            score = max(0, min(100, int(llm_res["score"])))
            passed = bool(llm_res.get("passed", score >= 70))
            mistakes = [str(m) for m in llm_res.get("mistakes", [])]
            study_recs = [str(r) for r in llm_res.get("study_recommendations", [])]
            summary = str(llm_res.get("summary") or ai_reply)
        else:
            total_user_len = sum(len(m["text"]) for m in updated_messages if m["role"] == "user")
            score = 80 if total_user_len >= 60 else 45
            passed = score >= 70
            mistakes = [] if passed else ["Ответы слишком краткие, недостаточно аргументации."]
            study_recs = [] if passed else [block.source_section or "Повторите теоретический конспект."]
            summary = ai_reply

        prev_count = (
            db.query(Attempt)
            .filter(Attempt.employee_id == session.employee_id, Attempt.task_id == session.task_id)
            .count()
        )
        attempt = Attempt(
            employee_id=session.employee_id,
            task_id=session.task_id,
            attempt_number=prev_count + 1,
            user_answer={"exam_session_id": session.id, "transcript": updated_messages},
            score=score,
            passed=passed,
            ai_feedback={
                "score": score,
                "passed": passed,
                "summary": summary,
                "mistakes": mistakes,
                "study_recommendations": study_recs,
                "source_citation": block.source_section if block else None,
                "recommended_block_id": None if passed else task.block_id,
            },
            recommended_block_id=None if passed else task.block_id,
        )
        db.add(attempt)
        db.flush()

        session.attempt_id = attempt.id
        if passed:
            check_and_complete_block(db, session.employee_id, task.block_id)

    db.commit()
    db.refresh(session)

    return OralExamStateOut(
        session_id=session.id,
        employee_id=session.employee_id,
        task_id=session.task_id,
        status=session.status,
        turn_count=session.turn_count,
        max_turns=session.max_turns,
        ai_reply=ai_reply,
        messages=[ExamMessage(**m) for m in session.messages],
        score=score,
        passed=passed,
        mistakes=mistakes,
        study_recommendations=study_recs,
        attempt_id=session.attempt_id,
        used_llm=used_llm,
    )


def get_oral_exam_state(db: Session, session_id: str) -> OralExamStateOut:
    session = db.get(ExamSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Сессия устного экзамена не найдена")

    attempt = db.get(Attempt, session.attempt_id) if session.attempt_id else None
    feedback = attempt.ai_feedback if attempt else {}
    last_ai = next(
        (m["text"] for m in reversed(session.messages or []) if m["role"] == "assistant"),
        "",
    )

    return OralExamStateOut(
        session_id=session.id,
        employee_id=session.employee_id,
        task_id=session.task_id,
        status=session.status,
        turn_count=session.turn_count,
        max_turns=session.max_turns,
        ai_reply=last_ai,
        messages=[ExamMessage(**m) for m in (session.messages or [])],
        score=attempt.score if attempt else None,
        passed=attempt.passed if attempt else None,
        mistakes=feedback.get("mistakes", []),
        study_recommendations=feedback.get("study_recommendations", []),
        attempt_id=session.attempt_id,
        used_llm=True,
    )