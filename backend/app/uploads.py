"""Приём и сохранение загружаемых изображений (общий код для фото питомцев и объявлений)."""

import uuid
from pathlib import Path

from fastapi import UploadFile

from app.config import get_settings
from app.crud import AppError

ALLOWED_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


async def read_image(file: UploadFile) -> tuple[bytes, str]:
    """Проверяет тип и размер файла. Возвращает (содержимое, расширение)."""
    settings = get_settings()
    extension = ALLOWED_TYPES.get(file.content_type or "")
    if extension is None:
        raise AppError(415, "Допустимы только изображения JPEG, PNG или WebP")

    content = await file.read(settings.max_upload_bytes + 1)
    if len(content) > settings.max_upload_bytes:
        raise AppError(413, f"Файл больше {settings.max_upload_mb} МБ")
    if not content:
        raise AppError(400, "Файл пустой")
    return content, extension


def save_bytes(content: bytes, extension: str) -> str:
    """Записывает файл в папку загрузок под случайным именем, возвращает URL вида /uploads/<имя>."""
    upload_dir = Path(get_settings().upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{extension}"
    (upload_dir / filename).write_bytes(content)
    return f"/uploads/{filename}"


def remove_by_url(url: str) -> None:
    """Удаляет файл по его URL (если это загруженный файл, а не внешняя ссылка)."""
    if url.startswith("/uploads/"):
        (Path(get_settings().upload_dir) / Path(url).name).unlink(missing_ok=True)
