from __future__ import annotations

import os
from dataclasses import dataclass

try:
    from .validation import validate_rendering
except ImportError:
    from validation import validate_rendering


@dataclass
class TableCell:
    """Represents a cell in a table rendering."""

    type: str
    content: str | None = None
    path: str | None = None
    paths: list[str] | None = None
    label: str | None = None


@dataclass
class ChartDataPoint:
    """Data point for bar/line charts."""

    name: str
    value: float
    series: dict[str, float] | None = None


@dataclass
class Rendering:
    """Represents a renderable element in the report DSL."""

    type: str
    id: str | None = None
    content: str | None = None
    path: str | None = None
    label: str | None = None
    caption: str | None = None
    headers: list[str] | None = None
    rows: list[list[TableCell]] | None = None
    title: str | None = None
    children: list[Rendering] | None = None
    chart_type: str | None = None  # "bar", "line", "pie"
    data: list[ChartDataPoint] | None = None
    x_label: str | None = None
    y_label: str | None = None
    align: str | None = None
    gap: int | None = None
    axis: str | None = None
    action: str | None = None
    context: dict | None = None
    primary: bool | None = None
    checked: bool | None = None
    on_change: str | None = None
    options: list[str] | None = None
    value: list[str] | None = None
    multi: bool | None = None
    items: list[tuple[str, Rendering]] | None = None
    trigger: Rendering | None = None
    icon_name: str | None = None
    size: int | None = None


_current_renderings: list[Rendering] = []


def _make_cell(value) -> TableCell:
    global _current_renderings

    match value:
        case TableCell():
            return value

        case Rendering(type="image", path=path, label=label):
            if value in _current_renderings:
                _current_renderings.remove(value)
            return TableCell(type="image", path=path, label=label)

        case Rendering(type="video", path=path, caption=caption):
            if value in _current_renderings:
                _current_renderings.remove(value)
            return TableCell(type="video", path=path, label=caption)

        case Rendering(type="text", content=content):
            if value in _current_renderings:
                _current_renderings.remove(value)
            return TableCell(type="text", content=content)

        case Rendering():
            if value in _current_renderings:
                _current_renderings.remove(value)
            return TableCell(type="text", content=str(value))

        case []:
            return TableCell(type="text", content="")

        case [Rendering(), *_] as renderings:
            image_paths = []
            video_paths = []
            for r in renderings:
                if r in _current_renderings:
                    _current_renderings.remove(r)
                if r.type == "image" and r.path:
                    image_paths.append(r.path)
                elif r.type == "video" and r.path:
                    video_paths.append(r.path)
            if video_paths:
                return TableCell(type="videos", paths=video_paths)
            elif image_paths:
                return TableCell(type="images", paths=image_paths)
            else:
                return TableCell(type="text", content="")

        case list() as paths:
            return TableCell(type="images", paths=paths)

        case "":
            return TableCell(type="text", content="")

        case str() as content:
            return TableCell(type="text", content=content)

        case _:
            return TableCell(type="text", content=str(value))


def text(content: str, id: str | None = None) -> Rendering:
    """Render a text block with markdown support."""
    rendering = Rendering(type="text", id=id, content=content)
    _current_renderings.append(rendering)
    return rendering


def image(path: str, label: str | None = None, id: str | None = None) -> Rendering:
    """Render an image element."""
    rendering = Rendering(type="image", id=id, path=path, label=label)
    _current_renderings.append(rendering)
    return rendering


def video(path: str, caption: str | None = None, id: str | None = None) -> Rendering:
    """Render a video element."""
    rendering = Rendering(type="video", id=id, path=path, caption=caption)
    _current_renderings.append(rendering)
    return rendering


def audio(path: str, caption: str | None = None, id: str | None = None) -> Rendering:
    """Render an audio element."""
    rendering = Rendering(type="audio", id=id, path=path, caption=caption)
    _current_renderings.append(rendering)
    return rendering


def table(rows: list[list], headers: list[str] | None = None, id: str | None = None) -> Rendering:
    """Render a table with optional headers."""
    processed_rows = [[_make_cell(cell) for cell in row] for row in rows]
    rendering = Rendering(type="table", id=id, headers=headers, rows=processed_rows)
    _current_renderings.append(rendering)
    return rendering


def section(title: str, children: list | None = None, id: str | None = None) -> Rendering:
    """Render a collapsible section with a title and children."""
    global _current_renderings
    valid_children = [c for c in (children or []) if c is not None]
    _current_renderings = [r for r in _current_renderings if r not in valid_children]
    rendering = Rendering(type="section", id=id, title=title, children=valid_children)
    _current_renderings.append(rendering)
    return rendering


