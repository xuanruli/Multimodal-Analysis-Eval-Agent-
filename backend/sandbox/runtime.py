import json
import os
from pathlib import Path
from typing import Literal

_DISPLAY_IMAGES_FILE = Path("/data/.display/images.json")
_PENDING_FILES = {
    "image": Path("/data/.pending/images.json"),
    "video": Path("/data/.pending/video.json"),
    "audio": Path("/data/.pending/audio.json"),
    "long_output": Path("/data/.pending/long_output.json"),
}


def _load_json(file_path: Path) -> list:
    if file_path.exists():
        try:
            return json.loads(file_path.read_text())
        except json.JSONDecodeError:
            return []
    return []


def _ensure_parent_dir(file_path: Path) -> None:
    file_path.parent.mkdir(parents=True, exist_ok=True)


def read_image(label: str, path: str) -> None:
    """Queue an image for immediate reading instead of for multimodal analysis.

    Use this when you want to quickly check an image.
    The image will appear in the next message.

    Args:
        label: Display label for the image.
        path: Path to the image file in the sandbox.
    """
    _ensure_parent_dir(_DISPLAY_IMAGES_FILE)
    items = _load_json(_DISPLAY_IMAGES_FILE)
    items.append({"label": label, "path": path})
    _DISPLAY_IMAGES_FILE.write_text(json.dumps(items))
    print(f"[Display Image] {label} → {path}")


def queue_for_analysis(
    label: str,
    path: str,
    media_type: Literal["image", "video", "audio", "long_output"],
    group: str = "default",
) -> None:
    """Queue multimodal content for multimodal reasoning model analysis.

    Use this to queue images, videos, audio, or long text outputs for
    comprehensive analysis by the multimodal reasoning model.

    Args:
        label: Display label for this content.
        path: Path to the file in the sandbox.
        media_type: Type of media - "image", "video", "audio", or "long_output".
        group: Group name to organize related items (e.g., "evaluation_report_name").
    """
    if media_type not in _PENDING_FILES:
        print(f"[Error] Invalid media_type '{media_type}'")
        print(f"  Valid types: {list(_PENDING_FILES.keys())}")
        return

    pending_file = _PENDING_FILES[media_type]
    _ensure_parent_dir(pending_file)
    items = _load_json(pending_file)
    items.append({"label": label, "path": path, "group": group})
    pending_file.write_text(json.dumps(items))
    print(f"[Queued for Analysis] ({media_type}) {label} → {path} [group: {group}]")


def list_dir(path: str) -> None:
    """List directory contents.

    Args:
        path: Directory path to list.
    """
    entries = sorted(os.listdir(path))
    for entry in entries:
        full_path = os.path.join(path, entry)
        if os.path.isdir(full_path):
            print(f"  Directory: {entry}/")
        else:
            size = os.path.getsize(full_path)
            print(f"  File: {entry} ({size:,} bytes)")


def read_file(path: str) -> None:
    """Read and print a text file.

    Args:
        path: File path to read.
    """
    with open(path) as f:
        content = f.read()
    print(content)


def write_file(path: str, content: str) -> None:
    """Write content to a file.

    Args:
        path: File path to write to.
        content: Content to write.
    """
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(content)
    print(f"[Written: {path}] ({len(content)} bytes)")
