import base64
import shutil
import subprocess
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageFilter, ImageOps
from pypdf import PdfReader

from backend.config import settings

FORMATS = {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG", ".webp": "WEBP"}


def png(image):
    output = BytesIO()
    image.save(output, "PNG")
    return output.getvalue()


def read_document(file: UploadFile, preview=False):
    name = Path((file.filename or "").replace("\\", "/")).name
    ext = Path(name).suffix.lower()
    if len(name.encode()) > 255 or ext not in {*FORMATS, ".pdf"}:
        raise HTTPException(
            400, "Choose a PDF, PNG, JPEG or WebP file with a shorter name."
        )
    limit = settings.MAX_FILE_SIZE_MB * 1024**2
    raw = file.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, f"File exceeds {settings.MAX_FILE_SIZE_MB} MB.")
    stages = {}
    text = ""
    try:
        if ext == ".pdf":
            if not raw.startswith(b"%PDF-"):
                raise ValueError
            pdf = PdfReader(BytesIO(raw))
            if pdf.is_encrypted or not 1 <= len(pdf.pages) <= 40:
                raise HTTPException(422, "Use an unencrypted PDF of 1 to 40 pages.")
            pages = []
            for page in pdf.pages:
                pages.append(page.extract_text() or "")
                if sum(map(len, pages)) > 150000:
                    raise HTTPException(413, "Too much PDF text. Split the file.")
            text = "\n".join(pages).strip()
            if not text and not any(page.get("/Resources") for page in pdf.pages):
                raise ValueError
            mime = "application/pdf"
        else:
            with Image.open(BytesIO(raw), formats=[FORMATS[ext]]) as source:
                if source.width * source.height > 16000000 or getattr(
                    source, "is_animated", False
                ):
                    raise HTTPException(422, "Use a single image up to 16 megapixels.")
                gray = ImageOps.exif_transpose(source).convert("L")
                mime = Image.MIME[source.format]
            if gray.getextrema()[0] == gray.getextrema()[1]:
                raise HTTPException(422, "The image appears blank.")
            gray.thumbnail((2400, 2400))
            enhanced = ImageOps.autocontrast(gray.filter(ImageFilter.MedianFilter(3)))
            if shutil.which("tesseract"):
                try:
                    result = subprocess.run(
                        ["tesseract", "stdin", "stdout", "-l", "eng"],
                        input=png(enhanced),
                        capture_output=True,
                        timeout=15,
                        check=True,
                    )
                    text = result.stdout.decode().strip()[:150000]
                except (OSError, subprocess.SubprocessError):
                    pass  # Original image remains available for multimodal analysis.
            if preview:
                for label, image in [
                    ("Grayscale", gray),
                    ("Median filter and contrast", enhanced),
                ]:
                    image.thumbnail((520, 520))
                    stages[label] = base64.b64encode(png(image)).decode()
    except HTTPException:
        raise
    except Exception:  # noqa: BLE001 - parser exceptions can contain patient text
        raise HTTPException(422, "Unreadable document or file type mismatch.") from None
    return name, raw, mime, text, stages
