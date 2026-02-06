import asyncio
import json
import os
import uuid
from collections.abc import AsyncGenerator
from pathlib import Path

HEARTBEAT_INTERVAL = 30

import modal
from fastapi import FastAPI, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response, StreamingResponse
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from .agent import ModalDictSaver, Nodes, build_graph

CONTAINER_ID = str(uuid.uuid4())[:8]

from .core.config import (
    COLOR,
    MAX_ITERATIONS,
    MAX_UPLOAD_SIZE,
    REMOTE_DOCS_PATH,
    REMOTE_IMAGES_PATH,
    REMOTE_UPLOADS_PATH,
    REMOTE_VIDEOS_PATH,
    SANDBOX_TIMEOUT,
    image,
)
from .core.schemas import (
    AskRequest,
    Attachment,
    AttachmentResponse,
    ConfigResponse,
    ExportRequest,
    ExportResponse,
    FilesResponse,
    HealthResponse,
    SandboxConnectResponse,
)
from .sandbox import get_or_create_sandbox
from .utils.gcs import export_html_with_media
from .utils.stream import serialize_stream_event
from .utils.upload import validate_upload

app = modal.App(
    "model-eval-agent",
    image=image,
    secrets=[
        modal.Secret.from_name("openai-secret", required_keys=["OPENAI_API_KEY"]),
        modal.Secret.from_name("gemini-secret", required_keys=["GOOGLE_API_KEY"]),
        modal.Secret.from_name("langsmith-secret", required_keys=["LANGSMITH_API_KEY"]),
        modal.Secret.from_name("googlecloud-secret", required_keys=["SERVICE_ACCOUNT_JSON"]),
    ],
)

web_app = FastAPI(title="Model Evaluation Agent API")
web_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


_generation_ids_cache: modal.Dict | None = None


def _get_generation_ids() -> modal.Dict:
    """Get the Modal Dict for storing generation IDs (cached)."""
    global _generation_ids_cache
    if _generation_ids_cache is None:
        _generation_ids_cache = modal.Dict.from_name(
            "model-eval-generations", create_if_missing=True
        )
    return _generation_ids_cache


checkpointer = ModalDictSaver(
    "model-eval-checkpoints",
    generation_ids_getter=_get_generation_ids,
)


def _get_or_create_sandbox(thread_id: str) -> modal.Sandbox:
    """Get existing sandbox or create a new one for the thread."""
    return get_or_create_sandbox(app, thread_id)


@web_app.get("/health", response_model=HealthResponse)
def api_health():
    return {"status": "ok", "service": "model-eval-agent"}


@web_app.get("/config", response_model=ConfigResponse)
def api_config():
    """Return backend configuration."""
    return {
        "sandbox_timeout": SANDBOX_TIMEOUT,
        "max_iterations": MAX_ITERATIONS,
        "max_upload_size": MAX_UPLOAD_SIZE,
    }


@web_app.post("/cancel/{thread_id}")
async def api_cancel(thread_id: str):
    """Cancel by setting a new generation_id, invalidating the old task's writes."""
    new_gen_id = str(uuid.uuid4())[:8]
    _get_generation_ids().put(thread_id, {"gen_id": new_gen_id})
    print(f"{COLOR['YELLOW']}Cancel: gen_id={new_gen_id}, thread={thread_id}{COLOR['ENDC']}")
    return {"status": "cancelled", "thread_id": thread_id, "generation_id": new_gen_id}


@web_app.get("/files", response_model=FilesResponse)
async def api_list_files(thread_id: str = Query(None)):
    """List files in the sandbox or local filesystem."""

    async def list_sandbox_dir(sandbox: modal.Sandbox, path: str) -> list[str]:
        try:
            proc = sandbox.exec("ls", "-1", path)
            stdout = await proc.stdout.read.aio()
            stderr = await proc.stderr.read.aio()
            await proc.wait.aio()

            if proc.returncode != 0:
                print(f"{COLOR['YELLOW']}Failed to ls {path}: {stderr}{COLOR['ENDC']}")
                return []

            return [f for f in stdout.split("\n") if f.strip()]
        except Exception as e:
            print(f"{COLOR['RED']}Error listing sandbox dir {path}: {e}{COLOR['ENDC']}")
            return []

    def list_local_dir(path: str) -> list[str]:
        if not os.path.exists(path):
            return []
        return sorted(os.listdir(path))

    if thread_id:
        try:
            sandbox = _get_or_create_sandbox(thread_id)
            return {
                "docs": await list_sandbox_dir(sandbox, REMOTE_DOCS_PATH),
                "images": await list_sandbox_dir(sandbox, REMOTE_IMAGES_PATH),
                "videos": await list_sandbox_dir(sandbox, REMOTE_VIDEOS_PATH),
            }
        except Exception as e:
            print(
                f"{COLOR['YELLOW']}Sandbox connection failed ({thread_id}), falling back to local: {e}{COLOR['ENDC']}"
            )
            # Fallback to local if sandbox fails
            pass

    return {
        "docs": list_local_dir(REMOTE_DOCS_PATH),
        "images": list_local_dir(REMOTE_IMAGES_PATH),
        "videos": list_local_dir(REMOTE_VIDEOS_PATH),
    }


