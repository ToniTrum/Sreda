"""Small synthetic OpenAPI examples shared with contract tests."""
source = {"material_id": "demo-guide", "chunk_id": "p1-0", "excerpt": "пять дней"}
block = dict(title="Выбор предложения", objective="Сопоставить предложения", theory="Срок — пять дней.",
             key_points=["Проверить бюджет"], competency_ids=["selection"], sources=[source])
task_request = dict(block_id="demo-budget", type="single_choice", difficulty="medium")
choice = dict(type="single_choice", title="Выбор предложения", question="Бюджет 100 тысяч, срок 5 дней. Кто подходит?",
              options=[dict(id="a", text="90 тысяч, 4 дня"), dict(id="b", text="120 тысяч, 7 дней")],
              competency_id="selection", difficulty="medium", sources=[source])
draft = dict(choice, correct_option_id="a", explanation="Первое предложение укладывается в оба ограничения.")
issued = dict(task_id="task-example", task=choice)
evaluation = dict(criteria_results=[], strengths=[], weak_topics=[], feedback="Верно.",
                  requires_human_review=False, score=100, status="correct")

# path -> (request, response)
examples = {
    "generate-blocks": (dict(material_ids=["demo-guide"], role="purchaser"), dict(blocks=[block], warnings=[])),
    "generate-route": (dict(block_ids=["demo-budget"], role="purchaser"),
                       dict(route_draft=dict(title="Закупка", role="purchaser", steps=[
                           dict(block_id="demo-budget", position=1, reason="Базовые условия", checkpoint_after=True)],
                           final_practice="Сравнить два предложения."), warnings=[])),
    "generate-task": (task_request, dict(task_draft=draft, warnings=[])),
    "assign-task": (dict(task_request, employee_id="demo-employee", task_draft=draft), issued),
    "tasks/{task_id}": (None, issued),
    "chat": (dict(message="Какой срок поставки?", block_id="demo-budget"),
             dict(answer="Пять дней.", sources=[source], insufficient_context=False, suggest_mentor=False)),
    "evaluate": (dict(task_id="task-example", attempt_id="try-1", answer="a"),
                 dict(attempt_id="try-1", evaluation=evaluation)),
    "remediate": (dict(attempt_id="try-1"), dict(explanation="Верно.", weak_topics=[], sources=[source], next_task=None)),
    "report": (dict(employee_id="demo-employee"), dict(summary="Завершено AI-попыток: 0.", observations=[],
                                                       recommendations=[], limitations=["Нет попыток."])),
    "check-route": (dict(block_ids=["demo-budget"], required_topics=["бюджет"]), dict(gaps=[], suggested_blocks=[], warnings=[])),
    "analyze-materials": (dict(material_ids=["demo-guide"]), dict(sample_size=0, findings=[], recommendations=[],
                                                                  limitations=["Малая выборка."])),
}


def openapi_example(path, status=200):
    request, response = examples[path]
    media = "application/json"
    extra = {"responses": {str(status): {"content": {media: {"example": response}}}}}
    if request is not None:
        extra["requestBody"] = {"content": {media: {"example": request}}}
    return extra
