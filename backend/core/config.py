from typing import Literal

import modal
from langchain_openai import ChatOpenAI

PYTHON_VERSION = "3.12"

COLOR = {
    "HEADER": "\033[95m",
    "BLUE": "\033[94m",
    "CYAN": "\033[36m",
    "GREEN": "\033[92m",
    "YELLOW": "\033[93m",
    "RED": "\033[91m",
    "ENDC": "\033[0m",
    "BOLD": "\033[1m",
}

DEFAULT_MODEL = "gpt-5.1-codex"
DEBUG_MODEL = "gpt-5.1-codex-max"
MULTIMODAL_MODEL = "gemini-3-pro-preview"

MediaType = Literal["image", "video", "audio", "long_output"]

MAX_ITERATIONS = 100

# Local paths (for Modal image building)
LOCAL_DOCS_PATH = "./data/docs"
LOCAL_IMAGES_PATH = "./data/images"
LOCAL_VIDEOS_PATH = "./data/videos"
REPORT_DSL_PATH = "./backend/utils/report_dsl.py"
VALIDATION_PATH = "./backend/utils/validation.py"
SANDBOX_TOOLS_PATH = "./backend/sandbox/runtime.py"

# Remote paths (inside sandbox)
REMOTE_DOCS_PATH = "/data/docs"
REMOTE_IMAGES_PATH = "/data/images"
REMOTE_VIDEOS_PATH = "/data/videos"

# Display queue files (for coding LLM viewing)
DISPLAY_IMAGES_FILE = "/data/.display/images.json"
DISPLAY_REPORTS_FILE = "/data/.display/reports.json"

# Pending queue files (for multimodal LLM analysis)
PENDING_IMAGES_FILE = "/data/.pending/images.json"
PENDING_VIDEO_FILE = "/data/.pending/video.json"
PENDING_AUDIO_FILE = "/data/.pending/audio.json"
PENDING_LONG_OUTPUT_FILE = "/data/.pending/long_output.json"

# Analysis output path
ANALYSIS_OUTPUT_PATH = "/data/.analysis/report.md"

# Sandbox settings
SANDBOX_TIMEOUT = 5000
# Upload settings
# 100MiB is the max size for modal file system api
MAX_UPLOAD_SIZE = 100 * 1024 * 1024
ALLOWED_UPLOAD_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".csv",
    ".json",
    ".txt",
    ".md",
}
ALLOWED_UPLOAD_MIMETYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "text/csv",
    "application/json",
    "text/plain",
    "text/markdown",
    "application/octet-stream",
}
REMOTE_UPLOADS_PATH = "/data/uploads"

IMAGE_MIME_TYPES = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
    ".svg": "image/svg+xml",
}

VIDEO_MIME_TYPES = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
    ".mkv": "video/x-matroska",
}

AUDIO_MIME_TYPES = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".flac": "audio/flac",
    ".aac": "audio/aac",
}

IMAGE_EXTENSIONS = set(IMAGE_MIME_TYPES.keys())
VIDEO_EXTENSIONS = set(VIDEO_MIME_TYPES.keys())
AUDIO_EXTENSIONS = set(AUDIO_MIME_TYPES.keys())

# GCS settings
GCS_BUCKET_NAME = "eval-benchmark"
GCS_PREFIX = "model_eval_agent"
GCS_CONTENT_TYPES = {**IMAGE_MIME_TYPES, **VIDEO_MIME_TYPES, **AUDIO_MIME_TYPES}

# Sandbox dependencies
SANDBOX_DEPENDENCIES = [
    "pandas>=2.0.0",
    "numpy>=1.24.0",
    "google-genai>=1.0.0",
    "Pillow>=10.0.0",
    "requests>=2.31.0",
    "python-dotenv>=1.0.0",
    "aiohttp>=3.9.0",
    "pydantic>=2.0.0",
    "torch>=2.0.0",
    "openai>=1.50.0",
    "fastapi>=0.100.0",
    "uvicorn>=0.20.0",
    "pyjwt>=2.8.0",
    "opencv-python>=4.8.0",
    "byteplus-python-sdk-v2>=3.0.0",
]

sandbox_image = (
    modal.Image.debian_slim(python_version=PYTHON_VERSION)
    .apt_install("git")
    .uv_pip_install(*SANDBOX_DEPENDENCIES)
    .env(
        {
            "PYTHONPATH": "/data/docs",
            "PYTHONDONTWRITEBYTECODE": "1",
        }
    )
    .add_local_file(
        "./backend/assets/fast_file_server.py", remote_path="/assets/fast_file_server.py"
    )
)

image = (
    modal.Image.debian_slim(python_version=PYTHON_VERSION)
    .uv_pip_install(
        "langchain>=0.3.0",
        "langchain-openai>=0.2.0",
        "langchain-google-genai>=2.0.0",
        "langgraph>=0.2.0",
        "openai>=1.50.0",
        "pandas>=2.0.0",
        "fastapi[standard]",
        "python-multipart",
        "google-cloud-storage>=2.14.0",
        "google-genai>=1.0.0",
    )
    .env(
        {
            "LANGSMITH_TRACING": "true",
            "LANGCHAIN_PROJECT": "model-eval-agent",
        }
    )
    .add_local_dir(
        LOCAL_DOCS_PATH,
        remote_path=REMOTE_DOCS_PATH,
        ignore=["**/__pycache__/**", ".DS_Store"],
    )
    .add_local_dir(LOCAL_IMAGES_PATH, remote_path=REMOTE_IMAGES_PATH)
    .add_local_dir(LOCAL_VIDEOS_PATH, remote_path=REMOTE_VIDEOS_PATH)
    .add_local_file(REPORT_DSL_PATH, remote_path=f"{REMOTE_DOCS_PATH}/report_dsl.py")
    .add_local_file(VALIDATION_PATH, remote_path=f"{REMOTE_DOCS_PATH}/validation.py")
    .add_local_file(SANDBOX_TOOLS_PATH, remote_path=f"{REMOTE_DOCS_PATH}/sandbox_tools.py")
)


def get_sandbox_dependencies_str() -> str:
    """Generate dependency string for prompt template."""
    return ", ".join(SANDBOX_DEPENDENCIES)


def get_llm(debug: bool = False):
    """Get the appropriate LLM based on debug mode."""
    model = DEBUG_MODEL if debug else DEFAULT_MODEL
    return ChatOpenAI(
        model=model,
        verbosity="medium",
        reasoning={"effort": "low", "summary": "detailed"},
        output_version="responses/v1",
        max_retries=3,
    )
