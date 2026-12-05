from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai import analytics, practice, schemas as s, service
from app.ai.context import Catalog, catalog, editor, employee
from app.ai.examples import openapi_example
from app.ai.provider import Provider, provider
from app.core.database import get_db

router = APIRouter(prefix="/ai", tags=["AI"])


@router.get("/ping", response_model=dict[str, str])
def ping_ai():
    """Проверить наличие модуля."""
    return {"module": "ai", "status": "ready"}


Data = Annotated[Catalog, Depends(catalog)]
LLM = Annotated[Provider, Depends(provider)]
DB = Annotated[Session, Depends(get_db)]
Employee = Annotated[str, Depends(employee)]
editor_only = [Depends(editor)]


@router.post("/generate-blocks", response_model=s.Blocks, dependencies=editor_only,
             openapi_extra=openapi_example("generate-blocks"))
def generate_blocks(req: s.BlocksIn, data: Data, llm: LLM):
    """Подготовить черновики уроков с проверенными ссылками на разрешённый материал."""
    return service.blocks(req, data, llm)


@router.post("/generate-route", response_model=s.RouteOut, dependencies=editor_only,
             openapi_extra=openapi_example("generate-route"))
def generate_route(req: s.RouteIn, data: Data, llm: LLM, db: DB):
    """Предложить порядок существующих блоков и контрольные точки."""
    return service.route(req, data, llm, analytics.route_history(req, data, db))


@router.post("/generate-task", response_model=s.Draft, dependencies=editor_only,
             openapi_extra=openapi_example("generate-task"))
def generate_task(req: s.TaskIn, data: Data, llm: LLM):
    """Создать приватный черновик редактора с эталоном."""
    return service.generate_task(req, data, llm)


@router.post("/assign-task", response_model=s.Issued, dependencies=editor_only, status_code=201,
             openapi_extra=openapi_example("assign-task", 201))
def assign_task(req: s.Assign, data: Data, db: DB):
    """Принять черновик и сохранить проверочный ключ для сотрудника."""
    return practice.assign(req, data, db)


@router.get("/tasks/{task_id}", response_model=s.Issued,
             openapi_extra=openapi_example("tasks/{task_id}"))
def get_task(task_id: s.Id, owner: Employee, data: Data, db: DB):
    """Получить публичное представление своего задания."""
    return practice.issued(practice.owned(task_id, owner, data, db))


@router.post("/chat", response_model=s.Chat,
             openapi_extra=openapi_example("chat"))
def chat(req: s.ChatIn, owner: Employee, data: Data, llm: LLM):
    """Объяснить материал назначенных уроков или предложить обращение к наставнику."""
    return service.chat(req, owner, data, llm)


@router.post("/evaluate", response_model=s.Evaluated,
             openapi_extra=openapi_example("evaluate"))
def evaluate(req: s.Evaluate, owner: Employee, data: Data, db: DB, llm: LLM):
    """Проверить ответ и записать попытку. Повтор с тем же содержимым идемпотентен."""
    return practice.evaluate(req, owner, data, db, llm)


@router.post("/remediate", response_model=s.Remediation,
             openapi_extra=openapi_example("remediate"))
def remediate(req: s.AttemptIn, owner: Employee, data: Data, db: DB, llm: LLM):
    """Объяснить ошибку и выдать сохранённое повторное упражнение."""
    return practice.remediate(req, owner, data, db, llm)


@router.post("/report", response_model=s.Report, dependencies=editor_only,
             openapi_extra=openapi_example("report"))
def report(req: s.ReportIn, data: Data, db: DB):
    """Подготовить рекомендации по фактическим результатам AI-практики."""
    return analytics.report(req, data, db)


@router.post("/check-route", response_model=s.Check, dependencies=editor_only,
             openapi_extra=openapi_example("check-route"))
def check_route(req: s.CheckIn, data: Data):
    """Сопоставить обязательные темы с метками блоков черновика."""
    return service.check_route(req, data)


@router.post("/analyze-materials", response_model=s.Analysis, dependencies=editor_only,
             openapi_extra=openapi_example("analyze-materials"))
def analyze_materials(req: s.AnalyzeIn, data: Data, db: DB):
    """Найти общие затруднения нескольких сотрудников по блокам материалов."""
    return analytics.analyze(req, data, db)
