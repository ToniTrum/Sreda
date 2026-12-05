from fastapi import APIRouter

router = APIRouter(prefix="/support", tags=["Support"])


@router.get("/ping")
def ping_support():
    return {"module": "support", "status": "ready"}