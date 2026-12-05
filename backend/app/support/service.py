from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.learning.models import LearningBlock, Material
from app.support.models import SupportRequest
from app.support.schemas import SupportRequestOut
from app.users.models import User


def _to_out(db: Session, ticket: SupportRequest) -> SupportRequestOut:
    employee = db.get(User, ticket.employee_id)
    assignee = db.get(User, ticket.assignee_id)
    return SupportRequestOut(
        id=ticket.id,
        employee_id=ticket.employee_id,
        employee_name=employee.full_name if employee else ticket.employee_id,
        assignee_id=ticket.assignee_id,
        assignee_name=assignee.full_name if assignee else ticket.assignee_id,
        block_id=ticket.block_id,
        question=ticket.question,
        answer=ticket.answer,
        status=ticket.status,
        escalated_to_deputy=ticket.escalated_to_deputy,
        escalation_reason=ticket.escalation_reason,
        created_at=ticket.created_at,
        answered_at=ticket.answered_at,
    )


def _pick_assignee(db: Session, employee: User) -> tuple[str, bool, str | None]:
    mentor = db.get(User, employee.mentor_id) if employee.mentor_id else None
    if mentor and mentor.is_available:
        return mentor.id, False, None

    deputy = db.get(User, employee.deputy_id) if employee.deputy_id else None
    if deputy and deputy.is_available:
        reason = (
            f"Наставник {mentor.full_name} недоступен — передано заместителю"
            if mentor
            else "Основной наставник не назначен — передано заместителю"
        )
        return deputy.id, True, reason

    manager = (
        db.query(User)
        .filter(User.role == "manager", User.is_available.is_(True))
        .first()
        or db.query(User).filter(User.role == "manager").first()
    )
    if manager:
        return (
            manager.id,
            True,
            "Наставник и заместитель недоступны — эскалировано руководителю",
        )

    raise HTTPException(
        status_code=400,
        detail="Не удалось найти доступного наставника, заместителя или руководителя",
    )


def create_support_ticket(
    db: Session, employee_id: str, question: str, block_id: str | None = None
) -> SupportRequestOut:
    employee = db.get(User, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    if block_id and not db.get(LearningBlock, block_id):
        raise HTTPException(status_code=404, detail="Учебный блок не найден")

    assignee_id, escalated, reason = _pick_assignee(db, employee)

    ticket = SupportRequest(
        employee_id=employee_id,
        assignee_id=assignee_id,
        block_id=block_id,
        question=question,
        escalated_to_deputy=escalated,
        escalation_reason=reason,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return _to_out(db, ticket)


def list_support_tickets(
    db: Session,
    employee_id: str | None = None,
    assignee_id: str | None = None,
    status: str | None = None,
) -> list[SupportRequestOut]:
    query = db.query(SupportRequest)
    if employee_id:
        query = query.filter(SupportRequest.employee_id == employee_id)
    if assignee_id:
        query = query.filter(SupportRequest.assignee_id == assignee_id)
    if status:
        query = query.filter(SupportRequest.status == status)

    tickets = query.order_by(SupportRequest.created_at.desc()).all()
    return [_to_out(db, t) for t in tickets]


def _append_answer_to_kb(
    db: Session, ticket: SupportRequest, section_title: str | None
) -> None:
    material: Material | None = None

    if ticket.block_id:
        block = db.get(LearningBlock, ticket.block_id)
        if block and block.source_material_id:
            material = db.get(Material, block.source_material_id)

    if not material:
        material = db.get(Material, "mat-faq-live")
        if not material:
            material = Material(
                id="mat-faq-live",
                title="Живая база знаний (ответы наставников)",
                raw_text="",
                sections=[],
            )
            db.add(material)
            db.flush()

    title = section_title or f"Ответ наставника: {ticket.question[:80]}"
    entry_text = f"Вопрос: {ticket.question}\nОтвет: {ticket.answer}"
    new_section = {
        "id": f"faq-{ticket.id}",
        "title": title,
        "text": entry_text,
    }

    material.sections = [*(material.sections or []), new_section]
    material.raw_text = (
        f"{material.raw_text}\n\n{title}\n{entry_text}".strip()
    )


def reply_to_ticket(
    db: Session,
    ticket_id: int,
    answer: str,
    save_to_kb: bool = False,
    kb_section_title: str | None = None,
) -> SupportRequestOut:
    ticket = db.get(SupportRequest, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Обращение не найдено")

    ticket.answer = answer
    ticket.answered_at = datetime.now(timezone.utc)
    ticket.status = "saved_to_kb" if save_to_kb else "answered"

    if save_to_kb:
        _append_answer_to_kb(db, ticket, kb_section_title)

    db.commit()
    db.refresh(ticket)
    return _to_out(db, ticket)


def escalate_ticket_manually(db: Session, ticket_id: int) -> SupportRequestOut:
    ticket = db.get(SupportRequest, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Обращение не найдено")
    if ticket.status != "open":
        raise HTTPException(status_code=400, detail="Эскалировать можно только открытое обращение")

    employee = db.get(User, ticket.employee_id)
    deputy = db.get(User, employee.deputy_id) if (employee and employee.deputy_id) else None

    if deputy and deputy.id != ticket.assignee_id and deputy.is_available:
        ticket.assignee_id = deputy.id
        ticket.escalated_to_deputy = True
        ticket.escalation_reason = "Эскалировано заместителю из-за отсутствия ответа"
    else:
        manager = db.query(User).filter(User.role == "manager").first()
        if not manager or manager.id == ticket.assignee_id:
            raise HTTPException(status_code=400, detail="Обращение уже находится у руководителя")
        ticket.assignee_id = manager.id
        ticket.escalated_to_deputy = True
        ticket.escalation_reason = "Эскалировано руководителю"

    db.commit()
    db.refresh(ticket)
    return _to_out(db, ticket)