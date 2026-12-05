from dataclasses import asdict
from itertools import islice
import random
import re

from app.ai import schemas as s
from app.ai.context import chunks, context_rows, select, valid_sources
from app.ai.errors import error, invalid_output, missing

from app.learning.models import LearningBlock, Task


def source_context(materials, limit=24):
    selected = list(islice(chunks(materials), limit + 1))
    return dict(selected[:limit]), len(selected) > limit


def blocks(req, data, llm):
    if req.role not in data.positions:
        raise missing()
    materials = select(data.materials, req.material_ids)
    if any(not body.strip() for body in materials.values()):
        raise error(422, "AI_EMPTY_MATERIAL", "Материал пуст.")
    context, clipped = source_context(materials)
    competencies = sorted({c for b in data.lessons.values() for c in b.competencies})
    result = llm.generate("blocks", dict(role=data.positions[req.role].model_dump(), max_blocks=req.max_blocks,
                          competency_ids=competencies, materials=context_rows(context)), s.Blocks)
    if len(result.blocks) > req.max_blocks:
        raise invalid_output()
    used = set()
    for block in result.blocks:
        if not valid_sources(block.sources, context) or set(block.competency_ids) - set(competencies):
            raise invalid_output()
        used.update((src.material_id, src.chunk_id) for src in block.sources)
    if clipped or used != context.keys():
        result.warnings = ["Источники покрывают только часть материала.", *result.warnings[:31]]
    return result


def check_route(req, data):
    lessons = select(data.lessons, req.block_ids)
    covered = {t.casefold() for b in lessons.values() for t in b.topics}
    gaps = []
    for topic in dict.fromkeys(req.required_topics):
        if topic.casefold() in covered:
            continue
        suggestion = next((k for k, b in data.lessons.items() if topic.casefold() in
                           {t.casefold() for t in b.topics}), None)
        gaps.append(s.Gap(topic=topic, severity="required" if suggestion else "possible",
                          reason="Обязательная тема отсутствует в метках выбранных блоков.",
                          evidence="Сопоставление явного требования с каталогом тем.",
                          suggested_block_id=suggestion))
    return s.Check(gaps=gaps, warnings=["Проверка по меткам тем. Синонимы требуют проверки редактора."],
                   suggested_blocks=list(dict.fromkeys(g.suggested_block_id for g in gaps if g.suggested_block_id)))


def route(req, data, llm, history):
    if req.role not in data.positions:
        raise missing()
    lessons = select(data.lessons, req.block_ids)
    remaining = set(lessons)
    while remaining:
        ready = {k for k in remaining if set(lessons[k].prerequisites) <= (lessons.keys() - remaining)}
        if not ready:
            raise error(422, "AI_PREREQUISITES", "Отсутствует предпосылка или обнаружен цикл.")
        remaining -= ready
    result = llm.generate("route", dict(**req.model_dump(exclude={"employee_id"}), history=history, position=data.positions[req.role].model_dump(), blocks={k: asdict(b) for k,b in lessons.items()}), s.RouteOut)
    draft = result.route_draft
    seen = set()
    for n, step in enumerate(draft.steps, 1):
        if (step.block_id not in lessons or step.block_id in seen or step.position != n
                or set(lessons[step.block_id].prerequisites) - seen):
            raise invalid_output()
        seen.add(step.block_id)
    if seen != lessons.keys() or draft.role != req.role:
        raise invalid_output()
    gaps = check_route(req, data).gaps
    result.warnings = ([f"Проверьте покрытие темы «{g.topic}»." for g in gaps] + result.warnings)[:32]
    return result


def task_context(req, data):
    lesson = select(data.lessons, [req.block_id])[req.block_id]
    if req.competency_id and req.competency_id not in lesson.competencies:
        raise error(422, "AI_COMPETENCY", "Компетенция отсутствует в блоке.")
    context, _ = source_context(select(data.materials, [lesson.material]))
    if not context:
        raise error(422, "AI_EMPTY_MATERIAL", "Материал пуст.")
    return lesson, context


