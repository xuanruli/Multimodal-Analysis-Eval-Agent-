import json

from langchain_core.messages import AIMessageChunk


def serialize_stream_event(event: tuple) -> list[dict] | None:
    """Serialize stream event. Returns a list of events."""
    if len(event) != 2:
        return None

    stream_mode, data = event
    events = []

    match stream_mode:
        case "messages":
            events.extend(_handle_messages_event(data))
        case "updates":
            events.extend(_handle_updates_event(data))

    return events if events else None


def _handle_messages_event(data) -> list[dict]:
    """Handle 'messages' stream mode events."""
    events = []

    match data:
        case (AIMessageChunk() as chunk, *_):
            # Extract reasoning blocks from content if present
            match chunk.content:
                case list() as content_list:
                    for block in content_list:
                        if isinstance(block, dict) and block.get("type") == "reasoning":
                            for summary in block.get("summary", []):
                                if summary.get("type") == "summary_text":
                                    events.append(
                                        {
                                            "type": "reasoning",
                                            "content": summary.get("text", ""),
                                        }
                                    )

            content = chunk.text or ""

            tool_calls = []
            if hasattr(chunk, "tool_call_chunks") and chunk.tool_call_chunks:
                tool_calls = [
                    {"name": tc.get("name", ""), "args": tc.get("args", "")}
                    for tc in chunk.tool_call_chunks
                ]

            events.append(
                {
                    "type": "token",
                    "content": content,
                    "tool_calls": tool_calls if tool_calls else None,
                }
            )

    return events


def _handle_updates_event(data) -> list[dict]:
    """Handle 'updates' stream mode events."""
    events = []

    match data:
        case dict() as node_updates:
            for node_name, node_data in node_updates.items():
                if node_data is None:
                    continue

                # Handle report DSL outputs
                if "report_dsl_outputs" in node_data:
                    for output in node_data["report_dsl_outputs"]:
                        events.append(_parse_report_dsl_output(output))

                if node_data.get("files_updated"):
                    events.append({"type": "files_updated", "content": "Files updated in sandbox"})

                events.append(
                    {
                        "type": "update",
                        "node": node_name,
                        "data": _serialize_node_data(node_data),
                    }
                )

    return events


def _parse_report_dsl_output(output: str) -> dict:
    """Parse report json format output from pop_renderings()."""
    output = output.strip()
    if output.startswith("[") and output.endswith("]"):
        try:
            renderings = json.loads(output)
            if isinstance(renderings, list):
                return {"type": "report_dsl_output", "renderings": renderings}
        except json.JSONDecodeError:
            pass
    return {"type": "report_dsl_output", "content": output}


def _serialize_node_data(data: dict) -> dict:
    """Serialize node data, handling non-JSON-serializable objects."""
    result = {}
    for key, value in data.items():
        if key == "messages":
            result[key] = [_serialize_message(m) for m in value] if value else []
        else:
            result[key] = value
    return result


def _serialize_message(msg) -> dict:
    msg_type = type(msg).__name__

    if hasattr(msg, "text"):
        text_content = msg.text or ""
    else:
        text_content = str(getattr(msg, "content", "") or "")

    content = getattr(msg, "content", "")
    image_count = 0
    if isinstance(content, list):
        for item in content:
            if isinstance(item, dict) and item.get("type") == "image_url":
                image_count += 1

    if image_count > 0:
        text_content += f"\n[{image_count} image(s) embedded]"

    return {"type": msg_type, "content": text_content}
