from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.users.models import Position, User
from app.users.schemas import (
    AvailabilityUpdate,
    BlueprintOut,
    PositionCreate,
    PositionOut,
    ReadinessUpdate,
    UserCreate,
    UserOut,
)

router = APIRouter(tags=["Users & Company"])


@router.get("/positions", response_model=list[PositionOut])
def list_positions(db: Session = Depends(get_db)):
    return db.query(Position).all()


@router.post("/positions", response_model=PositionOut, status_code=201)
def create_position(payload: PositionCreate, db: Session = Depends(get_db)):
    if db.get(Position, payload.id):
        raise HTTPException(status_code=400, detail="Должность с таким ID уже существует")
    position = Position(**payload.model_dump())
    db.add(position)
    db.commit()
    db.refresh(position)
    return position


@router.get("/users", response_model=list[UserOut])
def list_users(role: str | None = None, db: Session = Depends(get_db)):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.all()


@router.get("/users/{user_id}", response_model=UserOut)
def get_user(user_id: str, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    return user


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    if db.get(User, payload.id):
        raise HTTPException(status_code=400, detail="Пользователь с таким ID уже существует")
    user = User(**payload.model_dump())
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}/availability", response_model=UserOut)
def update_availability(
    user_id: str, payload: AvailabilityUpdate, db: Session = Depends(get_db)
):
    """Переключатель доступности наставника для проверки автозамещения."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    user.is_available = payload.is_available
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}/readiness", response_model=UserOut)
def update_readiness(
    user_id: str, payload: ReadinessUpdate, db: Session = Depends(get_db)
):
    """Фиксация итогового решения руководителя о готовности новичка."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    user.readiness_verdict = payload.verdict
    user.readiness_comment = payload.comment
    db.commit()
    db.refresh(user)
    return user


@router.get("/blueprint", response_model=BlueprintOut)
def get_company_blueprint(db: Session = Depends(get_db)):
    """Карта компании: должности, отделы и справочник, к кому по каким вопросам обращаться."""
    return BlueprintOut(
        company_name="Примконструкт",
        positions=db.query(Position).all(),
        colleagues=db.query(User).all(),
    )