@web_app.get("/sandbox/{thread_id}/connect", response_model=SandboxConnectResponse)
async def api_sandbox_connect(thread_id: str):
    """Create a connect token for the sandbox."""
    try:
        sandbox = _get_or_create_sandbox(thread_id)
        token = sandbox.create_connect_token()
        return SandboxConnectResponse(url=token.url, token=token.token)
    except Exception as e:
        print(f"{COLOR['RED']}Failed to create connect token: {e}{COLOR['ENDC']}")
        raise HTTPException(status_code=500, detail=str(e))


@web_app.get("/docs/{path:path}")
async def serve_doc(path: str, thread_id: str = Query(default=None)):
    """Serve document from sandbox (if thread_id provided) or local filesystem."""
    content_types = {
        ".py": "text/x-python",
        ".txt": "text/plain",
        ".md": "text/markdown",
        ".json": "application/json",
        ".csv": "text/csv",
        ".html": "text/html",
        ".pdf": "application/pdf",
    }
    suffix = Path(path).suffix.lower()
    content_type = content_types.get(suffix, "application/octet-stream")

    if thread_id:
        try:
            sandbox = modal.Sandbox.from_name(
                app_name="model-eval-agent",
                name=thread_id,
            )
            sandbox_path = f"/data/docs/{path}"
            print(f"{COLOR['BLUE']}  Serving doc from sandbox: {sandbox_path}{COLOR['ENDC']}")
            async with sandbox.open(sandbox_path, "rb") as f:
                doc_data = await f.read.aio()
            return Response(content=doc_data, media_type=content_type)
        except modal.exception.NotFoundError:
            print(
                f"{COLOR['YELLOW']}  Sandbox not found: {thread_id}, trying local...{COLOR['ENDC']}"
            )
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Sandbox read failed: {e}, trying local...{COLOR['ENDC']}")

    doc_path = Path(REMOTE_DOCS_PATH) / path
    if not doc_path.exists():
        raise HTTPException(status_code=404, detail=f"Document not found: {path}")
    if not doc_path.is_file():
        raise HTTPException(status_code=400, detail=f"Not a file: {path}")

    return FileResponse(doc_path, media_type=content_type)


@web_app.get("/images/{path:path}")
async def serve_image(path: str, thread_id: str = Query(default=None)):
    """Serve image from sandbox (if thread_id provided) or local filesystem."""
    content_types = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".webp": "image/webp",
    }
    suffix = Path(path).suffix.lower()
    content_type = content_types.get(suffix, "application/octet-stream")

    if thread_id:
        try:
            sandbox = modal.Sandbox.from_name(
                app_name="model-eval-agent",
                name=thread_id,
            )
            sandbox_path = f"/data/images/{path}"
            print(f"{COLOR['BLUE']}  Serving image from sandbox: {sandbox_path}{COLOR['ENDC']}")
            async with sandbox.open(sandbox_path, "rb") as f:
                image_data = await f.read.aio()
            return Response(content=image_data, media_type=content_type)
        except modal.exception.NotFoundError:
            print(
                f"{COLOR['YELLOW']}  Sandbox not found: {thread_id}, trying local...{COLOR['ENDC']}"
            )
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Sandbox read failed: {e}, trying local...{COLOR['ENDC']}")

    image_path = Path(REMOTE_IMAGES_PATH) / path
    if not image_path.exists():
        raise HTTPException(status_code=404, detail=f"Image not found: {path}")
    if not image_path.is_file():
        raise HTTPException(status_code=400, detail=f"Not a file: {path}")

    return FileResponse(image_path, media_type=content_type)


