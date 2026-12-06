"""OCR only for PDF pages without usable embedded text; no document code is executed."""
import os
import shutil
import subprocess
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from fastapi import HTTPException


def recognize_pdf_pages(raw_bytes: bytes, page_numbers: list[int]) -> dict[int, str]:
    renderer = shutil.which(os.environ.get("PDFTOPPM_CMD", "pdftoppm"))
    recognizer = shutil.which(os.environ.get("TESSERACT_CMD", "tesseract"))
    if not renderer or not recognizer:
        raise HTTPException(503, "PDF содержит сканы. На сервере требуется OCR: Poppler и Tesseract с языками rus+eng. В Docker-сборке они устанавливаются автоматически.")
    deadline = time.monotonic() + 180
    with tempfile.TemporaryDirectory(prefix="sreda-ocr-") as temp:
        source = Path(temp) / "source.pdf"
        source.write_bytes(raw_bytes)

        def run(command):
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(command, 180)
            return subprocess.run(command, capture_output=True, check=True, timeout=min(remaining, 45))

        def recognize(number):
            prefix = Path(temp) / f"page-{number}"
            run([renderer, "-f", str(number), "-l", str(number), "-singlefile", "-scale-to", "2400", "-png", str(source), str(prefix)])
            result = run([recognizer, str(prefix) + ".png", "stdout", "-l", "rus+eng", "--psm", "3"])
            return number, result.stdout.decode("utf-8", errors="replace").strip()

        try:
            with ThreadPoolExecutor(max_workers=2) as pool:
                return dict(pool.map(recognize, page_numbers))
        except subprocess.TimeoutExpired:
            raise HTTPException(422, "Распознавание заняло слишком много времени. Разделите PDF на меньшие файлы.")
        except (subprocess.CalledProcessError, OSError):
            raise HTTPException(422, "Не удалось распознать PDF. Проверьте качество скана и наличие русского языка OCR на сервере.")