def mermaid(code: str, title: str | None = None, id: str | None = None) -> Rendering:
    """Render a Mermaid diagram.

    Args:
        code: Mermaid diagram code (e.g., flowchart, sequence, pie, mindmap).
        title: Optional title displayed above the diagram.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object that will be rendered as a Mermaid diagram.

    Raises:
        ValueError: If mermaid syntax has common errors (unquoted special chars).

    Example:
        mermaid('''
        flowchart TD
            A["Start"] --> B{"Decision"}
            B -- Yes --> C["Action"]
            B -- No --> D["End"]
        ''', title="Process Flow")

    Note:
        Always use double quotes around labels with special characters:
        - A["file.mp4"] instead of A[file.mp4]
        - A["text (note)"] instead of A[text (note)]
    """
    stripped_code = code.strip()
    rendering = Rendering(type="mermaid", id=id, content=stripped_code, title=title)
    _current_renderings.append(rendering)
    return rendering


def flowchart(code: str, title: str | None = None, id: str | None = None) -> Rendering:
    """Render a Mermaid flowchart. Alias for mermaid().

    Args:
        code: Mermaid flowchart code.
        title: Optional title displayed above the diagram.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object that will be rendered as a Mermaid flowchart.
    """
    return mermaid(code, title, id)


def pie_chart(
    data: list[tuple[str, float]], title: str | None = None, id: str | None = None
) -> Rendering:
    """Render a pie chart using Mermaid.

    Args:
        data: List of (label, value) tuples for pie slices.
        title: Optional title displayed above the chart.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object that will be rendered as a Mermaid pie chart.

    Example:
        pie_chart([
            ("Success", 85),
            ("Partial", 10),
            ("Failed", 5),
        ], title="Test Results")
    """
    lines = ["pie showData"]
    for label, value in data:
        lines.append(f'    "{label}" : {value}')
    code = "\n".join(lines)
    return mermaid(code, title, id)


def bar_chart(
    data: list[dict],
    title: str | None = None,
    x_label: str | None = None,
    y_label: str | None = None,
    id: str | None = None,
) -> Rendering:
    """Render a bar chart using recharts.

    Args:
        data: List of dicts with 'name' and numeric value keys.
        title: Optional title displayed above the chart.
        x_label: Optional label for the X axis.
        y_label: Optional label for the Y axis.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object that will be rendered as a bar chart.

    Example:
        bar_chart([
            {"name": "Model A", "accuracy": 92.5},
            {"name": "Model B", "accuracy": 87.3},
        ], title="Model Comparison", y_label="Accuracy %")
    """
    data_points = _convert_chart_data(data)
    rendering = Rendering(
        type="chart",
        id=id,
        chart_type="bar",
        data=data_points,
        title=title,
        x_label=x_label,
        y_label=y_label,
    )
    _current_renderings.append(rendering)
    return rendering


def line_chart(
    data: list[dict],
    title: str | None = None,
    x_label: str | None = None,
    y_label: str | None = None,
    id: str | None = None,
) -> Rendering:
    """Render a line chart using recharts.

    Args:
        data: List of dicts with 'name' and numeric value keys.
        title: Optional title displayed above the chart.
        x_label: Optional label for the X axis.
        y_label: Optional label for the Y axis.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object that will be rendered as a line chart.

    Example:
        line_chart([
            {"name": "Epoch 1", "loss": 0.8},
            {"name": "Epoch 2", "loss": 0.5},
            {"name": "Epoch 3", "loss": 0.2},
        ], title="Training Loss", x_label="Epoch", y_label="Loss")
    """
    data_points = _convert_chart_data(data)
    rendering = Rendering(
        type="chart",
        id=id,
        chart_type="line",
        data=data_points,
        title=title,
        x_label=x_label,
        y_label=y_label,
    )
    _current_renderings.append(rendering)
    return rendering


def row(
    children: list[Rendering],
    align: str = "start",
    gap: int = 8,
    id: str | None = None,
) -> Rendering:
    """Render a horizontal flexbox layout.

    Args:
        children: List of child Rendering objects.
        align: Alignment of children. One of:
            - "start": Align to start (default)
            - "center": Center alignment
            - "end": Align to end
            - "stretch": Stretch to fill
            - "space-between": Space between items
        gap: Gap between children in pixels (default 8).
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "row".

    Example:
        row([
            image("/data/model_a.png"),
            image("/data/model_b.png"),
        ], align="center", gap=16)
    """
    global _current_renderings
    _current_renderings = [r for r in _current_renderings if r not in children]
    rendering = Rendering(type="row", id=id, children=children, align=align, gap=gap)
    _current_renderings.append(rendering)
    return rendering


