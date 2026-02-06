import asyncio
import base64
import json
from pathlib import Path

import modal
from google.genai import types

from ..core.config import (
    AUDIO_MIME_TYPES,
    COLOR,
    DISPLAY_IMAGES_FILE,
    DISPLAY_REPORTS_FILE,
    IMAGE_MIME_TYPES,
    PENDING_AUDIO_FILE,
    PENDING_IMAGES_FILE,
    PENDING_LONG_OUTPUT_FILE,
    PENDING_VIDEO_FILE,
    VIDEO_MIME_TYPES,
)


class MediaLoader:
    """Media handler for coding llm and multimodal llm."""

    def __init__(self, sandbox: modal.Sandbox):
        """Init."""
        self.sandbox = sandbox

    async def _read_file(self, path: str, mode: str = "rb") -> bytes | str | None:
        try:
            async with self.sandbox.open(path, mode) as f:
                return await f.read.aio()
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Failed to read {path}: {e}{COLOR['ENDC']}")
            return None

    async def drain_queue(self, file_path: str) -> list[dict]:
        """Read file and clear it."""
        try:
            async with self.sandbox.open(file_path, "r") as f:
                content = await f.read.aio()
                items = json.loads(content)
            self.sandbox.exec("rm", "-f", file_path).wait()
            return items
        except FileNotFoundError:
            return []
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Failed to drain {file_path}: {e}{COLOR['ENDC']}")
            return []

    async def pop_display_image(self, path: str) -> dict | None:
        """Load display image for coding llm immediate viewing."""
        suffix = Path(path).suffix.lower()
        if suffix not in IMAGE_MIME_TYPES:
            print(f"{COLOR['YELLOW']}  Unsupported image type: {suffix}{COLOR['ENDC']}")
            return None

        print(f"{COLOR['BLUE']}  Loading immediate display image: {path}{COLOR['ENDC']}")
        raw_data = await self._read_file(path, "rb")
        if raw_data is None:
            return None

        image_data = base64.standard_b64encode(raw_data).decode("utf-8")
        mime_type = IMAGE_MIME_TYPES[suffix]

        return {
            "path": path,
            "mime_type": mime_type,
            "data_url": f"data:{mime_type};base64,{image_data}",
        }

    async def pop_display_images(self) -> list[dict]:
        """Pop all images for coding llm immediate viewing."""
        print(f"{COLOR['BLUE']}  Checking for display images...{COLOR['ENDC']}")

        items = await self.drain_queue(DISPLAY_IMAGES_FILE)
        if not items:
            return []

        tasks = [self.pop_display_image(item["path"]) for item in items]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        loaded = []
        for item, result in zip(items, results, strict=False):
            if isinstance(result, Exception):
                print(f"{COLOR['RED']}  Failed: {result}{COLOR['ENDC']}")
            elif result is not None:
                result["label"] = item.get("label", "Image")
                loaded.append(result)

        print(f"{COLOR['GREEN']}  Loaded {len(loaded)} display images{COLOR['ENDC']}")
        return loaded

    async def pop_display_reports(self) -> list[str]:
        """Pop display reports for coding llm immediate viewing."""
        items = await self.drain_queue(DISPLAY_REPORTS_FILE)
        return [item.get("content", "") for item in items if item.get("content")]

    async def _load_gemini_bytes(
        self,
        path: str,
        mime_types: dict,
    ) -> tuple[bytes, str] | None:
        suffix = Path(path).suffix.lower()
        if suffix not in mime_types:
            print(f"{COLOR['YELLOW']}  Unsupported type: {suffix}{COLOR['ENDC']}")
            return None

        raw_data = await self._read_file(path, "rb")
        if raw_data is None:
            return None

        return (raw_data, mime_types[suffix])

    async def load_gemini_part(
        self,
        item: dict,
        mime_types: dict,
        label_type: str,
    ) -> types.Part | None:
        """Load Gemini part for multimodal llm analysis."""
        label = item.get("label", label_type)
        path = item.get("path")
        group = item.get("group", "default")

        result = await self._load_gemini_bytes(path, mime_types)
        if result:
            data, mime_type = result
            print(
                f"{COLOR['GREEN']}  Feed to reasoning: [{group}] {label} → {path} ({len(data)} bytes){COLOR['ENDC']}"
            )
            text_label = types.Part.from_text(text=f"\n=== (Group: {group}) {label} ({path}) ===")
            media_part = types.Part.from_bytes(data=data, mime_type=mime_type)
            return [text_label, media_part]
        else:
            print(
                f"{COLOR['RED']}  Failed to feed to reasoning: [{group}] {label} → {path} (failed){COLOR['ENDC']}"
            )
        return None

    async def load_gemini_media(
        self,
        images: list[dict],
        videos: list[dict],
        audio: list[dict],
    ) -> list[types.Part]:
        """Load Gemini media for multimodal llm analysis."""
        tasks = [
            *[self.load_gemini_part(img, IMAGE_MIME_TYPES, "Image") for img in images],
            *[self.load_gemini_part(vid, VIDEO_MIME_TYPES, "Video") for vid in videos],
            *[self.load_gemini_part(aud, AUDIO_MIME_TYPES, "Audio") for aud in audio],
        ]

        results = await asyncio.gather(*tasks, return_exceptions=True)
        parts = []
        for r in results:
            if isinstance(r, list):
                parts.extend(r)
        return parts

    async def load_gemini_text(self, long_outputs: list[dict]) -> list[str]:
        """Load Gemini text for multimodal llm analysis."""

        async def load_item(item: dict) -> str | None:
            label = item.get("label", "Long Output")
            path = item.get("path", "")
            group = item.get("group", "default")
            text = await self._read_file(path, "r")
            if text:
                return f"### {label}\n```\n{text}\n```"
            return None

        results = await asyncio.gather(
            *[load_item(item) for item in long_outputs],
            return_exceptions=True,
        )
        return [r for r in results if isinstance(r, str)]

    async def drain_all_pending_queues(
        self,
    ) -> tuple[list[dict], list[dict], list[dict], list[dict]]:
        """Drain all pending files for multimodal llm analysis."""
        results = await asyncio.gather(
            self.drain_queue(PENDING_IMAGES_FILE),
            self.drain_queue(PENDING_VIDEO_FILE),
            self.drain_queue(PENDING_AUDIO_FILE),
            self.drain_queue(PENDING_LONG_OUTPUT_FILE),
        )
        return results[0], results[1], results[2], results[3]
