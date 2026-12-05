from fastapi import APIRouter

router = APIRouter(prefix="/learning", tags=["Learning"])


@router.get("/ping")
def ping_learning():
    return {"module": "learning", "status": "ready"}