def column(
    children: list[Rendering],
    align: str = "stretch",
    gap: int = 8,
    id: str | None = None,
) -> Rendering:
    """Render a vertical flexbox layout.

    Args:
        children: List of child Rendering objects.
        align: Alignment of children. One of:
            - "start": Align to start
            - "center": Center alignment
            - "end": Align to end
            - "stretch": Stretch to fill (default)
        gap: Gap between children in pixels (default 8).
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "column".

    Example:
        column([
            text("## Model Output"),
            image("/data/output.png"),
            text("Score: 92%"),
        ], gap=12)
    """
    global _current_renderings
    _current_renderings = [r for r in _current_renderings if r not in children]
    rendering = Rendering(type="column", id=id, children=children, align=align, gap=gap)
    _current_renderings.append(rendering)
    return rendering


def card(child: Rendering, title: str | None = None, id: str | None = None) -> Rendering:
    """Render a card container with optional title.

    Args:
        child: Single child Rendering (use column() for multiple).
        title: Optional card title.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "card".

    Example:
        card(
            column([
                image("/data/veo.png"),
                text("**Score:** 92%"),
            ]),
            title="Veo 3 Output"
        )
    """
    global _current_renderings
    if child in _current_renderings:
        _current_renderings.remove(child)
    rendering = Rendering(type="card", id=id, children=[child], title=title)
    _current_renderings.append(rendering)
    return rendering


def tabs(items: list[tuple[str, Rendering]], id: str | None = None) -> Rendering:
    """Render a tabbed content container.

    Args:
        items: List of (tab_title, content) tuples.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "tabs".

    Example:
        tabs([
            ("Veo 3", column([image("/veo.png"), text("Score: 92")])),
            ("Kling", column([image("/kling.png"), text("Score: 87")])),
        ])
    """
    global _current_renderings
    for _, content in items:
        if content in _current_renderings:
            _current_renderings.remove(content)
    rendering = Rendering(type="tabs", id=id, items=items)
    _current_renderings.append(rendering)
    return rendering


def divider(axis: str = "horizontal", id: str | None = None) -> Rendering:
    """Render a separator line.

    Args:
        axis: "horizontal" (default) or "vertical".
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "divider".

    Example:
        text("Section 1")
        divider()
        text("Section 2")
    """
    rendering = Rendering(type="divider", id=id, axis=axis)
    _current_renderings.append(rendering)
    return rendering


def modal(trigger: Rendering, content: Rendering, id: str | None = None) -> Rendering:
    """Render a dialog popup triggered by a component.

    Args:
        trigger: Component that opens the modal (usually a button).
        content: Content shown in the modal.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "modal".

    Example:
        modal(
            trigger=button("View Full Size", action="open_modal"),
            content=image("/data/full_res.png")
        )
    """
    global _current_renderings
    if trigger in _current_renderings:
        _current_renderings.remove(trigger)
    if content in _current_renderings:
        _current_renderings.remove(content)
    rendering = Rendering(type="modal", id=id, trigger=trigger, children=[content])
    _current_renderings.append(rendering)
    return rendering


def icon(name: str, size: int = 24, id: str | None = None) -> Rendering:
    """Render a system icon.

    Args:
        name: Icon name from predefined set:
            check, close, edit, delete, download, refresh, search, settings,
            info, warning, error, success, play, pause, star, heart, share,
            copy, external_link, arrow_up, arrow_down, arrow_left, arrow_right
        size: Size in pixels (default 24).
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "icon".

    Example:
        row([icon("check", size=20), text("Task completed")])
    """
    rendering = Rendering(type="icon", id=id, icon_name=name, size=size)
    _current_renderings.append(rendering)
    return rendering


def button(
    label: str,
    action: str,
    context: dict | None = None,
    primary: bool = False,
    id: str | None = None,
) -> Rendering:
    """Render a clickable button that triggers an action.

    Args:
        label: Button text.
        action: Action name sent to backend when clicked.
        context: Optional additional data sent with the action.
        primary: If True, use primary styling (filled vs outlined).
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "button".

    Example:
        button("Regenerate Report", action="regenerate", primary=True)

        button("Approve", action="review", context={"video_id": "v123"})
    """
    rendering = Rendering(
        type="button",
        id=id,
        label=label,
        action=action,
        context=context,
        primary=primary,
    )
    _current_renderings.append(rendering)
    return rendering


