from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy import DateTime, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, Session
from app.core.database import Base, get_db
from app.users.models import User, Position
from app.core.config import settings

router = APIRouter(prefix="/company", tags=["Company"])

class Department(Base):
    __tablename__ = "company_departments"
    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title: Mapped[str] = mapped_column(String(150))
    responsibility: Mapped[str] = mapped_column(Text)
    level: Mapped[str] = mapped_column(String(50))
    color: Mapped[str] = mapped_column(String(30))

class CompanyDiagram(Base):
    __tablename__ = "company_diagrams"
    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title: Mapped[str] = mapped_column(String(150))
    nodes: Mapped[list] = mapped_column(JSON, default=list)
    edges: Mapped[list] = mapped_column(JSON, default=list)

class ColleagueProfile(Base):
    __tablename__ = "colleague_profiles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    joined_at: Mapped[str] = mapped_column(String(10))
    can_help: Mapped[list] = mapped_column(JSON, default=list)
    can_consult: Mapped[list] = mapped_column(JSON, default=list)

class DiagramUpdate(BaseModel):
    title: str
    nodes: list[dict]
    edges: list[dict]

@router.get("/diagram")
def get_diagram(db: Session = Depends(get_db)):
    diagram = db.get(CompanyDiagram, "main")
    if not diagram:
        raise HTTPException(404, "Схема компании не найдена")
    return {"id": diagram.id, "title": diagram.title, "nodes": diagram.nodes, "edges": diagram.edges}

@router.put("/diagram")
def save_diagram(payload: DiagramUpdate, x_manager_key: str = Header(default=""), db: Session = Depends(get_db)):
    if not settings.MANAGER_API_KEY:
        raise HTTPException(503, "Редактирование схемы не настроено")
    if x_manager_key != settings.MANAGER_API_KEY:
        raise HTTPException(403, "Нет доступа к редактированию схемы")
    ids = {n.get("id") for n in payload.nodes}
    if len(ids) != len(payload.nodes) or None in ids or any(e.get("source") not in ids or e.get("target") not in ids for e in payload.edges):
        raise HTTPException(422, "Некорректные узлы или связи")
    diagram = db.get(CompanyDiagram, "main") or CompanyDiagram(id="main", title=payload.title, nodes=[], edges=[])
    diagram.title, diagram.nodes, diagram.edges = payload.title, payload.nodes, payload.edges
    db.add(diagram)
    db.commit()
    return get_diagram(db)

@router.get("/departments")
def departments(db: Session = Depends(get_db)):
    return [{"id": d.id, "title": d.title, "responsibility": d.responsibility, "level": d.level, "color": d.color} for d in db.query(Department).order_by(Department.title)]

@router.get("/colleagues")
def colleagues(db: Session = Depends(get_db)):
    rows = db.query(User, Position, ColleagueProfile).outerjoin(Position, User.position_id == Position.id).outerjoin(ColleagueProfile, User.id == ColleagueProfile.user_id).all()
    return [{"id": u.id, "full_name": u.full_name, "role": u.role, "position": p.title if p else "", "department": p.department if p else "", "responsibilities": p.responsibilities if p else "", "contact_topics": u.contact_topics, "joined_at": profile.joined_at if profile else None, "can_help": profile.can_help if profile else [], "can_consult": profile.can_consult if profile else []} for u,p,profile in rows]

class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"
    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    event: Mapped[str] = mapped_column(String(80))
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class EventIn(BaseModel):
    employee_id: str
    event: str
    metadata: dict = {}

@router.post("/events", status_code=201)
def track_event(payload: EventIn, db: Session = Depends(get_db)):
    if not db.get(User, payload.employee_id):
        raise HTTPException(404, "Сотрудник не найден")
    db.add(AnalyticsEvent(employee_id=payload.employee_id, event=payload.event[:80], metadata_json=payload.metadata))
    db.commit()
    return {"ok": True}
