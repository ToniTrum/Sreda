from app.learning.models import LearningBlock, Task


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