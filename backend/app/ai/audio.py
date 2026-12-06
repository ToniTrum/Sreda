from pathlib import Path
from fastapi import APIRouter, File, HTTPException, UploadFile
from openai import OpenAI
from app.core.config import settings

router = APIRouter(prefix="/ai", tags=["AI Companion & Generator"])


@router.post("/transcribe")
def transcribe(file: UploadFile = File(...)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".webm", ".mp4", ".m4a", ".ogg", ".wav", ".mp3"}:
        raise HTTPException(415, "Неподдерживаемый формат аудио")
    data = file.file.read(10 * 1024 * 1024 + 1)
    if not data or len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Нужна непустая запись до 10 МБ")
    key = settings.STT_API_KEY or settings.LLM_API_KEY
    if not key or key in ("sk-placeholder", "sk-your-key-here"):
        raise HTTPException(503, "Распознавание речи не настроено. Можно написать ответ вручную.")
    try:
        with OpenAI(api_key=key, base_url=settings.STT_BASE_URL or settings.LLM_BASE_URL,
                    timeout=60, max_retries=0) as client:
            result = client.audio.transcriptions.create(model=settings.STT_MODEL,
                file=("answer" + suffix, data, file.content_type or "application/octet-stream"), language="ru")
        text = result.text.strip()
    except Exception:
        raise HTTPException(503, "Не удалось распознать речь. Повторите распознавание или напишите ответ.")
    if not text:
        raise HTTPException(422, "Речь не распознана. Попробуйте говорить ближе к микрофону.")
    if len(text) > 8000:
        raise HTTPException(422, "Ответ слишком длинный. Запишите более короткий ответ.")
    return {"text": text}
