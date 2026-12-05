import uuid
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.ai.client import call_llm_json
from app.ai.schemas import (
    ChatResponseOut,
    GenerateBlocksOut,
    GeneratedBlockDraft,
    GeneratedTaskDraft,
    ProblemBlockStat,
    TrainingAnalyticsOut,
    CheckRoadmapOut
)
from app.learning.models import Attempt, LearningBlock, Material, Task, PositionRoadmapItem
from app.support.models import SupportRequest
from app.users.models import Position


# =====================================================================
# 1. ИИ-ЭКЗАМЕНАТОР (вызывается из app/learning/service.py)
# =====================================================================

def _heuristic_evaluate(task: Task, block: LearningBlock | None, user_answer: dict) -> dict:
    selected = user_answer.get("selected")
    reasoning = str(user_answer.get("text", "")).strip().lower()
    expected_selected = task.reference_answer.get("selected")

    mistakes: list[str] = []
    score = 0

    if expected_selected:
        if selected == expected_selected:
            score += 50
        else:
            mistakes.append("Выбран неподходящий вариант — сверьтесь с критериями регламента.")

    if len(reasoning) >= 20:
        score += 30
    else:
        mistakes.append("Недостаточно развёрнутая аргументация решения.")

    if any(word in reasoning for word in ("руководител", "согласован", "300")):
        score += 20
    else:
        mistakes.append("Не указан порядок согласования сделки сверх лимита.")

    passed = score >= 70
    return {
        "score": score,
        "passed": passed,
        "summary": (
            "Решение принято. Аргументация соответствует критериям регламента."
            if passed
            else "В решении есть пробелы. Повторите рекомендованный раздел и попробуйте снова."
        ),
        "mistakes": mistakes,
        "source_citation": block.source_section if block else None,
        "recommended_block_id": None if passed else task.block_id,
    }


def evaluate_open_answer(task: Task, block: LearningBlock | None, user_answer: dict) -> dict:
    system_prompt = (
        "Ты — строгий, но доброжелательный ИИ-экзаменатор системы адаптации сотрудников компании «Примконструкт». "
        "Оцени ответ новичка строго по заданным критериям и эталону. "
        "Верни ТОЛЬКО валидный JSON со следующими полями:\n"
        '{"score": int (0..100), "passed": bool (true если score >= 70), '
        '"summary": "краткий разбор 1-2 предложения", '
        '"mistakes": ["конкретная ошибка 1", ...], '
        '"source_citation": "раздел регламента для повторения или null"}'
    )
    user_prompt = (
        f"Вопрос задания: {task.question}\n"
        f"Входные данные кейса: {task.payload}\n"
        f"Критерии оценки: {task.criteria}\n"
        f"Эталонный ответ: {task.reference_answer}\n"
        f"Раздел базы знаний: {block.source_section if block else 'Не указан'}\n"
        f"Ответ сотрудника: {user_answer}"
    )

    result = call_llm_json(system_prompt, user_prompt, temperature=0.1)
    if not result or "score" not in result:
        return _heuristic_evaluate(task, block, user_answer)

    score = max(0, min(100, int(result.get("score", 0))))
    passed = bool(result.get("passed", score >= 70))

    return {
        "score": score,
        "passed": passed,
        "summary": str(result.get("summary", "Ответ проверен.")),
        "mistakes": [str(m) for m in result.get("mistakes", [])],
        "source_citation": result.get("source_citation") or (block.source_section if block else None),
        "recommended_block_id": None if passed else task.block_id,
    }


# =====================================================================
# 2. ИИ-КОМПАНЬОН (RAG по подтверждённой базе знаний)
# =====================================================================

