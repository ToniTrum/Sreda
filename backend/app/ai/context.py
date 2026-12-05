"""Explicit synthetic integration fixture until learning/auth repositories exist."""
from dataclasses import dataclass
import re
from typing import Annotated, Literal

from fastapi import Depends, Header

from app.ai.errors import error, missing
from app.ai.schemas import Source
from app.core.config import settings
from app.users.schemas import PositionOut


@dataclass(frozen=True)
class Lesson:
    title: str
    material: str
    topics: tuple[str, ...]
    competencies: tuple[str, ...]
    prerequisites: tuple[str, ...] = ()


@dataclass(frozen=True)
class Catalog:
    materials: dict[str, str]
    lessons: dict[str, Lesson]
    positions: dict[str, PositionOut]
    routes: dict[str, tuple[str, ...]]
    assignments: dict[str, tuple[str, ...]]


DEMO = Catalog(
    materials={"demo-guide": "Бюджет закупки составляет 100 тысяч рублей. Срок поставки — пять дней.\n\n"
               "Перед заказом проверьте сертификат качества и согласуйте заявку."},
    lessons={
        "demo-budget": Lesson("Бюджет и срок", "demo-guide", ("бюджет", "срок"), ("selection",)),
        "demo-quality": Lesson("Проверка качества", "demo-guide", ("качество",), ("quality",), ("demo-budget",)),
    },
    positions={"purchaser": PositionOut(id="purchaser", title="Менеджер по закупкам",
                                       department="Демонстрационный отдел", responsibilities="Проверять предложения поставщиков.")},
    routes={"demo-route": ("demo-budget", "demo-quality"), "demo-intro": ("demo-budget",)},
    assignments={"demo-employee": ("demo-budget", "demo-quality"), "demo-trainee": ("demo-budget",)},
)


def catalog() -> Catalog:
    if not settings.AI_DEMO_MODE:
        raise error(503, "AI_CONTEXT_UNAVAILABLE", "Учебный каталог и авторизация не подключены.")
    return DEMO


def actor(
    data: Annotated[Catalog, Depends(catalog)],
    identity: Annotated[Literal["demo-editor", "demo-employee", "demo-trainee"] | None,
                        Header(alias="X-Demo-Actor")] = None,
):
    if identity is None:
        raise error(401, "AI_DEMO_ACTOR_REQUIRED", "Укажите демонстрационную роль.")
    return identity


def editor(identity=Depends(actor)):
    if identity != "demo-editor":
        raise error(403, "AI_FORBIDDEN", "Требуется роль редактора.")
    return identity


def employee(identity=Depends(actor)):
    if identity == "demo-editor":
        raise error(403, "AI_FORBIDDEN", "Требуется роль сотрудника.")
    return identity


def select(mapping, ids):
    if len(set(ids)) != len(ids):
        raise error(422, "AI_DUPLICATE_ID", "Повтор идентификатора.")
    if any(key not in mapping for key in ids):
        raise missing()
    return {key: mapping[key] for key in ids}


def chunks(materials):
    for material_id, body in materials.items():
        paragraphs = re.split(r"\n\s*\n", body.strip())
        for index, paragraph in enumerate(paragraphs):
            for start in range(0, len(paragraph), 1200):
                yield (material_id, f"p{index+1}-{start}"), paragraph[start:start+1200]


def context_rows(context):
    return [dict(material_id=m, chunk_id=c, text=t) for (m, c), t in context.items()]


def valid_sources(sources: list[Source], context):
    for source in sources:
        text = context.get((source.material_id, source.chunk_id))
        if text is None or (source.excerpt is not None and source.excerpt not in text):
            return False
    return True
