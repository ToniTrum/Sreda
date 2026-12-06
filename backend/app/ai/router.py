from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.exam import get_oral_exam_state, start_oral_exam, submit_oral_answer
from app.ai.schemas import (
    ChatRequestIn,
    ChatResponseOut,
    GenerateBlocksIn,
    GenerateBlocksOut,
    PublishBlocksIn,
    TrainingAnalyticsOut,
    OralExamAnswerIn,
    OralExamStartIn, 
    OralExamStateOut,
    CheckRoadmapIn,
    CheckRoadmapOut
)
from app.ai.service import (
    analyze_training_quality,
    ask_companion,
    generate_blocks_from_material,
    check_roadmap_completeness
)
from app.core.database import get_db

router = APIRouter(prefix="/ai", tags=["AI Companion & Generator"])


@router.post("/chat", response_model=ChatResponseOut)
def chat_with_companion(payload: ChatRequestIn, db: Session = Depends(get_db)):
    return ask_companion(
        db=db,
        employee_id=payload.employee_id,
        message=payload.message,
        block_id=payload.block_id,
    )


@router.post("/generate-blocks", response_model=GenerateBlocksOut)
def generate_blocks(payload: GenerateBlocksIn, db: Session = Depends(get_db)):
    return generate_blocks_from_material(
        db=db,
        material_id=payload.material_id,
        max_blocks=payload.max_blocks,
        save_to_db=payload.save_to_db,
        instructions=payload.instructions,
    )


@router.post("/publish-blocks", response_model=GenerateBlocksOut)
def publish_blocks(payload: PublishBlocksIn, db: Session = Depends(get_db)):
    from app.ai.generation import publish_generated_blocks
    return publish_generated_blocks(db, payload)


@router.get("/analytics", response_model=TrainingAnalyticsOut)
def get_training_analytics(db: Session = Depends(get_db)):
    """Аналитика проблемных блоков, частых вопросов и рекомендации по улучшению базы знаний."""
    return analyze_training_quality(db=db)


@router.post("/oral-exam/start", response_model=OralExamStateOut, status_code=201)
def oral_exam_start(payload: OralExamStartIn, db: Session = Depends(get_db)):
    return start_oral_exam(
        db=db,
        employee_id=payload.employee_id,
        task_id=payload.task_id,
        max_turns=payload.max_turns,
    )


@router.post("/oral-exam/{session_id}/answer", response_model=OralExamStateOut)
def oral_exam_answer(
    session_id: str, payload: OralExamAnswerIn, db: Session = Depends(get_db)
):
    return submit_oral_answer(
        db=db,
        session_id=session_id,
        answer_text=payload.answer_text,
        expected_turn=payload.expected_turn,
    )


@router.get("/oral-exam/{session_id}", response_model=OralExamStateOut)
def oral_exam_get(session_id: str, db: Session = Depends(get_db)):
    return get_oral_exam_state(db=db, session_id=session_id)


@router.post("/check-roadmap", response_model=CheckRoadmapOut)
def ai_check_roadmap(payload: CheckRoadmapIn, db: Session = Depends(get_db)):
    """ИИ-аудит полноты маршрута адаптации относительно базы знаний."""
    return check_roadmap_completeness(
        db=db,
        position_id=payload.position_id,
        material_id=payload.material_id,
    )