from pathlib import Path
import shutil
import uuid

from fastapi import APIRouter, Depends, HTTPException, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.learning.models import (
    EmployeeRoadmapStep,
    LearningBlock,
    Material,
    PositionRoadmapItem,
    Task,
    Attempt
)
from app.learning.schemas import (
    AssignRoadmapIn,
    MediaItem,
    BlockCreate,
    BlockDetailForEmployeeOut,
    BlockOut,
    EmployeeRoadmapOut,
    EmployeeStepOut,
    MaterialCreate,
    MaterialOut,
    RoadmapTemplateSetIn,
    TaskCreate,
    TaskManagerOut,
    TaskPublicOut,
    AttemptOut,
    AttemptSubmitIn,
    CompleteBlockIn,
    EmployeeReportOut,
    ManagerVerifyIn,
    BlockManageOut, 
    BlockUpdate, 
    ManagerOverviewOut, 
    PositionRoadmapItemOut, 
    TaskUpdate
)
from app.learning.service import (
    build_employee_report,
    check_and_complete_block,
    submit_task_attempt,
    verify_attempt_by_manager,
    build_manager_overview,
    delete_block_safely, 
    delete_task_safely
)
from app.learning.parser import parse_document_upload
from app.users.models import Position, User

router = APIRouter(tags=["Learning & Constructor"])

UPLOAD_DIR = Path("uploads")
ALLOWED_IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_VIDEOS = {".mp4", ".webm", ".mov"}


@router.get("/materials", response_model=list[MaterialOut])
def list_materials(db: Session = Depends(get_db)):
    return db.query(Material).all()


@router.post("/materials", response_model=MaterialOut, status_code=201)
def create_material(payload: MaterialCreate, db: Session = Depends(get_db)):
    if db.get(Material, payload.id):
        raise HTTPException(status_code=400, detail="Материал с таким ID уже существует")
    material = Material(**payload.model_dump())
    db.add(material)
    db.commit()
    db.refresh(material)
    return material


@router.get("/blocks", response_model=list[BlockOut])
def list_blocks(db: Session = Depends(get_db)):
    return db.query(LearningBlock).all()


@router.post("/blocks", response_model=BlockOut, status_code=201)
def create_block(payload: BlockCreate, db: Session = Depends(get_db)):
    if db.get(LearningBlock, payload.id):
        raise HTTPException(status_code=400, detail="Блок с таким ID уже существует")
    block = LearningBlock(**payload.model_dump())
    db.add(block)
    db.commit()
    db.refresh(block)
    return block


@router.get("/blocks/{block_id}", response_model=BlockDetailForEmployeeOut)
def get_block_for_employee(block_id: str, db: Session = Depends(get_db)):
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Учебный блок не найден")
    tasks = db.query(Task).filter(Task.block_id == block_id).all()
    return BlockDetailForEmployeeOut(
        **BlockOut.model_validate(block).model_dump(),
        tasks=[TaskPublicOut.model_validate(t) for t in tasks],
    )


