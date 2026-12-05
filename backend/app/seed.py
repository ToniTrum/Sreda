import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from app.ai.models import ExamSession
from app.core.database import Base, SessionLocal, engine
from app.learning.models import (
    Attempt,
    EmployeeRoadmapStep,
    LearningBlock,
    Material,
    PositionRoadmapItem,
    Task,
)
from app.support.models import SupportRequest
from app.users.models import Position, User
from app.company import Department, CompanyDiagram, ColleagueProfile

UPLOAD_DIR = Path("uploads")

SAMPLE_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260" width="640" height="260">
  <rect width="640" height="260" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  <text x="320" y="34" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold" fill="#0f172a">
    Схема узла модульной столовой «Примконструкт» (северное исполнение)
  </text>
  <rect x="40" y="65" width="260" height="145" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
  <text x="170" y="125" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0369a1">Обеденный зал</text>
  <text x="170" y="150" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#334155">Сэндвич-панель ≥ 150 мм</text>
  <text x="170" y="170" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#334155">Усиленный каркас</text>
  <rect x="340" y="65" width="260" height="145" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
  <text x="470" y="125" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#15803d">Пищеблок</text>
  <text x="470" y="150" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#334155">Пищевой полиэстер (СанПиН)</text>
  <text x="470" y="170" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#334155">Сертификат соответствия ГОСТ</text>
  <text x="320" y="240" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#64748b">
    Согласование закупки &gt; 300 000 ₽ — руководитель отдела снабжения
  </text>