def checkbox(
    label: str,
    checked: bool = False,
    on_change: str | None = None,
    id: str | None = None,
) -> Rendering:
    """Render a toggle checkbox with label.

    Args:
        label: Checkbox label.
        checked: Initial checked state (default False).
        on_change: Optional action name triggered on change.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "checkbox".

    Example:
        checkbox("I have reviewed all outputs", on_change="toggle_review")
    """
    rendering = Rendering(
        type="checkbox",
        id=id,
        label=label,
        checked=checked,
        on_change=on_change,
    )
    _current_renderings.append(rendering)
    return rendering


def choice(
    label: str,
    options: list[str],
    value: list[str] | None = None,
    multi: bool = False,
    on_change: str | None = None,
    id: str | None = None,
) -> Rendering:
    """Render a single or multi-select picker.

    Args:
        label: Picker label.
        options: List of available options.
        value: Pre-selected value(s).
        multi: If True, allow multiple selection.
        on_change: Optional action name triggered on change.
        id: Optional ID for incremental updates.

    Returns:
        A Rendering object of type "choice".

    Example:
        # Single select (radio buttons)
        choice("Select model to test:", ["Veo 3", "Kling", "Sora"])

        # Multi select (checkboxes)
        choice(
            "Select test categories:",
            ["Motion Quality", "Text Rendering", "Physics"],
            value=["Motion Quality"],
            multi=True
        )
    """
    rendering = Rendering(
        type="choice",
        id=id,
        label=label,
        options=options,
        value=value,
        multi=multi,
        on_change=on_change,
    )
    _current_renderings.append(rendering)
    return rendering


# =============================================================================
# Report Class for Incremental Updates
# =============================================================================

REPORT_STATE_FILE = "/data/.report_state.json"


class Report:
    """Persistent report structure for incremental updates.

    Stores report in sandbox filesystem and syncs with LangGraph State.
    Supports adding, updating, and removing components by ID.

    Example:
        # First execution: Create report
        report = get_report()
        report.add(text("## Model Evaluation"), id="title")
        report.add(image("/data/veo.png"), id="veo_img")
        save_report(report)
        display(report.render())

        # Later execution: Incremental update
        report = get_report()
        print(report.get_structure())  # See current components
        report.update("veo_img", image("/data/veo_v2.png"))
        save_report(report)
        display(report.render())
    """

    def __init__(self) -> None:
        """Initialize an empty Report."""
        self.components: dict[str, dict] = {}  # id -> serialized component
        self.order: list[str] = []  # Component order

    def add(self, component: Rendering, id: str | None = None) -> str:
        """Add a component to the report.

        Args:
            component: The Rendering to add.
            id: Optional ID. Auto-generates if not provided.

        Returns:
            The component ID.
        """
        comp_id = id or f"c{len(self.components)}"
        self.components[comp_id] = _serialize_rendering(component)
        if comp_id not in self.order:
            self.order.append(comp_id)
        return comp_id

    def update(self, id: str, component: Rendering) -> None:
        """Update an existing component by ID.

        Args:
            id: Component ID to update.
            component: New Rendering to replace with.

        Raises:
            KeyError: If component ID not found.
        """
        if id not in self.components:
            raise KeyError(f"Component '{id}' not found. Available: {list(self.components.keys())}")
        self.components[id] = _serialize_rendering(component)

    def remove(self, id: str) -> None:
        """Remove a component by ID.

        Args:
            id: Component ID to remove.
        """
        if id in self.components:
            del self.components[id]
            self.order.remove(id)

    def render(self) -> list[dict]:
        """Return renderings list for frontend.

        Returns:
            List of serialized rendering dicts in order.
        """
        return [self.components[cid] for cid in self.order if cid in self.components]

    def get_structure(self) -> str:
        """Return human-readable structure for Agent to inspect.

        Returns:
            Multi-line string showing component IDs and types.
        """
        lines = ["Report Components:"]
        for cid in self.order:
            if cid in self.components:
                comp = self.components[cid]
                comp_type = comp.get("type", "unknown")
                lines.append(f"  [{cid}] {comp_type}")
        if len(lines) == 1:
            lines.append("  (empty)")
        return "\n".join(lines)

    def to_dict(self) -> dict:
        """Serialize for state storage.

        Returns:
            Dict with components and order.
        """
        return {"components": self.components, "order": self.order}

    @classmethod
    def from_dict(cls, data: dict) -> Report:
        """Deserialize from state.

        Args:
            data: Dict with components and order.

        Returns:
            A Report instance.
        """
        report = cls()
        report.components = data.get("components", {})
        report.order = data.get("order", [])
        return report


