from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import Base, engine, get_db

from app.users import models as users_models
from app.learning import models as learning_models
from app.support import models as support_models
from app.ai import models as ai_models

from app.users.router import router as users_router
from app.learning.router import router as learning_router
from app.support.router import router as support_router
from app.ai.router import router as ai_router
from app.ai.audio import router as audio_router
from app.company import router as company_router

from pathlib import Path
from fastapi.staticfiles import StaticFiles

from pathlib import Path
from fastapi.staticfiles import StaticFiles


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Среда — API платформы адаптации",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

API_PREFIX = "/api/v1"
app.include_router(users_router, prefix=API_PREFIX)
app.include_router(learning_router, prefix=API_PREFIX)
app.include_router(support_router, prefix=API_PREFIX)
app.include_router(ai_router, prefix=API_PREFIX)
app.include_router(audio_router, prefix=API_PREFIX)
app.include_router(company_router, prefix=API_PREFIX)


@app.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