</svg>
"""


def _ensure_sample_media() -> str:
    """Создаёт локальную SVG-схему в uploads/, чтобы media_items открывались без 404."""
    UPLOAD_DIR.mkdir(exist_ok=True)
    file_path = UPLOAD_DIR / "canteen_scheme.svg"
    if not file_path.exists():
        file_path.write_text(SAMPLE_SVG, encoding="utf-8")
    return "/uploads/canteen_scheme.svg"


def seed_all(reset: bool = False) -> None:
    if reset:
        print("Resetting database schema...")
        Base.metadata.drop_all(bind=engine)

    Base.metadata.create_all(bind=engine)
    sample_media_url = _ensure_sample_media()

    db = SessionLocal()
    now = datetime.now(timezone.utc)

    try:
        # =============================================================
        # 1. ДОЛЖНОСТИ И КОЛЛЕГИ (Blueprint компании «Примконструкт»)
        # =============================================================
        positions = [
            Position(
                id="purchaser",
                title="Менеджер по закупкам",
                department="Отдел снабжения",
                responsibilities=(
                    "Подбор поставщиков, сбор КП, проверка сертификатов, контроль сроков и "
                    "комплектации для модульных столовых и общежитий."
                ),
            ),
            Position(
                id="supply_head",
                title="Руководитель отдела снабжения",
                department="Отдел снабжения",
                responsibilities=(
                    "Утверждение бюджетов свыше 300 000 ₽, согласование нестандартных контрактов "
                    "и приёмка результатов адаптации."
                ),
            ),
            Position(
                id="engineer",
                title="Инженер-конструктор",
                department="Конструкторский отдел",
                responsibilities=(
                    "Разработка технических спецификаций, чертежей и согласование замены "
                    "материалов в сборно-разборных конструкциях."
                ),
            ),
        ]
        for pos in positions:
            db.merge(pos)
        db.flush()

        # Сначала руководители и наставники (для корректных внешних ключей)
        staff = [
            User(
                id="mgr-1",
                full_name="Олег Петров",
                role="manager",
                position_id="supply_head",
                is_available=True,
                contact_topics=[
                    "Согласование бюджета (> 300 000 ₽)",
                    "Нестандартные контракты",
                    "Итоги адаптации и допуск к работе",
                ],
            ),
            User(
                id="mnt-1",
                full_name="Мария Иванова",
                role="mentor",
                position_id="purchaser",
                is_available=True,
                contact_topics=[
                    "Оформление заявок",
                    "Проверка поставщиков и КП",
                    "Работа в учётной системе",
                ],
            ),
            User(
                id="mnt-2",
                full_name="Дмитрий Соколов",
                role="mentor",
                position_id="engineer",
                is_available=True,
                contact_topics=[
                    "Технические спецификации",
                    "Узлы модульных столовых и общежитий",
                    "Замена материалов и утеплителя",
                ],
            ),
        ]
        for person in staff:
            db.merge(person)
        db.flush()

        # Три новичка в разных состояниях адаптации
        employees = [
            User(
                id="emp-1",
                full_name="Алексей Смирнов",
                role="employee",
                position_id="purchaser",
                mentor_id="mnt-1",
                deputy_id="mnt-2",
                is_available=True,
                contact_topics=["Закупки комплектующих"],
                readiness_verdict="in_progress",
            ),
            User(
                id="emp-2",
                full_name="Екатерина Волкова",
                role="employee",
                position_id="purchaser",
                mentor_id="mnt-1",
                deputy_id="mnt-2",
                is_available=True,
                contact_topics=["Закупки комплектующих (новый сотрудник)"],
                readiness_verdict="in_progress",
            ),
            User(
                id="emp-3",
                full_name="Иван Кузнецов",
                role="employee",
                position_id="purchaser",
                mentor_id="mnt-1",
                deputy_id="mnt-2",
                is_available=True,
                contact_topics=["Закупки комплектующих (финальная приёмка)"],
                readiness_verdict="in_progress",
                readiness_comment="Ожидает итогового подтверждения руководителя после практики и зачёта.",
            ),
        ]
        for emp in employees:
            db.merge(emp)
        db.flush()

        # =============================================================
        # 2. БАЗА ЗНАНИЙ (включая раздел из «Живой БЗ»)
        # =============================================================
      
        material = Material(
            id="mat-purchasing-01",
            title="Регламент закупок комплектующих для модульных зданий «Примконструкт»",
            raw_text=(
                "1. Лимиты согласования: заявки до 300 000 руб. согласует ведущий закупщик, "
                "свыше 300 000 руб. — руководитель отдела снабжения.\n"
                "2. Этапы оформления закупки: получение спецификации от конструктора -> запрос КП у минимум 3 поставщиков "
                "-> проверка сертификатов и сроков -> согласование счёта -> контроль отгрузки и приёмка.\n"
                "3. Требования к комплектации модулей: для северного исполнения толщина утеплителя сэндвич-панелей "
                "должна быть не менее 150 мм (для умеренного климата — 100 мм). В модульных столовых (пищеблоках) "
                "обязательны панели с пищевым полиэстерным покрытием.\n"
                "4. Критерии отбора поставщиков: соблюдение бюджета, срок поставки не более 14 календарных дней, "
                "наличие действующего сертификата соответствия ГОСТ.\n"
                "5. Согласование 100% предоплаты (Живая БЗ): при запросе 100% предоплаты свыше 300 000 руб. "
                "требуется дополнительное согласование финансового директора и проверка контрагента службой безопасности."
            ),
            sections=[
                {
                    "id": "sec-1",
                    "title": "1. Лимиты согласования",
                    "text": "Заявки до 300 000 руб. согласует ведущий закупщик; свыше 300 000 руб. — руководитель отдела снабжения.",
                },
                {
                    "id": "sec-2",
                    "title": "2. Этапы оформления закупки",
                    "text": "Спецификация от конструктора -> сбор минимум 3 КП -> проверка сертификатов и сроков -> согласование счёта -> приёмка.",
                },
                {
                    "id": "sec-3",
                    "title": "3. Требования к комплектации модулей",
                    "text": "Северный климат требует утеплитель >= 150 мм, умеренный — 100 мм. Для модульных столовых обязательно пищевое покрытие.",
                },
                {
                    "id": "sec-4",
                    "title": "4. Критерии отбора поставщиков",
                    "text": "Бюджет в рамках сметы, срок поставки <= 14 дней, действующий сертификат соответствия ГОСТ.",
                },
                {
                    "id": "sec-5",
                    "title": "5. Согласование 100% предоплаты",
                    "text": (
                        "Вопрос: Что делать, если поставщик просит 100% предоплату на сумму свыше 300 000 руб.?\n"
                        "Ответ: Требуется дополнительное согласование финансового директора и проверка контрагента службой безопасности."
                    ),
                },
            ],
        )
        db.merge(material)
        db.flush()

        # =============================================================
        # 3. ПЯТЬ МОДУЛЬНЫХ УЧЕБНЫХ БЛОКОВ (теория, практика, песочница + медиа, симулятор, устный экзамен)
        # =============================================================
        blocks = [
            LearningBlock(
                id="blk-1",
                module_title="Модуль 1. Правила компании и согласования",
                title="Лимиты и роли в отделе снабжения",
                block_type="theory",
                theory_markdown=(
                    "### Ключевые правила первых дней\n"
                    "- Заявки **до 300 000 ₽** согласуются на уровне ведущего специалиста.\n"
                    "- Заявки **свыше 300 000 ₽** требуют подписи руководителя отдела снабжения (Олег Петров).\n"
                    "- При замене материала в чертеже обязательно согласование инженера-конструктора (Дмитрий Соколов)."
                ),
                media_items=[],
                source_material_id="mat-purchasing-01",
                source_section="1. Лимиты согласования",
            ),
            LearningBlock(
                id="blk-2",
                module_title="Модуль 2. Бизнес-процесс закупки",
                title="Последовательность этапов закупки",
                block_type="practice",
                theory_markdown=(
                    "Любая закупка комплектующих для модульных общежитий и столовых проходит 4 обязательных этапа "
                    "от получения спецификации конструктора до оплаты счёта."
                ),
                media_items=[],
                source_material_id="mat-purchasing-01",
                source_section="2. Этапы оформления закупки",
            ),
            LearningBlock(
                id="blk-3",
                module_title="Модуль 3. Технология и комплектация",
                title="Песочница: подбор сэндвич-панелей под объект",
                block_type="sandbox",
                theory_markdown=(
                    "Изучите схему узла ниже и поэкспериментируйте с параметрами модульного здания, "
                    "чтобы увидеть, как климат и назначение объекта меняют требования к комплектации."
                ),
                media_items=[
                    {
                        "type": "image",
                        "url": sample_media_url,
                        "title": "Схема модульной столовой (северное исполнение)",
                        "caption": "Обязательные требования к утеплителю и покрытию для пищеблока",
                    }
                ],
                sandbox_config={
                    "widget": "module_spec_calculator",
                    "controls": [
                        {"key": "building_type", "label": "Назначение", "options": ["Общежитие", "Столовая"]},
                        {"key": "climate", "label": "Климатическая зона", "options": ["Умеренный", "Северный"]},
                        {"key": "area_m2", "label": "Площадь (м²)", "min": 20, "max": 200, "step": 10, "default": 60},
                    ],
                    "rules": [
                        {"if": {"climate": "Северный"}, "insulation_mm": 150, "note": "Усиленное утепление для северных регионов"},
                        {"if": {"climate": "Умеренный"}, "insulation_mm": 100, "note": "Стандартное утепление"},
                        {"if": {"building_type": "Столовая"}, "coating": "Пищевой полиэстер", "note": "Требование СанПиН для пищеблоков"},
                    ],
                },
                source_material_id="mat-purchasing-01",
                source_section="3. Требования к комплектации модулей",
            ),
            LearningBlock(
                id="blk-4",
                module_title="Модуль 4. Первая закупка (Симулятор)",
                title="Рабочий кейс: выбор поставщика для модульной столовой",
                block_type="simulator",
                theory_markdown=(
                    "Поступила срочная заявка на поставку сэндвич-панелей (150 мм, пищевое покрытие) "
                    "для северной модульной столовой. Бюджет — **450 000 ₽**, крайний срок — **14 дней**."
                ),
                media_items=[],
                source_material_id="mat-purchasing-01",
                source_section="4. Критерии отбора поставщиков",
            ),
            LearningBlock(
                id="blk-5",
                module_title="Модуль 5. Итоговая аттестация",
                title="Устный экзамен с ИИ-наставником",
                block_type="practice",
                theory_markdown=(
                    "Ответьте голосом или текстом на вопросы ИИ-наставника по регламенту закупок и "
                    "комплектации модульных зданий. При необходимости наставник задаст уточняющие вопросы."
                ),
                media_items=[],
                source_material_id="mat-purchasing-01",
                source_section="3. Требования к комплектации модулей",
            ),
        ]
        for blk in blocks:
            db.merge(blk)
        db.flush()

        # =============================================================
        # 4. ЗАДАНИЯ ВСЕХ 4 ТИПОВ (single_choice, sequence, case, oral_exam)
        # =============================================================
        tasks = [
            Task(
                id="task-1",
                block_id="blk-1",
                task_type="single_choice",
                competency_id="company_rules",
                question="Кто должен согласовать заявку на закупку комплектующих стоимостью 420 000 ₽?",
                payload={
                    "options": [
                        {"id": "a", "text": "Ведущий закупщик"},
                        {"id": "b", "text": "Руководитель отдела снабжения"},
                        {"id": "c", "text": "Инженер-конструктор"},
                    ]
                },
                reference_answer={"selected": "b"},
                criteria=["Знание лимитов согласования (порог 300 000 ₽)"],
                max_attempts=3,
            ),
            Task(
                id="task-2",
                block_id="blk-2",
                task_type="sequence",
                competency_id="purchasing_process",
                question="Расположите этапы оформления закупки в правильной последовательности:",
                payload={
                    "items": [
                        {"id": "step_kp", "text": "Запрос КП у минимум 3 поставщиков"},
                        {"id": "step_spec", "text": "Получение спецификации от конструктора"},
                        {"id": "step_pay", "text": "Согласование счёта"},
                        {"id": "step_cert", "text": "Проверка сертификатов и сроков"},
                    ]
                },
                reference_answer={"order": ["step_spec", "step_kp", "step_cert", "step_pay"]},
                criteria=["Соблюдение порядка регламента закупок"],
                max_attempts=3,
            ),
            Task(
                id="task-3",
                block_id="blk-4",
                task_type="case",
                competency_id="supplier_analysis",
                question="Выберите подходящего поставщика и обоснуйте решение, указав порядок согласования сделки.",
                payload={
                    "suppliers": [
                        {"id": "sup_a", "name": "ПромПанель", "price": 390000, "days": 10, "cert": False, "coating": "Пищевое"},
                        {"id": "sup_b", "name": "СеверСтрой", "price": 440000, "days": 12, "cert": True, "coating": "Пищевое"},
                        {"id": "sup_c", "name": "ВостокМодуль", "price": 410000, "days": 21, "cert": True, "coating": "Обычное"},
                    ]
                },
                reference_answer={
                    "selected": "sup_b",
                    "key_points": [
                        "Выбран СеверСтрой (в бюджете до 450 000 ₽, срок 12 <= 14 дней, есть сертификат и пищевое покрытие)",
                        "ПромПанель отклонён из-за отсутствия сертификата соответствия",
                        "ВостокМодуль отклонён из-за превышения сроков (21 день) и обычного покрытия",
                        "Сумма > 300 000 ₽ — требуется согласование руководителя отдела снабжения",
                    ],
                },
                criteria=[
                    "Соблюдение бюджета (<= 450 000 ₽) и сроков (<= 14 дней)",
                    "Проверка сертификата ГОСТ и пищевого покрытия",
                    "Учёт лимита согласования (> 300 000 ₽)",
                ],
                max_attempts=3,
            ),
            Task(
                id="task-oral-1",
                block_id="blk-5",
                task_type="oral_exam",
                competency_id="oral_defense",
                question=(
                    "Объясните своими словами, на что нужно обратить внимание при закупке "
                    "сэндвич-панелей для северной модульной столовой и как согласовать счёт на 400 000 ₽?"
                ),
                payload={"mode": "voice_or_text"},
                reference_answer={
                    "key_points": [
                        "Толщина утеплителя для северного климата не менее 150 мм",
                        "Обязательно пищевое покрытие панелей для столовой",
                        "Сбор минимум 3 КП, проверка сертификатов ГОСТ и срока до 14 дней",
                        "Сумма свыше 300 000 ₽ согласуется с руководителем отдела снабжения",
                    ]
                },
                criteria=[
                    "Толщина утеплителя >= 150 мм для северного исполнения",
                    "Наличие пищевого покрытия для столовой",
                    "Согласование с руководителем отдела снабжения при сумме > 300 000 ₽",
                ],
                max_attempts=3,
            ),
        ]
        for task in tasks:
            db.merge(task)
        db.flush()

        # =============================================================
        # 5. ШАБЛОН МАРШРУТА ДОЛЖНОСТИ «purchaser» (5 шагов)
        # =============================================================
        if db.query(PositionRoadmapItem).filter_by(position_id="purchaser").count() == 0:
            db.add_all(
                [
                    PositionRoadmapItem(position_id="purchaser", block_id="blk-1", order_index=1, is_blocking=True),
                    PositionRoadmapItem(position_id="purchaser", block_id="blk-2", order_index=2, is_blocking=False),
                    PositionRoadmapItem(position_id="purchaser", block_id="blk-3", order_index=3, is_blocking=False),
                    PositionRoadmapItem(position_id="purchaser", block_id="blk-4", order_index=4, is_blocking=False),
                    PositionRoadmapItem(position_id="purchaser", block_id="blk-5", order_index=5, is_blocking=False),
                ]
            )

        # =============================================================
        # 6. ПЕРСОНАЛЬНЫЕ МАРШРУТЫ ТРЁХ НОВИЧКОВ
        # =============================================================
        # emp-1 (Алексей): blk-1 сдан -> все остальные 4 блока открыты для свободного тестирования
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-1").count() == 0:
            db.add_all(
                [
                    EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-1", order_index=1, is_blocking=True, status="completed"),
                    EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-2", order_index=2, is_blocking=False, status="available"),
                    EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-3", order_index=3, is_blocking=False, status="available"),
                    EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-4", order_index=4, is_blocking=False, status="available"),
                    EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-5", order_index=5, is_blocking=False, status="available"),
                ]
            )

        # emp-2 (Екатерина): свежий старт (0%) — blk-1 открыт, остальные заблокированы до его сдачи
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-2").count() == 0:
            db.add_all(
                [
                    EmployeeRoadmapStep(employee_id="emp-2", block_id="blk-1", order_index=1, is_blocking=True, status="available"),
                    EmployeeRoadmapStep(employee_id="emp-2", block_id="blk-2", order_index=2, is_blocking=False, status="locked"),
                    EmployeeRoadmapStep(employee_id="emp-2", block_id="blk-3", order_index=3, is_blocking=False, status="locked"),
                    EmployeeRoadmapStep(employee_id="emp-2", block_id="blk-4", order_index=4, is_blocking=False, status="locked"),
                    EmployeeRoadmapStep(employee_id="emp-2", block_id="blk-5", order_index=5, is_blocking=False, status="locked"),
                ]
            )

        # emp-3 (Иван): прошёл всё (100%) — готов к проверке практики и решению руководителя
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-3").count() == 0:
            db.add_all(
                [
                    EmployeeRoadmapStep(employee_id="emp-3", block_id="blk-1", order_index=1, is_blocking=True, status="completed"),
                    EmployeeRoadmapStep(employee_id="emp-3", block_id="blk-2", order_index=2, is_blocking=False, status="completed"),
                    EmployeeRoadmapStep(employee_id="emp-3", block_id="blk-3", order_index=3, is_blocking=False, status="completed"),
                    EmployeeRoadmapStep(employee_id="emp-3", block_id="blk-4", order_index=4, is_blocking=False, status="completed"),
                    EmployeeRoadmapStep(employee_id="emp-3", block_id="blk-5", order_index=5, is_blocking=False, status="completed"),
                ]
            )
        db.flush()

        # =============================================================
        # 7. ПОПЫТКИ И СЕССИЯ УСТНОГО ЭКЗАМЕНА (для отчётов и аналитики)
        # =============================================================
        if db.query(Attempt).count() == 0:
            # emp-1: ошибка на 1-й попытке task-1, затем успешная пересдача
            db.add_all(
                [
                    Attempt(
                        employee_id="emp-1",
                        task_id="task-1",
                        attempt_number=1,
                        user_answer={"selected": "a"},
                        score=0,
                        passed=False,
                        ai_feedback={
                            "score": 0,
                            "passed": False,
                            "summary": "Есть ошибка. Повторите лимиты согласования в модуле 1.",
                            "mistakes": ["Заявки свыше 300 000 ₽ согласует руководитель отдела снабжения."],
                            "source_citation": "1. Лимиты согласования",
                            "recommended_block_id": "blk-1",
                        },
                        recommended_block_id="blk-1",
                        manager_verified=False,
                        created_at=now - timedelta(hours=5),
                    ),
                    Attempt(
                        employee_id="emp-1",
                        task_id="task-1",
                        attempt_number=2,
                        user_answer={"selected": "b"},
                        score=100,
                        passed=True,
                        ai_feedback={
                            "score": 100,
                            "passed": True,
                            "summary": "Верно! Задание зачтено.",
                            "mistakes": [],
                            "source_citation": "1. Лимиты согласования",
                            "recommended_block_id": None,
                        },
                        manager_verified=True,
                        created_at=now - timedelta(hours=4, minutes=40),
                    ),
                ]
            )

            # emp-3: пройденный путь, включая кейс на подтверждение руководителю и устный экзамен
            db.add_all(
                [
                    Attempt(
                        employee_id="emp-3",
                        task_id="task-1",
                        attempt_number=1,
                        user_answer={"selected": "b"},
                        score=100,
                        passed=True,
                        ai_feedback={"score": 100, "passed": True, "summary": "Верно!", "mistakes": []},
                        manager_verified=True,
                        created_at=now - timedelta(days=1, hours=3),
                    ),
                    Attempt(
                        employee_id="emp-3",
                        task_id="task-2",
                        attempt_number=1,
                        user_answer={"order": ["step_spec", "step_kp", "step_cert", "step_pay"]},
                        score=100,
                        passed=True,
                        ai_feedback={"score": 100, "passed": True, "summary": "Верно!", "mistakes": []},
                        manager_verified=True,
                        created_at=now - timedelta(days=1, hours=2),
                    ),
                    Attempt(
                        employee_id="emp-3",
                        task_id="task-3",
                        attempt_number=1,
                        user_answer={
                            "selected": "sup_b",
                            "text": (
                                "Выбираю СеверСтрой: цена 440 000 ₽ в бюджете, срок 12 дней, есть сертификат ГОСТ "
                                "и пищевое покрытие. Сумма выше 300 000 ₽, поэтому направляю счёт руководителю отдела."
                            ),
                        },
                        score=95,
                        passed=True,
                        ai_feedback={
                            "score": 95,
                            "passed": True,
                            "summary": "Сильное решение с полным соблюдением критериев регламента.",
                            "mistakes": [],
                            "source_citation": "4. Критерии отбора поставщиков",
                        },
                        manager_verified=False,  # Ждёт подтверждения руководителя!
                        created_at=now - timedelta(hours=3),
                    ),
                ]
            )

            # Завершённый устный экзамен emp-3 с транскриптом
            exam_transcript = [
                {
                    "role": "assistant",
                    "text": "Привет, Иван! Расскажи своими словами, на что обратить внимание при закупке панелей для северной столовой и как согласовать счёт на 400 000 ₽?",
                },
                {
                    "role": "user",
                    "text": "Нужно проверить, чтобы утеплитель был не тоньше 150 мм и у поставщика были сертификаты ГОСТ. Счёт на 400 тысяч согласует руководитель отдела снабжения.",
                },
                {
                    "role": "assistant",
                    "text": "Хорошо, по утеплителю и лимиту верно. А есть ли специальное требование к покрытию панелей именно для столовой?",
                },
                {
                    "role": "user",
                    "text": "Да, для пищеблока и столовой обязательно пищевое полиэстерное покрытие по требованиям СанПиН, плюс собираем минимум 3 КП и проверяем срок до 14 дней.",
                },
                {
                    "role": "assistant",
                    "text": "Отлично, все ключевые требования названы верно! Устный зачёт сдан.",
                },
            ]
            
            oral_attempt = Attempt(
                employee_id="emp-3",
                task_id="task-oral-1",
                attempt_number=1,
                user_answer={"exam_session_id": "exam-seed-1", "transcript": exam_transcript},
                score=92,
                passed=True,
                ai_feedback={
                    "score": 92,
                    "passed": True,
                    "summary": "Уверенные знания регламента; требование к пищевому покрытию раскрыто после уточняющего вопроса.",
                    "mistakes": [],
                    "study_recommendations": [],
                    "source_citation": "3. Требования к комплектации модулей",
                },
                manager_verified=False,
                created_at=now - timedelta(hours=2),
            )
            db.add(oral_attempt)
            db.flush()

            db.merge(
                ExamSession(
                    id="exam-seed-1",
                    employee_id="emp-3",
                    task_id="task-oral-1",
                    status="finished",
                    turn_count=2,
                    max_turns=3,
                    messages=exam_transcript,
                    attempt_id=oral_attempt.id,
                    created_at=now - timedelta(hours=2, minutes=10),
                )
            )

        # =============================================================
        # 8. ОБРАЩЕНИЯ К НАСТАВНИКУ (1 открытое с замещением + 1 сохранённое в БЗ)
        # =============================================================
        if db.query(SupportRequest).count() == 0:
            db.add_all(
                [
                    SupportRequest(
                        employee_id="emp-1",
                        assignee_id="mnt-2",
                        block_id="blk-4",
                        question="Можно ли принять сертификат поставщика, срок действия которого истекает через 5 дней после отгрузки?",
                        answer=None,
                        status="open",
                        escalated_to_deputy=True,
                        escalation_reason="Наставник Мария Иванова была на выезде — передано заместителю",
                        created_at=now - timedelta(hours=1),
                    ),
                    SupportRequest(
                        employee_id="emp-3",
                        assignee_id="mnt-1",
                        block_id="blk-4",
                        question="Что делать, если поставщик просит 100% предоплату на сумму свыше 300 000 руб.?",
                        answer=(
                            "При 100% предоплате свыше 300 000 руб. требуется дополнительное согласование "
                            "финансового директора и проверка контрагента службой безопасности."
                        ),
                        status="saved_to_kb",
                        escalated_to_deputy=False,
                        created_at=now - timedelta(days=1),
                        answered_at=now - timedelta(hours=20),
                    ),
                ]
            )

        db.commit()
        print("Seed completed successfully! All modules populated.")
    finally:
        db.close()


if __name__ == "__main__":
    reset_flag = "--reset" in sys.argv
    seed_all(reset=reset_flag)