def _build_kb_context(db: Session) -> tuple[str, list[dict]]:
    materials = db.query(Material).all()
    chunks: list[dict] = []
    lines: list[str] = []

    for mat in materials:
        if mat.sections:
            for sec in mat.sections:
                chunk = {
                    "material_title": mat.title,
                    "section_title": sec.get("title", "Основной раздел"),
                    "text": sec.get("text", ""),
                }
                chunks.append(chunk)
                lines.append(
                    f"[Документ: {chunk['material_title']} | Раздел: {chunk['section_title']}]\n{chunk['text']}"
                )
        else:
            chunk = {
                "material_title": mat.title,
                "section_title": "Полный текст",
                "text": mat.raw_text,
            }
            chunks.append(chunk)
            lines.append(f"[Документ: {mat.title}]\n{mat.raw_text}")

    return "\n\n---\n\n".join(lines), chunks


def _fallback_kb_search(question: str, chunks: list[dict]) -> ChatResponseOut:
    words = {w.strip(".,?!:;()\"'").lower() for w in question.split() if len(w) >= 4}
    best_chunk = None
    best_hits = 0

    for chunk in chunks:
        haystack = f"{chunk['section_title']} {chunk['text']}".lower()
        hits = sum(1 for w in words if w in haystack)
        if hits > best_hits:
            best_hits = hits
            best_chunk = chunk

    if best_chunk and best_hits >= 1:
        return ChatResponseOut(
            answer=f"По материалам компании: {best_chunk['text']}",
            found_in_kb=True,
            source_material=best_chunk["material_title"],
            source_section=best_chunk["section_title"],
            used_llm=False,
        )

    return ChatResponseOut(
        answer="В подтверждённых материалах компании нет точного ответа на этот вопрос. Вы можете отправить обращение наставнику.",
        found_in_kb=False,
        source_material=None,
        source_section=None,
        used_llm=False,
    )


def ask_companion(
    db: Session, employee_id: str, message: str, block_id: str | None = None
) -> ChatResponseOut:
    kb_text, chunks = _build_kb_context(db)
    if not chunks:
        return ChatResponseOut(
            answer="База знаний пока пуста. Создайте обращение наставнику.",
            found_in_kb=False,
            used_llm=False,
        )

    current_block_note = ""
    if block_id:
        block = db.get(LearningBlock, block_id)
        if block:
            current_block_note = f"\nТекущий урок сотрудника: «{block.title}» ({block.module_title})."

    system_prompt = (
        "Ты — ИИ-компаньон платформы адаптации «Среда» для компании «Примконструкт». "
        "Отвечай на вопрос новичка СТРОГО на основе предоставленных материалов базы знаний. "
        "НЕ выдумывай факты, которых нет в тексте. "
        "Если ответа в базе нет или информации недостаточно, установи found_in_kb = false и вежливо предложи "
        "передать вопрос наставнику.\n"
        "Верни ТОЛЬКО валидный JSON формата:\n"
        '{"answer": "текст ответа", "found_in_kb": true/false, '
        '"source_material": "точное название документа или null", '
        '"source_section": "точное название раздела или null"}'
    )
    user_prompt = (
        f"БАЗА ЗНАНИЙ КОМПАНИИ:\n{kb_text}\n\n"
        f"{current_block_note}\n"
        f"ВОПРОС СОТРУДНИКА: {message}"
    )

    result = call_llm_json(system_prompt, user_prompt, temperature=0.1)
    if not result or "answer" not in result:
        return _fallback_kb_search(message, chunks)

    found = bool(result.get("found_in_kb", False))
    return ChatResponseOut(
        answer=str(result["answer"]),
        found_in_kb=found,
        source_material=result.get("source_material") if found else None,
        source_section=result.get("source_section") if found else None,
        used_llm=True,
    )


# =====================================================================
# 3. ГЕНЕРАТОР УЧЕБНЫХ БЛОКОВ И ЗАДАНИЙ ИЗ РЕГЛАМЕНТА
# =====================================================================

