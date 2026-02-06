from pathlib import Path

from fastapi import HTTPException

from ..core.config import ALLOWED_UPLOAD_EXTENSIONS, ALLOWED_UPLOAD_MIMETYPES, MAX_UPLOAD_SIZE


def validate_upload(contents: bytes, filename: str, content_type: str) -> None:
    """Validate uploaded file size, extension, and MIME type."""
    if len(contents) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {MAX_UPLOAD_SIZE // (1024 * 1024)}MB",
        )

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type not allowed. Allowed: {', '.join(ALLOWED_UPLOAD_EXTENSIONS)}",
        )

    if content_type not in ALLOWED_UPLOAD_MIMETYPES:
        raise HTTPException(
            status_code=400,
            detail=f"MIME type not allowed: {content_type}",
        )
