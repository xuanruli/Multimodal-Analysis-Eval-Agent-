from __future__ import annotations

import os
import re
from collections.abc import Callable
from typing import TYPE_CHECKING

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".avi", ".mkv"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"}

if TYPE_CHECKING:
    from .report_dsl import Rendering

_VALIDATORS: dict[str, Callable[[Rendering], None]] = {}


def validator(*component_types: str) -> Callable:
    """Register a validator for one or more component types."""

    def decorator(fn: Callable[[Rendering], None]) -> Callable[[Rendering], None]:
        for ctype in component_types:
            _VALIDATORS[ctype] = fn
        return fn

    return decorator


def validate_rendering(r: Rendering) -> None:
    """Dispatch to type-specific validator."""
    if r.type in _VALIDATORS:
        _VALIDATORS[r.type](r)


def _validate_media_file(path: str | None, media_type: str, valid_extensions: set[str]) -> None:
    """Common validation for media files."""
    if path is None:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: {media_type} path is None.\nFix: Provide a valid file path."
        )

    if not os.path.exists(path):
        raise FileNotFoundError(
            f"A2UI_VALIDATION_ERROR: {media_type} file not found: {path}\n"
            f"Fix: Check the path is correct and file was saved successfully."
        )

    ext = os.path.splitext(path)[1].lower()
    if ext not in valid_extensions:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: {media_type} has invalid extension '{ext}'.\n"
            f"Fix: Use one of: {', '.join(sorted(valid_extensions))}"
        )

    if os.path.getsize(path) == 0:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: {media_type} file is empty (0 bytes): {path}\n"
            f"Fix: Ensure the file was written correctly."
        )


@validator("image")
def _validate_image(r: Rendering) -> None:
    """Validate image component."""
    _validate_media_file(r.path, "Image", IMAGE_EXTENSIONS)


@validator("video")
def _validate_video(r: Rendering) -> None:
    """Validate video component."""
    _validate_media_file(r.path, "Video", VIDEO_EXTENSIONS)


@validator("audio")
def _validate_audio(r: Rendering) -> None:
    """Validate audio component."""
    _validate_media_file(r.path, "Audio", AUDIO_EXTENSIONS)


@validator("table")
def _validate_table(r: Rendering) -> None:
    """Validate table component - check row/header dimension consistency."""
    if r.rows is None:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Table rows is None.\n"
            "Fix: Provide a list of rows, e.g., table([[1, 2], [3, 4]])"
        )

    if len(r.rows) == 0:
        return

    if r.headers is not None and len(r.headers) > 0:
        header_count = len(r.headers)
        for i, row in enumerate(r.rows):
            if len(row) != header_count:
                raise ValueError(
                    f"A2UI_VALIDATION_ERROR: Table row {i} has {len(row)} columns, "
                    f"but headers specify {header_count} columns.\n"
                    f"Fix: Ensure each row has exactly {header_count} values to match headers."
                )


@validator("chart")
def _validate_chart(r: Rendering) -> None:
    """Validate chart component - check data structure and numeric values."""
    if r.data is None:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Chart data is None.\n"
            "Fix: Provide chart data, e.g., bar_chart([{'name': 'A', 'value': 10}])"
        )

    if len(r.data) == 0:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Chart data is empty.\nFix: Provide at least one data point."
        )

    for i, dp in enumerate(r.data):
        if not dp.name:
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Chart data point at index {i} has empty name.\n"
                f"Fix: Each data point must have a non-empty 'name' for the X-axis label."
            )

        if not isinstance(dp.value, (int, float)):
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Chart data point '{dp.name}' "
                f"has non-numeric value: {dp.value}\n"
                f"Fix: Ensure all values are numbers, not strings like '100$'."
            )


@validator("row", "column")
def _validate_flex_container(r: Rendering) -> None:
    """Validate row/column - check children are valid Renderings."""
    if r.children is None:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: {r.type.capitalize()} children is None.\n"
            f"Fix: Provide a list of child components."
        )

    for i, child in enumerate(r.children):
        if child is None:
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: {r.type.capitalize()} child at index {i} is None.\n"
                f"Fix: Remove the None entry or provide a valid component."
            )