def _fallback_generate_blocks(material: Material, max_blocks: int) -> list[GeneratedBlockDraft]:
    sections = material.sections or [
        {"title": "Основные положения", "text": material.raw_text[:800]}
    ]
    drafts: list[GeneratedBlockDraft] = []

    for idx, sec in enumerate(sections[:max_blocks], start=1):
        suffix = uuid.uuid4().hex[:6]
        sec_title = sec.get("title", f"Раздел {idx}")
        sec_text = sec.get("text", "")
        drafts.append(
            GeneratedBlockDraft(
                id=f"blk-gen-{suffix}",
                module_title=f"Модуль по документу: {material.title[:60]}",
                title=sec_title,
                block_type="theory",
                theory_markdown=f"### {sec_title}\n\n{sec_text}",
                source_section=sec_title,
                tasks=[
                    GeneratedTaskDraft(
                        id=f"task-gen-{suffix}",
                        task_type="case",
                        competency_id=f"comp_{idx}",
                        question=f"Опишите своими словами ключевые требования из раздела «{sec_title}» и как вы примените их в работе.",
                        payload={"hint": "Опирайтесь на регламент компании"},
                        reference_answer={"key_points": [sec_text[:200]]},
                        criteria=["Соответствие тексту регламента", "Полнота объяснения"],
                    )
                ],
            )
        )
    return drafts