def get_report() -> Report:
    """Get current report from sandbox file.

    Loads the report state from /data/.report_state.json if it exists,
    otherwise returns a new empty Report.

    Returns:
        The current Report instance.

    Example:
        report = get_report()
        print(report.get_structure())
    """
    import json

    try:
        with open(REPORT_STATE_FILE) as f:
            data = json.load(f)
        return Report.from_dict(data)
    except (FileNotFoundError, json.JSONDecodeError):
        return Report()


def save_report(report: Report) -> None:
    """Save report to sandbox file.

    Persists the report state to /data/.report_state.json for use
    in subsequent code executions within the same session.

    Args:
        report: The Report to save.

    Example:
        report = get_report()
        report.add(text("New content"), id="new_item")
        save_report(report)
    """
    import json

    os.makedirs(os.path.dirname(REPORT_STATE_FILE), exist_ok=True)
    with open(REPORT_STATE_FILE, "w") as f:
        json.dump(report.to_dict(), f, indent=2)


def _convert_chart_data(data: list[dict]) -> list[ChartDataPoint]:
    """Convert dict data to ChartDataPoint list."""
    result = []
    for item in data:
        name = str(item.get("name", ""))
        value = 0.0
        series: dict[str, float] = {}
        for key, val in item.items():
            if key == "name":
                continue
            if isinstance(val, (int, float)):
                if value == 0.0:
                    value = float(val)
                else:
                    series[key] = float(val)
        result.append(ChartDataPoint(name=name, value=value, series=series or None))
    return result


def _serialize_cell(cell: TableCell) -> dict:
    result = {"type": cell.type}
    if cell.content is not None:
        result["content"] = cell.content
    if cell.path is not None:
        result["path"] = cell.path
    if cell.paths is not None:
        result["paths"] = cell.paths
    if cell.label is not None:
        result["label"] = cell.label
    return result


def _serialize_data_point(dp: ChartDataPoint) -> dict:
    """Serialize a ChartDataPoint to dict."""
    result: dict = {"name": dp.name, "value": dp.value}
    if dp.series:
        result["series"] = dp.series
    return result


def _serialize_rendering(r: Rendering) -> dict:
    """Serialize a Rendering to a dict for JSON output."""
    validate_rendering(r)
    result: dict = {"type": r.type}

    if r.id is not None:
        result["id"] = r.id

    if r.content is not None:
        result["content"] = r.content
    if r.path is not None:
        result["path"] = r.path
    if r.label is not None:
        result["label"] = r.label
    if r.caption is not None:
        result["caption"] = r.caption
    if r.title is not None:
        result["title"] = r.title
    if r.headers is not None:
        result["headers"] = r.headers
    if r.rows is not None:
        result["rows"] = [[_serialize_cell(cell) for cell in row] for row in r.rows]
    if r.children is not None:
        result["children"] = [_serialize_rendering(child) for child in r.children]

    # Chart-specific fields
    if r.chart_type is not None:
        result["chartType"] = r.chart_type
    if r.data is not None:
        result["data"] = [_serialize_data_point(dp) for dp in r.data]
    if r.x_label is not None:
        result["xLabel"] = r.x_label
    if r.y_label is not None:
        result["yLabel"] = r.y_label

    if r.align is not None:
        result["align"] = r.align
    if r.gap is not None:
        result["gap"] = r.gap
    if r.axis is not None:
        result["axis"] = r.axis

    if r.action is not None:
        result["action"] = r.action
    if r.context is not None:
        result["context"] = r.context
    if r.primary is not None:
        result["primary"] = r.primary
    if r.checked is not None:
        result["checked"] = r.checked
    if r.on_change is not None:
        result["onChange"] = r.on_change
    if r.options is not None:
        result["options"] = r.options
    if r.value is not None:
        result["value"] = r.value
    if r.multi is not None:
        result["multi"] = r.multi

    if r.items is not None:
        result["items"] = [
            {"title": title, "content": _serialize_rendering(content)} for title, content in r.items
        ]

    if r.trigger is not None:
        result["trigger"] = _serialize_rendering(r.trigger)

    if r.icon_name is not None:
        result["iconName"] = r.icon_name
    if r.size is not None:
        result["size"] = r.size

    return result


def pop_renderings() -> list[dict]:
    """Pop and return all accumulated renderings as serialized dicts."""
    global _current_renderings
    result = [_serialize_rendering(r) for r in _current_renderings]
    _current_renderings = []
    return result


def clear_renderings() -> None:
    """Clear all accumulated renderings without returning them."""
    global _current_renderings
    _current_renderings = []