@validator("card")
def _validate_card(r: Rendering) -> None:
    """Validate card - check it has children."""
    if r.children is None or len(r.children) == 0:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Card has no children.\n"
            "Fix: Provide a child component, e.g., card(column([...]))"
        )


@validator("tabs")
def _validate_tabs(r: Rendering) -> None:
    """Validate tabs - check items are (str, Rendering) tuples."""
    if r.items is None:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Tabs items is None.\n"
            "Fix: Provide tab items, e.g., tabs([('Tab 1', content1), ('Tab 2', content2)])"
        )

    if len(r.items) == 0:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Tabs has no items.\nFix: Provide at least one tab."
        )

    for i, item in enumerate(r.items):
        if not isinstance(item, tuple) or len(item) != 2:
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Tab item at index {i} is not a (title, content) tuple.\n"
                f"Fix: Use format: tabs([('Title', content_rendering), ...])"
            )

        title, content = item
        if not isinstance(title, str) or not title.strip():
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Tab {i} title must be a non-empty string.\n"
                f"Fix: Provide a valid title like 'Overview' or 'Details'."
            )

        if content is None:
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Tab '{title}' content is None.\n"
                f"Fix: Provide a valid Rendering for the tab content."
            )


@validator("modal")
def _validate_modal(r: Rendering) -> None:
    """Validate modal - check trigger and children exist."""
    if r.trigger is None:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Modal trigger is None.\n"
            "Fix: Provide a trigger component, e.g., modal(trigger=button('Open'), content=...)"
        )

    if r.children is None or len(r.children) == 0:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Modal has no content.\nFix: Provide content for the modal."
        )


@validator("section")
def _validate_section(r: Rendering) -> None:
    """Validate section - check title exists."""
    if r.title is None or not r.title.strip():
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Section title is empty.\n"
            "Fix: Provide a non-empty title for the section."
        )


@validator("button")
def _validate_button(r: Rendering) -> None:
    """Validate button - check label and action exist."""
    if r.content is None or not r.content.strip():
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Button label is empty.\n"
            "Fix: Provide a label, e.g., button('Click me', action='submit')"
        )

    if r.action is None or not r.action.strip():
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Button action is empty.\n"
            "Fix: Provide an action name, e.g., button('Submit', action='submit_form')"
        )


@validator("choice")
def _validate_choice(r: Rendering) -> None:
    """Validate choice - check options exist."""
    if r.options is None or len(r.options) == 0:
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Choice has no options.\n"
            "Fix: Provide options, e.g., choice('Select:', ['A', 'B', 'C'])"
        )

    for i, opt in enumerate(r.options):
        if not isinstance(opt, str) or not opt.strip():
            raise ValueError(
                f"A2UI_VALIDATION_ERROR: Choice option at index {i} is not a valid string.\n"
                f"Fix: All options must be non-empty strings."
            )


@validator("mermaid")
def _validate_mermaid(r: Rendering) -> None:
    """Validate mermaid - regex-based syntax checks (not 100% complete)."""
    if r.content is None or not r.content.strip():
        raise ValueError(
            "A2UI_VALIDATION_ERROR: Mermaid content is empty.\nFix: Provide mermaid diagram code."
        )

    code = r.content

    unquoted_parens = re.findall(r'\[([^"\]]*\([^)]*\)[^\]]*)\]', code)
    if unquoted_parens:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: Mermaid unquoted label with parens: "
            f"{unquoted_parens[0]}\n"
            f'Fix: Use quotes: A["text (here)"] instead of A[text (here)]'
        )

    unquoted_ext = re.findall(r'\[([^"\]]*\.\w{2,4}[^\]]*)\]', code)
    if unquoted_ext:
        raise ValueError(
            f"A2UI_VALIDATION_ERROR: Mermaid unquoted label with extension: "
            f"{unquoted_ext[0]}\n"
            f'Fix: Use quotes: A["file.mp4"] instead of A[file.mp4]'
        )