def generate_blocks_from_material(
    db: Session, material_id: str, max_blocks: int = 3, save_to_db: bool = True
) -> GenerateBlocksOut:
    material = db.get(Material, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Материал не найден")

    system_prompt = (
        "Ты — методист-конструктор LMS. Преобразуй корпоративный документ в структурированные учебные блоки "
        "с практическими заданиями для адаптации нового сотрудника.\n"
        f"Создай до {max_blocks} блоков. Для каждого блока сделай понятный Markdown-конспект и 1 проверочное задание "
        "(типа single_choice, sequence или case).\n"
        "Верни ТОЛЬКО валидный JSON формата:\n"
        '{"blocks": [{"module_title": "...", "title": "...", "block_type": "theory|practice|simulator", '
        '"theory_markdown": "...", "source_section": "...", "tasks": ['
        '{"task_type": "single_choice|sequence|case", "competency_id": "snake_case_id", "question": "...", '
        '"payload": {"options": [{"id": "a", "text": "..."}]}, '
        '"reference_answer": {"selected": "a"}, "criteria": ["критерий 1"]}]}]}'
    )
    text_for_llm = material.raw_text[:20000]
    user_prompt = f"НАЗВАНИЕ ДОКУМЕНТА: {material.title}\n\nТЕКСТ:\n{text_for_llm}"

    result = call_llm_json(system_prompt, user_prompt, temperature=0.3)
    used_llm = False
    drafts: list[GeneratedBlockDraft] = []

    if result and isinstance(result.get("blocks"), list) and result["blocks"]:
        used_llm = True
        for raw_blk in result["blocks"][:max_blocks]:
            blk_id = f"blk-ai-{uuid.uuid4().hex[:6]}"
            parsed_tasks: list[GeneratedTaskDraft] = []
            for raw_task in raw_blk.get("tasks", []):
                t_type = raw_task.get("task_type", "case")
                if t_type not in ("single_choice", "sequence", "case"):
                    t_type = "case"
                parsed_tasks.append(
                    GeneratedTaskDraft(
                        id=f"task-ai-{uuid.uuid4().hex[:6]}",
                        task_type=t_type,
                        competency_id=str(raw_task.get("competency_id", "general")),
                        question=str(raw_task.get("question", "")),
                        payload=raw_task.get("payload") or {},
                        reference_answer=raw_task.get("reference_answer") or {},
                        criteria=[str(c) for c in raw_task.get("criteria", [])],
                    )
                )

            b_type = raw_blk.get("block_type", "theory")
            if b_type not in ("theory", "practice", "simulator"):
                b_type = "theory"

            drafts.append(
                GeneratedBlockDraft(
                    id=blk_id,
                    module_title=str(raw_blk.get("module_title", material.title)),
                    title=str(raw_blk.get("title", "Учебный блок")),
                    block_type=b_type,
                    theory_markdown=str(raw_blk.get("theory_markdown", "")),
                    source_section=raw_blk.get("source_section"),
                    tasks=parsed_tasks,
                )
            )
    else:
        drafts = _fallback_generate_blocks(material, max_blocks)

    if save_to_db:
        for blk in drafts:
            db.add(
                LearningBlock(
                    id=blk.id,
                    module_title=blk.module_title,
                    title=blk.title,
                    block_type=blk.block_type,
                    theory_markdown=blk.theory_markdown,
                    source_material_id=material.id,
                    source_section=blk.source_section,
                )
            )
            db.flush()
            for t in blk.tasks:
                db.add(
                    Task(
                        id=t.id,
                        block_id=blk.id,
                        task_type=t.task_type,
                        competency_id=t.competency_id,
                        question=t.question,
                        payload=t.payload,
                        reference_answer=t.reference_answer,
                        criteria=t.criteria,
                    )
                )
        db.commit()

    return GenerateBlocksOut(
        material_id=material.id,
        saved_to_db=save_to_db,
        used_llm=used_llm,
        blocks=drafts,
    )


# =====================================================================
# 4. ИИ-АНАЛИТИКА КАЧЕСТВА МАТЕРИАЛОВ И ОБУЧЕНИЯ
# =====================================================================

def analyze_training_quality(db: Session) -> TrainingAnalyticsOut:
    blocks = db.query(LearningBlock).all()
    tasks = db.query(Task).all()
    attempts = db.query(Attempt).all()
    tickets = db.query(SupportRequest).all()

    task_to_block = {t.id: t.block_id for t in tasks}
    fail_counts: dict[str, int] = {}
    ticket_counts: dict[str, int] = {}

    for att in attempts:
        if not att.passed:
            b_id = task_to_block.get(att.task_id)
            if b_id:
                fail_counts[b_id] = fail_counts.get(b_id, 0) + 1

    for tic in tickets:
        if tic.block_id:
            ticket_counts[tic.block_id] = ticket_counts.get(tic.block_id, 0) + 1

    problem_blocks: list[ProblemBlockStat] = []
    for blk in blocks:
        fails = fail_counts.get(blk.id, 0)
        qs = ticket_counts.get(blk.id, 0)
        if fails > 0 or qs > 0:
            problem_blocks.append(
                ProblemBlockStat(
                    block_id=blk.id,
                    block_title=blk.title,
                    failed_attempts=fails,
                    support_questions=qs,
                )
            )

    problem_blocks.sort(key=lambda x: x.failed_attempts + x.support_questions, reverse=True)
    frequent_questions = [t.question for t in tickets[:10]]
    total_failed = sum(1 for a in attempts if not a.passed)

    system_prompt = (
        "Ты — аналитик корпоративного обучения. На основе статистики ошибок новичков и их вопросов наставникам "
        "дай 2-4 конкретные рекомендации руководителю: какие разделы методичек нужно уточнить или дополнить.\n"
        'Верни ТОЛЬКО JSON: {"recommendations": ["рекомендация 1", "рекомендация 2"]}'
    )
    user_prompt = (
        f"Проблемные блоки: {[b.model_dump() for b in problem_blocks]}\n"
        f"Вопросы новичков наставникам: {frequent_questions}"
    )

    result = call_llm_json(system_prompt, user_prompt, temperature=0.3)
    if result and isinstance(result.get("recommendations"), list) and result["recommendations"]:
        recommendations = [str(r) for r in result["recommendations"]]
        used_llm = True
    else:
        used_llm = False
        recommendations = []
        if problem_blocks:
            top = problem_blocks[0]
            recommendations.append(
                f"Усильте разъяснения в блоке «{top.block_title}» "
                f"(неудачных попыток: {top.failed_attempts}, обращений к наставнику: {top.support_questions})."
            )
        if frequent_questions:
            recommendations.append(
                "Закрепите частые ответы наставников в базе знаний, чтобы сократить повторные обращения."
            )
        if not recommendations:
            recommendations.append("Критических затруднений пока не выявлено — программа адаптации сбалансирована.")

    return TrainingAnalyticsOut(
        total_attempts=len(attempts),
        failed_attempts=total_failed,
        total_support_requests=len(tickets),
        problem_blocks=problem_blocks,
        frequent_questions=frequent_questions,
        ai_recommendations=recommendations,
        used_llm=used_llm,
    )


# =====================================================================
# 5. ИИ-ПРОВЕРКА ПОЛНОТЫ МАРШРУТА ДОЛЖНОСТИ
# =====================================================================

def check_roadmap_completeness(
    db: Session, position_id: str, material_id: str | None = None
) -> CheckRoadmapOut:
    position = db.get(Position, position_id)
    if not position:
        raise HTTPException(status_code=404, detail="Должность не найдена")

    rows = (
        db.query(PositionRoadmapItem, LearningBlock)
        .join(LearningBlock, PositionRoadmapItem.block_id == LearningBlock.id)
        .filter(PositionRoadmapItem.position_id == position_id)
        .order_by(PositionRoadmapItem.order_index)
        .all()
    )
    roadmap_blocks = [blk for _, blk in rows]

    if material_id:
        mat = db.get(Material, material_id)
        if not mat:
            raise HTTPException(status_code=404, detail="Материал не найден")
        materials = [mat]
    else:
        materials = db.query(Material).all()

    all_sections: list[dict] = []
    for mat in materials:
        for sec in (mat.sections or []):
            all_sections.append(
                {
                    "material": mat.title,
                    "title": sec.get("title", "Без названия"),
                    "text": sec.get("text", "")[:400],
                }
            )

    roadmap_summary = [
        {
            "title": b.title,
            "module": b.module_title,
            "type": b.block_type,
            "source_section": b.source_section,
            "excerpt": b.theory_markdown[:300],
        }
        for b in roadmap_blocks
    ]

    system_prompt = (
        "Ты — методист-аудитор корпоративного обучения. Сравни текущий маршрут адаптации должности "
        "с разделами корпоративной базы знаний и оцени, все ли важные темы покрыты обучением.\n"
        "Верни ТОЛЬКО валидный JSON:\n"
        '{"coverage_score": int (0..100), '
        '"covered_topics": ["покрытая тема 1", ...], '
        '"missing_topics": ["пропущенная важная тема 1", ...], '
        '"recommendations": ["конкретный совет руководителю 1", ...]}'
    )
    user_prompt = (
        f"ДОЛЖНОСТЬ: {position.title} ({position.responsibilities})\n\n"
        f"РАЗДЕЛЫ БАЗЫ ЗНАНИЙ:\n{all_sections}\n\n"
        f"ТЕКУЩИЙ МАРШРУТ ОБУЧЕНИЯ:\n{roadmap_summary}"
    )

    result = call_llm_json(system_prompt, user_prompt, temperature=0.2)
    if result and "coverage_score" in result:
        return CheckRoadmapOut(
            position_id=position_id,
            coverage_score=max(0, min(100, int(result["coverage_score"]))),
            covered_topics=[str(t) for t in result.get("covered_topics", [])],
            missing_topics=[str(t) for t in result.get("missing_topics", [])],
            recommendations=[str(r) for r in result.get("recommendations", [])],
            used_llm=True,
        )

    covered_titles = {b.source_section for b in roadmap_blocks if b.source_section}
    covered = [s["title"] for s in all_sections if s["title"] in covered_titles]
    missing = [s["title"] for s in all_sections if s["title"] not in covered_titles]
    total = len(all_sections)
    score = round((len(covered) / total) * 100) if total else 100

    recs = (
        [f"Добавьте учебный блок по пропущенному разделу: «{m}»." for m in missing[:3]]
        if missing
        else ["Все разделы базы знаний отражены в маршруте адаптации."]
    )

    return CheckRoadmapOut(
        position_id=position_id,
        coverage_score=score,
        covered_topics=covered,
        missing_topics=missing,
        recommendations=recs,
        used_llm=False,
    )