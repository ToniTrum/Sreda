from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.schemas import (
    ChatRequestIn,
    ChatResponseOut,
    GenerateBlocksIn,
    GenerateBlocksOut,
    TrainingAnalyticsOut,
)
from app.ai.service import (
    analyze_training_quality,
    ask_companion,
    generate_blocks_from_material,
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
    )


@router.get("/analytics", response_model=TrainingAnalyticsOut)
def get_training_analytics(db: Session = Depends(get_db)):
    """Аналитика проблемных блоков, частых вопросов и рекомендации по улучшению базы знаний."""
    return analyze_training_quality(db=db)