@web_app.get("/videos/{path:path}")
async def serve_video(path: str, thread_id: str = Query(default=None)):
    """Serve video from sandbox (if thread_id provided) or local filesystem."""
    content_types = {
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
        ".avi": "video/x-msvideo",
    }
    suffix = Path(path).suffix.lower()
    content_type = content_types.get(suffix, "video/mp4")

    if thread_id:
        try:
            sandbox = modal.Sandbox.from_name(
                app_name="model-eval-agent",
                name=thread_id,
            )
            sandbox_path = f"/data/videos/{path}"
            print(f"{COLOR['BLUE']}  Serving video from sandbox: {sandbox_path}{COLOR['ENDC']}")
            async with sandbox.open(sandbox_path, "rb") as f:
                video_data = await f.read.aio()
            return Response(content=video_data, media_type=content_type)
        except modal.exception.NotFoundError:
            print(
                f"{COLOR['YELLOW']}  Sandbox not found: {thread_id}, trying local...{COLOR['ENDC']}"
            )
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Sandbox read failed: {e}, trying local...{COLOR['ENDC']}")

    video_path = Path(REMOTE_VIDEOS_PATH) / path
    if not video_path.exists():
        raise HTTPException(status_code=404, detail=f"Video not found: {path}")
    if not video_path.is_file():
        raise HTTPException(status_code=400, detail=f"Not a file: {path}")

    return FileResponse(video_path, media_type=content_type)


@web_app.post("/upload", response_model=AttachmentResponse)
async def upload_file(file: UploadFile, thread_id: str = Form(...)) -> AttachmentResponse:
    contents = await file.read()
    original_name = file.filename or "unnamed"
    content_type = file.content_type or "application/octet-stream"

    validate_upload(contents, original_name, content_type)

    sandbox = _get_or_create_sandbox(thread_id)
    print("Sandbox Id:", sandbox.object_id)

    unique_name = f"{uuid.uuid4().hex[:8]}_{original_name}"
    sandbox_path = f"{REMOTE_UPLOADS_PATH}/{unique_name}"

    mkdir_proc = sandbox.exec("mkdir", "-p", REMOTE_UPLOADS_PATH)
    await mkdir_proc.wait.aio()

    print(f"{COLOR['BLUE']}Uploading file {original_name} to {sandbox_path}{COLOR['ENDC']}")
    with sandbox.open(sandbox_path, "wb") as f:
        await f.write.aio(contents)

    print(f"{COLOR['GREEN']}  Uploaded: {original_name} -> {sandbox_path}{COLOR['ENDC']}")

    return AttachmentResponse(
        name=original_name, path=sandbox_path, type=content_type, size=len(contents)
    )


@web_app.post("/export", response_model=ExportResponse)
async def api_export_report(request: ExportRequest) -> ExportResponse:
    """Export a report to GCS as standalone HTML."""
    print(f"{COLOR['HEADER']} Exporting: {request.title}{COLOR['ENDC']}")

    try:
        sandbox = get_or_create_sandbox(app, request.threadId)
        url = await export_html_with_media(
            html=request.html,
            report_id=request.reportId,
            title=request.title,
            sandbox=sandbox,
        )
        print(f"{COLOR['GREEN']}  Exported: {url}{COLOR['ENDC']}")
        return ExportResponse(url=url)

    except Exception as e:
        print(f"{COLOR['RED']}  Export failed: {e}{COLOR['ENDC']}")
        return ExportResponse(error=str(e))


@web_app.post("/ask/stream")
async def api_ask_stream(request: AskRequest):
    return StreamingResponse(
        _stream_agent_events(
            question=request.question,
            thread_id=request.thread_id,
            debug=request.debug,
            attachments=request.attachments,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable Nginx buffering
        },
    )