@router.post("/tasks", response_model=TaskManagerOut, status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    if not db.get(LearningBlock, payload.block_id):
        raise HTTPException(status_code=404, detail="Указанный учебный блок не найден")
    if db.get(Task, payload.id):
        raise HTTPException(status_code=400, detail="Задание с таким ID уже существует")
    task = Task(**payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.put("/positions/{position_id}/roadmap")
def set_position_roadmap(
    position_id: str, payload: RoadmapTemplateSetIn, db: Session = Depends(get_db)
):
    if not db.get(Position, position_id):
        raise HTTPException(status_code=404, detail="Должность не найдена")

    db.query(PositionRoadmapItem).filter(
        PositionRoadmapItem.position_id == position_id
    ).delete()

    for item in payload.items:
        if not db.get(LearningBlock, item.block_id):
            raise HTTPException(status_code=404, detail=f"Блок {item.block_id} не найден")
        db.add(
            PositionRoadmapItem(
                position_id=position_id,
                block_id=item.block_id,
                order_index=item.order_index,
                is_blocking=item.is_blocking,
            )
        )
    db.commit()
    return {"position_id": position_id, "blocks_count": len(payload.items)}


@router.post("/employees/{employee_id}/assign-roadmap", response_model=EmployeeRoadmapOut)
def assign_roadmap_to_employee(
    employee_id: str, payload: AssignRoadmapIn, db: Session = Depends(get_db)
):
    employee = db.get(User, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    target_position_id = payload.position_id or employee.position_id
    if not target_position_id:
        raise HTTPException(status_code=400, detail="У сотрудника не указана должность")

    employee.position_id = target_position_id

    template_items = (
        db.query(PositionRoadmapItem)
        .filter(PositionRoadmapItem.position_id == target_position_id)
        .order_by(PositionRoadmapItem.order_index)
        .all()
    )
    if not template_items:
        raise HTTPException(status_code=404, detail="Для этой должности ещё не настроен маршрут")

    db.query(EmployeeRoadmapStep).filter(
        EmployeeRoadmapStep.employee_id == employee_id
    ).delete()

    blocked_further = False
    for item in template_items:
        status = "locked" if blocked_further else "available"
        db.add(
            EmployeeRoadmapStep(
                employee_id=employee_id,
                block_id=item.block_id,
                order_index=item.order_index,
                is_blocking=item.is_blocking,
                status=status,
            )
        )
        if item.is_blocking:
            blocked_further = True

    db.commit()
    return get_employee_roadmap(employee_id=employee_id, db=db)


@router.get("/employees/{employee_id}/roadmap", response_model=EmployeeRoadmapOut)
def get_employee_roadmap(employee_id: str, db: Session = Depends(get_db)):
    employee = db.get(User, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    rows = (
        db.query(EmployeeRoadmapStep, LearningBlock)
        .join(LearningBlock, EmployeeRoadmapStep.block_id == LearningBlock.id)
        .filter(EmployeeRoadmapStep.employee_id == employee_id)
        .order_by(EmployeeRoadmapStep.order_index)
        .all()
    )

    steps = [
        EmployeeStepOut(
            step_id=step.id,
            block_id=block.id,
            module_title=block.module_title,
            block_title=block.title,
            block_type=block.block_type,
            order_index=step.order_index,
            is_blocking=step.is_blocking,
            status=step.status,
        )
        for step, block in rows
    ]

    total = len(steps)
    completed = sum(1 for s in steps if s.status == "completed")
    progress = round((completed / total) * 100) if total else 0

    return EmployeeRoadmapOut(
        employee_id=employee_id,
        position_id=employee.position_id,
        total_steps=total,
        completed_steps=completed,
        progress_percent=progress,
        steps=steps,
    )


@router.post("/tasks/{task_id}/submit", response_model=AttemptOut)
def submit_attempt(
    task_id: str, payload: AttemptSubmitIn, db: Session = Depends(get_db)
):
    return submit_task_attempt(
        db=db,
        employee_id=payload.employee_id,
        task_id=task_id,
        user_answer=payload.user_answer,
    )


@router.post("/blocks/{block_id}/complete", response_model=EmployeeRoadmapOut)
def complete_block_manually(
    block_id: str, payload: CompleteBlockIn, db: Session = Depends(get_db)
):
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Блок не найден")

    check_and_complete_block(db=db, employee_id=payload.employee_id, block_id=block_id)
    db.commit()
    return get_employee_roadmap(employee_id=payload.employee_id, db=db)


@router.get("/employees/{employee_id}/attempts", response_model=list[AttemptOut])
def list_employee_attempts(employee_id: str, db: Session = Depends(get_db)):
    return (
        db.query(Attempt)
        .filter(Attempt.employee_id == employee_id)
        .order_by(Attempt.created_at.desc())
        .all()
    )


@router.patch("/attempts/{attempt_id}/verify", response_model=AttemptOut)
def verify_attempt(
    attempt_id: int, payload: ManagerVerifyIn, db: Session = Depends(get_db)
):
    return verify_attempt_by_manager(
        db=db,
        attempt_id=attempt_id,
        score=payload.score,
        passed=payload.passed,
        comment=payload.comment,
    )


@router.get("/employees/{employee_id}/report", response_model=EmployeeReportOut)
def get_employee_report(employee_id: str, db: Session = Depends(get_db)):
    return build_employee_report(db=db, employee_id=employee_id)


@router.post("/media/upload", response_model=MediaItem, status_code=201)
def upload_media(
    file: UploadFile = File(...),
    title: str = Form(""),
    caption: str = Form(""),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext in ALLOWED_IMAGES:
        media_type = "image"
    elif ext in ALLOWED_VIDEOS:
        media_type = "video"
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Неподдерживаемый формат '{ext}'. Разрешены фото {ALLOWED_IMAGES} и видео {ALLOWED_VIDEOS}",
        )

    UPLOAD_DIR.mkdir(exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / unique_name

    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return MediaItem(
        type=media_type,
        url=f"/uploads/{unique_name}",
        title=title or (file.filename or unique_name),
        caption=caption,
    )


@router.post("/blocks/{block_id}/media", response_model=BlockOut)
def attach_media_to_block(
    block_id: str, payload: MediaItem, db: Session = Depends(get_db)
):
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Учебный блок не найден")

    block.media_items = [*(block.media_items or []), payload.model_dump()]
    db.commit()
    db.refresh(block)
    return block


@router.post("/materials/upload", response_model=MaterialOut, status_code=201)
def upload_material_file(
    file: UploadFile = File(...),
    title: str = Form(""),
    db: Session = Depends(get_db),
):
    raw_text, sections = parse_document_upload(file)

    doc_title = title.strip() or Path(file.filename or "Документ").stem
    material = Material(
        id=f"mat-{uuid.uuid4().hex[:8]}",
        title=doc_title,
        raw_text=raw_text,
        sections=sections,
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    return material


@router.get("/blocks/{block_id}/manage", response_model=BlockManageOut)
def get_block_for_manager(block_id: str, db: Session = Depends(get_db)):
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Учебный блок не найден")
    tasks = db.query(Task).filter(Task.block_id == block_id).all()
    return BlockManageOut(
        **BlockOut.model_validate(block).model_dump(),
        tasks=[TaskManagerOut.model_validate(t) for t in tasks],
    )


@router.patch("/blocks/{block_id}", response_model=BlockOut)
def update_block(block_id: str, payload: BlockUpdate, db: Session = Depends(get_db)):
    block = db.get(LearningBlock, block_id)
    if not block:
        raise HTTPException(status_code=404, detail="Учебный блок не найден")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(block, field, value)

    db.commit()
    db.refresh(block)
    return block


@router.delete("/blocks/{block_id}", status_code=204)
def delete_block(block_id: str, db: Session = Depends(get_db)):
    delete_block_safely(db=db, block_id=block_id)


@router.patch("/tasks/{task_id}", response_model=TaskManagerOut)
def update_task(task_id: str, payload: TaskUpdate, db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Задание не найдено")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, db: Session = Depends(get_db)):
    delete_task_safely(db=db, task_id=task_id)


@router.get("/positions/{position_id}/roadmap", response_model=list[PositionRoadmapItemOut])
def get_position_roadmap(position_id: str, db: Session = Depends(get_db)):
    if not db.get(Position, position_id):
        raise HTTPException(status_code=404, detail="Должность не найдена")

    rows = (
        db.query(PositionRoadmapItem, LearningBlock)
        .join(LearningBlock, PositionRoadmapItem.block_id == LearningBlock.id)
        .filter(PositionRoadmapItem.position_id == position_id)
        .order_by(PositionRoadmapItem.order_index)
        .all()
    )
    return [
        PositionRoadmapItemOut(
            block_id=block.id,
            module_title=block.module_title,
            block_title=block.title,
            block_type=block.block_type,
            order_index=item.order_index,
            is_blocking=item.is_blocking,
        )
        for item, block in rows
    ]


@router.get("/manager/overview", response_model=ManagerOverviewOut)
def get_manager_overview(db: Session = Depends(get_db)):
    return build_manager_overview(db=db)