def matches(task, req, lesson, context):
    return (task.type == req.type and task.difficulty == req.difficulty
            and task.competency_id in lesson.competencies
            and req.competency_id in (None, task.competency_id) and valid_sources(task.sources, context))


def generate_task(req, data, llm, previous=None):
    lesson, context = task_context(req, data)
    inputs = dict(**req.model_dump(), lesson=asdict(lesson), materials=context_rows(context))
    if previous:
        inputs["previous"] = previous
    draft = llm.generate("repeat" if previous else "task", inputs, s.RepeatDraft if previous else s.Draft)
    task = draft.task_draft
    if not matches(task, req, lesson, context):
        raise invalid_output()
    if previous:
        old = previous["task"]
        comparison = {"single_choice": "options", "sequence": "items", "case": "scenario"}[task.type]
        new_data = task.model_dump()
        def normalize(content):
            if isinstance(content, list):
                return sorted(v["text"].strip().casefold() for v in content)
            return content.strip().casefold()
        if (normalize(old["question"]) == normalize(task.question)
                or normalize(old[comparison]) == normalize(new_data[comparison])):
            raise invalid_output()
    if isinstance(task, s.SequenceKey):
        random.SystemRandom().shuffle(task.items)
        if [item.id for item in task.items] == task.correct_order:
            task.items = task.items[1:] + task.items[:1]
    return draft


def chat(req, owner, data, llm):
    assigned = select(data.lessons, data.assignments.get(owner, ()))
    if req.block_id and req.block_id not in assigned:
        raise missing()
    current = assigned[req.block_id].material if req.block_id else None
    materials = {b.material: data.materials[b.material] for b in assigned.values()}
    words = set(re.findall(r"\w{3,}", req.message.casefold()))
    ranked = []
    for key, body in chunks(materials):
        relevance = sum(w in body.casefold() for w in words)
        if relevance or current == key[0]:
            ranked.append(((current == key[0], relevance), key, body))
    context = {k: v for _, k, v in sorted(ranked, reverse=True)[:8]}
    fallback = s.Chat(answer="В доступных материалах недостаточно сведений. Уточните вопрос у наставника.",
                      sources=[], insufficient_context=True, suggest_mentor=True)
    if not context:
        return fallback
    result = llm.generate("chat", dict(message=req.message, materials=context_rows(context)), s.Chat)
    if not valid_sources(result.sources, context):
        raise invalid_output()
    return fallback if result.insufficient_context or not result.sources else result


def evaluate_open_answer(task: Task, block: LearningBlock | None, user_answer: dict) -> dict:
    """
    Временная оценка развёрнутых кейсов и устных ответов.
    Участник №2 заменит тело этой функции на вызов LLM с сохранением формата возврата.
    """
    selected = user_answer.get("selected")
    reasoning = str(user_answer.get("text", "")).strip().lower()
    expected_selected = task.reference_answer.get("selected")

    mistakes: list[str] = []
    score = 0

    if expected_selected:
        if selected == expected_selected:
            score += 50
        else:
            mistakes.append("Выбран неподходящий вариант — проверьте требования по срокам, покрытию и сертификатам.")

    # Проверяем наличие базовой аргументации
    if len(reasoning) >= 20:
        score += 30
    else:
        mistakes.append("Недостаточно развёрнутая аргументация решения.")

    # Для кейса закупок проверяем упоминание согласования / руководителя
    if any(word in reasoning for word in ("руководител", "согласован", "300")):
        score += 20
    else:
        mistakes.append("Не указан порядок согласования сделки сверх лимита.")

    passed = score >= 70
    source_citation = block.source_section if block else None

    return {
        "score": score,
        "passed": passed,
        "summary": (
            "Решение принято. Аргументация соответствует критериям регламента."
            if passed
            else "В решении есть пробелы. Повторите рекомендованный раздел и попробуйте снова."
        ),
        "mistakes": mistakes,
        "source_citation": source_citation,
        "recommended_block_id": None if passed else task.block_id,
    }