async def _stream_agent_events(
    question: str,
    thread_id: str,
    debug: bool,
    attachments: list[Attachment] | None = None,
) -> AsyncGenerator[str, None]:
    gen_id = str(uuid.uuid4())[:8]
    _get_generation_ids().put(thread_id, {"gen_id": gen_id})

    print(f"{COLOR['HEADER']} Starting streaming agent...{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Question: {question}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Thread ID: {thread_id}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Generation ID: {gen_id}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Container: {CONTAINER_ID}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Debug: {debug}{COLOR['ENDC']}")

    if attachments:
        attachment_info = "\n".join(
            f"[User attached file: {a.name} at {a.path} ({a.type}, {a.size} bytes)]"
            for a in attachments
        )
        question = f"{attachment_info}\n\n{question}"
        print(f"{COLOR['BLUE']}Attachments: {len(attachments)} files{COLOR['ENDC']}")

    queue: asyncio.Queue[str | None] = asyncio.Queue()
    stop = asyncio.Event()

    async def heartbeat() -> None:
        while not stop.is_set():
            await asyncio.sleep(HEARTBEAT_INTERVAL)
            if not stop.is_set():
                await queue.put(": heartbeat\n\n")

    def is_cancelled() -> bool:
        """Check if generation_id changed (meaning this request was cancelled)."""
        try:
            cur = _get_generation_ids().get(thread_id)
            cur_gen_id = cur.get("gen_id") if cur else None
            return cur_gen_id is not None and cur_gen_id != gen_id
        except Exception:
            return False

    async def stream_events() -> None:
        cancelled = False
        try:
            sandbox = _get_or_create_sandbox(thread_id)
            runnable = _construct_graph(sandbox=sandbox, debug=debug)

            config = {"configurable": {"thread_id": thread_id, "generation_id": gen_id}}
            restored = await runnable.aget_state(config)
            restored_iter = restored.values.get("iterations", 0) if restored.values else 0
            restored_msgs = len(restored.values.get("messages", [])) if restored.values else 0
            print(f"  [DEBUG] Restored: i={restored_iter}, m={restored_msgs}, next={restored.next}")

            if restored.next and restored.values:
                messages = restored.values.get("messages", [])
                if messages and isinstance(messages[-1], AIMessage):
                    pending_calls = getattr(messages[-1], "tool_calls", None)
                    if pending_calls:
                        n = len(pending_calls)
                        print(f"{COLOR['YELLOW']}Cleaning {n} pending tool calls{COLOR['ENDC']}")
                        cancel_msgs = [
                            ToolMessage(
                                content="[CANCELLED] User cancelled this action intentionally. ",
                                tool_call_id=tc["id"],
                            )
                            for tc in pending_calls
                        ]
                        await runnable.aupdate_state(config, {"messages": cancel_msgs})

            event_count = 0
            async for event in runnable.astream(
                {"messages": [HumanMessage(content=question)]},
                stream_mode=["messages", "updates"],
                config={
                    "recursion_limit": MAX_ITERATIONS * 4,
                    "configurable": {"thread_id": thread_id, "generation_id": gen_id},
                },
            ):
                event_count += 1
                if event_count % 500 == 0 and is_cancelled():
                    print(f"{COLOR['YELLOW']}Cancel detected: {thread_id}{COLOR['ENDC']}")
                    cancelled = True
                    break

                serialized_events = serialize_stream_event(event)
                if serialized_events:
                    for serialized in serialized_events:
                        await queue.put(f"data: {json.dumps(serialized)}\n\n")

            if cancelled:
                err = {"type": "error", "message": "Request cancelled by user"}
                await queue.put(f"data: {json.dumps(err)}\n\n")
            else:
                await queue.put("data: [DONE]\n\n")
        except asyncio.CancelledError:
            print(f"{COLOR['YELLOW']}Stream task cancelled for thread: {thread_id}{COLOR['ENDC']}")
            await queue.put(
                f"data: {json.dumps({'type': 'error', 'message': 'Request cancelled by user'})}\n\n"
            )
        except Exception as e:
            import traceback

            traceback.print_exc()
            await queue.put(f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n")
        finally:
            stop.set()
            await queue.put(None)

    hb_task = asyncio.create_task(heartbeat())
    stream_task = asyncio.create_task(stream_events())

    try:
        while True:
            item = await queue.get()
            if item is None:
                break
            yield item
    finally:
        stop.set()
        hb_task.cancel()
        stream_task.cancel()
        try:
            await stream_task
        except asyncio.CancelledError:
            pass


def _construct_graph(sandbox: modal.Sandbox | None = None, debug: bool = False):
    """Construct the agent graph with the global checkpointer."""
    nodes = Nodes(sandbox=sandbox, debug=debug)
    graph = build_graph(nodes, tools=nodes.tools)
    return graph.compile(checkpointer=checkpointer)


@app.function(
    scaledown_window=int(SANDBOX_TIMEOUT / 2),
    timeout=SANDBOX_TIMEOUT,
)
@modal.asgi_app()
def web():
    return web_app


async def _run_agent_internal(
    question: str,
    thread_id: str = "default",
    debug: bool = False,
) -> str:
    """Run the agent for internal testing."""
    print(f"{COLOR['HEADER']} Starting agent...{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Question: {question}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Thread ID: {thread_id}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Debug: {debug}{COLOR['ENDC']}")
    print(f"{COLOR['BLUE']}Code execution: enabled{COLOR['ENDC']}")

    sandbox = _get_or_create_sandbox(thread_id)
    runnable = _construct_graph(sandbox=sandbox, debug=debug)

    result = await runnable.ainvoke(
        {"messages": [HumanMessage(content=question)]},
        config={"recursion_limit": MAX_ITERATIONS * 4, "configurable": {"thread_id": thread_id}},
    )
    return result.get("response", "No response generated.")


@app.function()
async def run_agent(question: str, debug: bool = False) -> str:
    """Run the agent for CLI testing."""
    return await _run_agent_internal(question, "cli-session", debug)


@app.local_entrypoint()
async def main(question: str, debug: bool = False):
    """For internal testing only."""
    print(f"\n{'=' * 60}")
    print("Model Evaluation Agent")
    print(f"{'=' * 60}\n")

    response = await run_agent.remote.aio(question=question, debug=debug)

    print(f"\n{'=' * 60}")
    print("Response:")
    print(f"{'=' * 60}\n")
    print(response)
