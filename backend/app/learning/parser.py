import io
import re
from pathlib import Path
from fastapi import HTTPException, UploadFile
from pypdf import PdfReader

ALLOWED_DOC_EXTS = {".pdf", ".txt", ".md"}
HEADING_RE = re.compile(
    r"^(?:#{1,3}\s+.+|(?:\d+\.)+(?:\d+)?\s+[А-ЯЁA-Z][^\n]{2,110})$",
    re.MULTILINE,
)


def _clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _split_into_sections(raw_text: str, pages: list[str] | None = None) -> list[dict]:
    matches = list(HEADING_RE.finditer(raw_text))

    if len(matches) >= 2:
        sections: list[dict] = []
        intro = raw_text[: matches[0].start()].strip()
        if len(intro) >= 80:
            sections.append({"id": "sec-0", "title": "Введение", "text": intro})

        for idx, match in enumerate(matches, start=1):
            title = match.group(0).lstrip("#").strip()
            start = match.end()
            end = matches[idx].start() if idx < len(matches) else len(raw_text)
            body = raw_text[start:end].strip()
            if body:
                sections.append(
                    {
                        "id": f"sec-{idx}",
                        "title": title[:150],
                        "text": body,
                    }
                )
        if sections:
            return sections

    if pages:
        return [
            {
                "id": f"page-{idx}",
                "title": f"Страница {idx}",
                "text": page_text,
            }
            for idx, page_text in enumerate(pages, start=1)
            if page_text.strip()
        ]

    chunk_size = 1500
    chunks = [
        raw_text[i : i + chunk_size].strip()
        for i in range(0, len(raw_text), chunk_size)
    ]
    return [
        {"id": f"part-{idx}", "title": f"Раздел {idx}", "text": chunk}
        for idx, chunk in enumerate(chunks, start=1)
        if chunk
    ]


def parse_document_upload(file: UploadFile) -> tuple[str, list[dict]]:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_DOC_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Неподдерживаемый формат '{ext}'. Разрешены: {', '.join(sorted(ALLOWED_DOC_EXTS))}",
        )

    raw_bytes = file.file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Загруженный файл пуст")

    pages: list[str] | None = None

    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(raw_bytes))
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Не удалось прочитать PDF: {exc}")

        extracted_pages = [_clean_text(page.extract_text() or "") for page in reader.pages]
        pages = [p for p in extracted_pages if p]
        raw_text = _clean_text("\n\n".join(pages))
    else:
        try:
            raw_text = _clean_text(raw_bytes.decode("utf-8"))
        except UnicodeDecodeError:
            raw_text = _clean_text(raw_bytes.decode("cp1251", errors="ignore"))

    if len(raw_text) < 30:
        raise HTTPException(
            status_code=400,
            detail="Не удалось извлечь текст из файла. Возможно, это скан (картинка) без текстового слоя.",
        )

    sections = _split_into_sections(raw_text, pages=pages)
    return raw_text, sections