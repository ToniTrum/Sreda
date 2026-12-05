from app.core.database import Base, SessionLocal, engine
from app.learning.models import (
    EmployeeRoadmapStep,
    LearningBlock,
    Material,
    PositionRoadmapItem,
    Task,
)
from app.users.models import Position, User
from app.company import Department, CompanyDiagram, ColleagueProfile


def seed_all():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        positions = [
            Position(
                id="purchaser",
                title="Менеджер по закупкам",
                department="Отдел снабжения",
                responsibilities="Подбор поставщиков, контроль сроков и комплектации для модульных столовых и общежитий.",
            ),
            Position(
                id="supply_head",
                title="Руководитель отдела снабжения",
                department="Отдел снабжения",
                responsibilities="Утверждение бюджетов, согласование новых поставщиков, контроль адаптации.",
            ),
            Position(
                id="engineer",
                title="Инженер-конструктор",
                department="Конструкторский отдел",
                responsibilities="Технические спецификации, чертежи и требования к узлам сборно-разборных конструкций.",
            ),
        ]
        for pos in positions:
            db.merge(pos)
        db.flush()

        staff = [
            User(
                id="mgr-1",
                full_name="Олег Петров",
                role="manager",
                position_id="supply_head",
                is_available=True,
                contact_topics=["Согласование бюджета", "Нестандартные контракты", "Итоги испытательного срока"],
            ),
            User(
                id="mnt-1",
                full_name="Мария Иванова",
                role="mentor",
                position_id="purchaser",
                is_available=True,
                contact_topics=["Оформление заявок", "Проверка поставщиков", "Работа в учётной системе"],
            ),
            User(
                id="mnt-2",
                full_name="Дмитрий Соколов",
                role="mentor",
                position_id="engineer",
                is_available=True,
                contact_topics=["Технические спецификации", "Узлы модульных столовых", "Замена материалов"],
            ),
        ]
        for person in staff:
            db.merge(person)
        db.flush()

        db.merge(
            User(
                id="emp-1",
                full_name="Алексей Смирнов",
                role="employee",
                position_id="purchaser",
                mentor_id="mnt-1",
                deputy_id="mnt-2",
                is_available=True,
                contact_topics=["Закупки комплектующих"],
            )
        )
        db.flush()

        # 2. База знаний (Регламент закупок «Примконструкт»)
        departments = [
            ("management", "Руководство", "Стратегия, решения по бюджету и приоритетам", "Стратегический", "#e8def5"),
            ("engineering", "Конструкторский отдел", "Чертежи, спецификации и технические изменения", "Экспертный", "#dce9e1"),
            ("production", "Производство", "Потребность в материалах и сборка модулей", "Исполнительный", "#f6e8c1"),
            ("supply", "Отдел снабжения", "Поставщики, заказы, сроки и комплектность", "Координационный", "#ddd7f2"),
            ("finance", "Финансы", "Лимиты, согласование и оплата", "Контрольный", "#e4e9d8"),
            ("warehouse", "Склад", "Приёмка, хранение и выдача материалов", "Исполнительный", "#d6e8e7"),
        ]
        for id, title, responsibility, level, color in departments:
            db.merge(Department(id=id, title=title, responsibility=responsibility, level=level, color=color))
        nodes = [
            {"id": "management", "x": 470, "y": 35},
            {"id": "engineering", "x": 55, "y": 245},
            {"id": "production", "x": 340, "y": 245},
            {"id": "supply", "x": 625, "y": 245},
            {"id": "finance", "x": 910, "y": 245},
            {"id": "warehouse", "x": 625, "y": 465},
        ]
        edges = [
            {"source": "management", "target": "supply", "label": "приоритеты"},
            {"source": "engineering", "target": "production", "label": "спецификация"},
            {"source": "production", "target": "supply", "label": "заявка"},
            {"source": "supply", "target": "finance", "label": "согласование"},
            {"source": "supply", "target": "warehouse", "label": "поставка"},
        ]
        if not db.get(CompanyDiagram, "main"):
            db.add(CompanyDiagram(id="main", title="Как работает компания", nodes=nodes, edges=edges))
        for user_id, joined_at, help_topics, consult in [
            ("mgr-1", "2019-03-11", ["Приоритеты", "Согласование крупных закупок"], ["Бюджет", "Итоги адаптации"]),
            ("mnt-1", "2021-06-07", ["Проверка поставщика", "Работа с заявкой"], ["Регламент закупок", "Учётная система"]),
            ("mnt-2", "2022-10-17", ["Чертежи", "Подбор материалов"], ["Технические требования", "Замена материалов"]),
            ("emp-1", "2026-12-01", ["Текущие заявки"], ["Закупки комплектующих"]),
        ]:
            db.merge(ColleagueProfile(user_id=user_id, joined_at=joined_at, can_help=help_topics, can_consult=consult))
        for employee in [
            User(id="emp-2", full_name="Елена Ким", role="employee", position_id="purchaser", mentor_id="mnt-1", contact_topics=["Поставки материалов"]),
            User(id="emp-3", full_name="Илья Орлов", role="employee", position_id="engineer", mentor_id="mnt-2", contact_topics=["Спецификации"]),
        ]:
            if not db.get(User, employee.id):
                db.add(employee)
        db.flush()
        for user_id, joined_at in [("emp-2", "2026-12-03"), ("emp-3", "2026-12-05")]:
            db.merge(ColleagueProfile(user_id=user_id, joined_at=joined_at, can_help=[], can_consult=[]))

        material = Material(
            id="mat-purchasing-01",
            title="Регламент закупок комплектующих для модульных зданий «Примконструкт»",
            raw_text=(
                "1. Структура и согласования: заявки до 300 000 руб. согласует ведущий закупщик, "
                "свыше 300 000 руб. — руководитель отдела снабжения.\n"
                "2. Порядок закупки: получение спецификации от конструктора -> запрос КП у минимум 3 поставщиков "
                "-> проверка сертификатов и сроков -> согласование счёта -> контроль отгрузки.\n"
                "3. Комплектация модулей: для северного исполнения толщина утеплителя сэндвич-панелей должна быть "
                "не менее 150 мм (для умеренного климата — 100 мм). В модульных столовых обязательны панели с пищевым покрытием.\n"
                "4. Критерии выбора поставщика: соблюдение бюджета, срок поставки не более 14 дней, наличие сертификата соответствия."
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
                    "text": "Спецификация от конструктора -> сбор минимум 3 КП -> проверка сертификатов -> согласование счёта -> приёмка.",
                },
                {
                    "id": "sec-3",
                    "title": "3. Требования к комплектации модулей",
                    "text": "Северный климат требует утеплитель >= 150 мм, умеренный — 100 мм. Для столовых обязательно пищевое покрытие.",
                },
                {
                    "id": "sec-4",
                    "title": "4. Критерии отбора поставщиков",
                    "text": "Бюджет в рамках сметы, срок поставки <= 14 дней, действующий сертификат соответствия ГОСТ.",
                },
            ],
        )
        db.merge(material)
        db.flush()

        # 3. Переиспользуемые учебных блока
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
                    "- При замене материала в чертеже нужно обязательно запросить одобрение инженера-конструктора."
                ),
                source_material_id="mat-purchasing-01",
                source_section="1. Лимиты согласования",
            ),
            LearningBlock(
                id="blk-2",
                module_title="Модуль 2. Бизнес-процесс закупки",
                title="Последовательность этапов закупки",
                block_type="practice",
                theory_markdown=(
                    "Любая закупка комплектующих для общежитий и столовых проходит 4 обязательных этапа "
                    "от получения спецификации до передачи счёта в оплату."
                ),
                source_material_id="mat-purchasing-01",
                source_section="2. Этапы оформления закупки",
            ),
            LearningBlock(
                id="blk-3",
                module_title="Модуль 3. Технология и комплектация",
                title="Песочница: подбор сэндвич-панелей под объект",
                block_type="sandbox",
                theory_markdown=(
                    "Поэкспериментируйте с параметрами модульного здания ниже, чтобы увидеть, "
                    "как климат и назначение объекта меняют требования к закупаемым панелям."
                ),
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
                    "Вам поступила срочная заявка на поставку сэндвич-панелей (150 мм, пищевое покрытие) "
                    "для северной модульной столовой. Бюджет — 450 000 ₽, крайний срок — 14 дней."
                ),
                source_material_id="mat-purchasing-01",
                source_section="4. Критерии отбора поставщиков",
            ),
        ]
        for blk in blocks:
            db.merge(blk)
        db.flush()

        # 4. Задания трёх типов (single_choice, sequence, case)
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
                        "ПромПанель отклонён из-за отсутствия сертификата",
                        "ВостокМодуль отклонён по срокам и типу покрытия",
                        "Сумма > 300 000 ₽, поэтому требуется согласование руководителя отдела снабжения",
                    ],
                },
                criteria=[
                    "Соблюдение бюджета и сроков (<= 14 дней)",
                    "Проверка сертификата и пищевого покрытия",
                    "Учёт лимита согласования (> 300 000 ₽)",
                ],
                max_attempts=3,
            ),
            Task(
                id="task-4",
                block_id="blk-3",
                task_type="single_choice",
                competency_id="module_specification",
                question="Какой утеплитель нужен для северной модульной столовой?",
                payload={"options": [
                    {"id": "a", "text": "100 мм, обычное покрытие"},
                    {"id": "b", "text": "150 мм, пищевое покрытие"},
                    {"id": "c", "text": "Без утеплителя"},
                ]},
                reference_answer={"selected": "b"},
                criteria=["Учитывает климат и назначение здания"],
                max_attempts=3,
            ),
        ]
        for task in tasks:
            db.merge(task)
        db.flush()

        # 5. Шаблон маршрута для должности "purchaser" (idempotent)
        if db.query(PositionRoadmapItem).filter_by(position_id="purchaser").count() == 0:
            template = [
                PositionRoadmapItem(position_id="purchaser", block_id="blk-1", order_index=1, is_blocking=True),
                PositionRoadmapItem(position_id="purchaser", block_id="blk-2", order_index=2, is_blocking=False),
                PositionRoadmapItem(position_id="purchaser", block_id="blk-3", order_index=3, is_blocking=False),
                PositionRoadmapItem(position_id="purchaser", block_id="blk-4", order_index=4, is_blocking=False),
            ]
            db.add_all(template)

        # 6. Запущенный маршрут для новичка emp-1
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-1").count() == 0:
            steps = [
                EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-1", order_index=1, is_blocking=True, status="available"),
                EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-2", order_index=2, is_blocking=False, status="locked"),
                EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-3", order_index=3, is_blocking=False, status="locked"),
                EmployeeRoadmapStep(employee_id="emp-1", block_id="blk-4", order_index=4, is_blocking=False, status="locked"),
            ]
            db.add_all(steps)
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-2").count() == 0:
            db.add_all([EmployeeRoadmapStep(employee_id="emp-2", block_id=f"blk-{i}", order_index=i, is_blocking=i == 1, status="completed" if i == 1 else "available") for i in range(1, 5)])
        if db.query(EmployeeRoadmapStep).filter_by(employee_id="emp-3").count() == 0:
            db.add_all([EmployeeRoadmapStep(employee_id="emp-3", block_id=f"blk-{i}", order_index=i, is_blocking=i == 1, status="available" if i == 1 else "locked") for i in range(1, 4)])

        db.commit()
        print("Seed users and learning modules completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_all()
