from app.core.database import Base, SessionLocal, engine
from app.users.models import Position, User


def seed_users():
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

        novice = User(
            id="emp-1",
            full_name="Алексей Смирнов",
            role="employee",
            position_id="purchaser",
            mentor_id="mnt-1",
            deputy_id="mnt-2",
            is_available=True,
            contact_topics=["Закупки комплектующих"],
        )
        db.merge(novice)
        db.commit()
        print("Seed users completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_users()