from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.support.schemas import SupportCreateIn, SupportReplyIn, SupportRequestOut
from app.support.service import (
    create_support_ticket,
    escalate_ticket_manually,
    list_support_tickets,
    reply_to_ticket,
)

router = APIRouter(prefix="/support-requests", tags=["Support & Escalation"])


@router.post("", response_model=SupportRequestOut, status_code=201)
def create_request(payload: SupportCreateIn, db: Session = Depends(get_db)):
    return create_support_ticket(
        db=db,
        employee_id=payload.employee_id,
        question=payload.question,
        block_id=payload.block_id,
    )


@router.get("", response_model=list[SupportRequestOut])
def get_requests(
    employee_id: str | None = None,
    assignee_id: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    return list_support_tickets(
        db=db,
        employee_id=employee_id,
        assignee_id=assignee_id,
        status=status,
    )


@router.post("/{ticket_id}/reply", response_model=SupportRequestOut)
def reply_request(
    ticket_id: int, payload: SupportReplyIn, db: Session = Depends(get_db)
):
    return reply_to_ticket(
        db=db,
        ticket_id=ticket_id,
        answer=payload.answer,
        save_to_kb=payload.save_to_kb,
        kb_section_title=payload.kb_section_title,
    )


@router.post("/{ticket_id}/escalate", response_model=SupportRequestOut)
def escalate_request(ticket_id: int, db: Session = Depends(get_db)):
    return escalate_ticket_manually(db=db, ticket_id=ticket_id)