from pydantic import BaseModel, Field


class Attachment(BaseModel):
    """File attachment metadata."""

    name: str
    path: str
    type: str
    size: int


class AttachmentResponse(BaseModel):
    """Response for attachment upload."""

    name: str
    path: str
    type: str
    size: int


class AskRequest(BaseModel):
    """Request body for ask endpoint."""

    question: str
    thread_id: str = "default"
    debug: bool = False
    attachments: list[Attachment] | None = None


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    service: str


class ConfigResponse(BaseModel):
    """Backend configuration response."""

    sandbox_timeout: int
    max_iterations: int
    max_upload_size: int


class FilesResponse(BaseModel):
    """Response listing available files."""

    docs: list[str]
    images: list[str]
    videos: list[str]


class SandboxConnectResponse(BaseModel):
    url: str
    token: str


class ExportRequest(BaseModel):
    """Request body for report export."""

    reportId: str
    title: str
    html: str
    threadId: str


class ExportResponse(BaseModel):
    """Response for report export."""

    url: str | None = None
    error: str | None = None


class QueuedMedia(BaseModel):
    """Metadata for queued media content."""

    label: str = Field(description="Display label for this media")
    path: str = Field(description="File path in sandbox")
    group: str = Field(default="default", description="Group name for related media")
