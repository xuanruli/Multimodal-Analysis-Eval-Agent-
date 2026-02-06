import asyncio
from pathlib import Path
from typing import Annotated

import google.genai as genai
import modal
from google.genai import types
from langchain_core.messages.utils import get_buffer_string
from langchain_core.prompts import PromptTemplate
from langchain_core.tools import InjectedToolArg, tool
from langgraph.prebuilt import ToolRuntime

from ..core.config import ANALYSIS_OUTPUT_PATH, COLOR, DISPLAY_REPORTS_FILE, MULTIMODAL_MODEL
from ..core.prompts import ANALYSIS_PROMPT_TEMPLATE
from .media import MediaLoader


class SandboxTools:
    """Agent tools that interact with the sandbox."""

    def __init__(self, sandbox: modal.Sandbox):
        """Initialize SandboxTools with a sandbox instance."""
        self.sandbox = sandbox
        self.media_loader = MediaLoader(sandbox)

    async def _queue_display_report(self, content: str) -> None:
        """Queue a report for display to user. Single source of truth."""
        import json

        try:
            try:
                async with self.sandbox.open(DISPLAY_REPORTS_FILE, "r") as f:
                    items = json.loads(await f.read.aio())
            except FileNotFoundError:
                items = []

            items.append({"content": content})

            self.sandbox.exec("mkdir", "-p", "/data/.display").wait()
            with self.sandbox.open(DISPLAY_REPORTS_FILE, "w") as f:
                f.write(json.dumps(items))
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Failed to queue report: {e}{COLOR['ENDC']}")

    def get_tools(self) -> list:
        """Get list of agent tools."""
        return [self._create_execute_code_tool(), self._create_analyze_multimodal_tool()]

    def _create_execute_code_tool(self):
        """Create the execute_code tool."""
        sandbox = self.sandbox

        @tool
        async def execute_code(code: str, display_report: bool = False) -> dict:
            """Execute Python code in a sandboxed environment.

            Args:
                code: Python code to execute.
                display_report: If True, stdout will be displayed as a report
                    to the user. Use this when generating reports only.

            Returns:
                Dict with success, stdout, stderr, returncode, and display_report.
            """
            print(f"{COLOR['HEADER']} Running code in sandbox...{COLOR['ENDC']}")
            print(f"{COLOR['GREEN']}{code}{COLOR['ENDC']}")

            try:
                exc = await sandbox.exec.aio("python", "-u", "-c", code, timeout=1000)

                stdout_lines: list[str] = []
                async for line in exc.stdout:
                    print(f"{COLOR['BLUE']}  stdout: {line}{COLOR['ENDC']}", end="")
                    stdout_lines.append(line)
                stdout = "".join(stdout_lines)

                await exc.wait.aio()
                stderr = await asyncio.to_thread(exc.stderr.read)

                success = exc.returncode == 0

                if not success:
                    print(f"{COLOR['RED']} Execution failed (exit {exc.returncode}){COLOR['ENDC']}")
                    if stderr.strip():
                        print(f"{COLOR['RED']}  stderr: {stderr.strip()}{COLOR['ENDC']}")
                else:
                    print(f"{COLOR['GREEN']} Execution successful{COLOR['ENDC']}")

                if display_report and success and stdout.strip():
                    await self._queue_display_report(stdout)
                    print(f"{COLOR['BLUE']}  → Report queued for display{COLOR['ENDC']}")

                return {
                    "success": success,
                    "stdout": stdout,
                    "stderr": stderr,
                    "returncode": exc.returncode,
                    "display_report": display_report,
                }
            except Exception as e:
                return {
                    "success": False,
                    "stdout": "",
                    "stderr": str(e),
                    "returncode": -1,
                    "display_report": display_report,
                }

        return execute_code

    def _create_analyze_multimodal_tool(self):
        """Create the analyze_multimodal tool that calls Gemini."""
        media_loader = self.media_loader
        sandbox = self.sandbox

        @tool
        async def analyze_multimodal(
            runtime: Annotated[ToolRuntime, InjectedToolArg],
        ) -> dict:
            """Analyze all queued multimodal content using multimodal reasoning model.

            This tool reads from the 4 pending queues (populated by queue_for_analysis
            in sandbox code) and sends everything to multimodal reasoning model for analysis.

            No parameters needed - reads from queues automatically.
            Results are saved to /data/.analysis/report.md

            Returns:
                Dict with success, analysis_path, and optional error.
            """
            print(f"{COLOR['HEADER']} Analyze Multimodal Tool{COLOR['ENDC']}")

            # Drain all pending queues
            images, videos, audio, long_outputs = await media_loader.drain_all_pending_queues()

            total_items = len(images) + len(videos) + len(audio) + len(long_outputs)
            if total_items == 0:
                return {
                    "success": True,
                    "analysis_path": "",
                    "error": "No pending multimodal content found",
                }

            print(
                f"{COLOR['BLUE']}  Found: {len(images)} images, {len(videos)} videos, "
                f"{len(audio)} audio, {len(long_outputs)} long outputs{COLOR['ENDC']}"
            )

            content_parts, text_contents = await asyncio.gather(
                media_loader.load_gemini_media(images, videos, audio),
                media_loader.load_gemini_text(long_outputs),
            )

            if not content_parts and not text_contents:
                return {"success": False, "error": "Failed to load any content"}

            # Get conversation context from runtime state
            messages = runtime.state.get("messages")
            if messages:
                conversation_context = (
                    get_buffer_string(messages) if isinstance(messages, list) else ""
                )

            prompt = PromptTemplate.from_template(
                ANALYSIS_PROMPT_TEMPLATE, template_format="jinja2"
            )
            prompt_text = prompt.format(
                text_contents=str(text_contents),
                conversation_context=conversation_context,
            )

            try:
                client = genai.Client()
                response = client.models.generate_content(
                    model=MULTIMODAL_MODEL,
                    contents=[
                        types.Part.from_text(text=prompt_text),
                        *content_parts,
                    ],
                )

                analysis_md = response.text or ""
                print(
                    f"{COLOR['GREEN']}  {MULTIMODAL_MODEL} returned {len(analysis_md)} chars{COLOR['ENDC']}"
                )

            except Exception as e:
                print(f"{COLOR['RED']}  {MULTIMODAL_MODEL} call failed: {e}{COLOR['ENDC']}")
                return {"success": False, "error": f"API error: {e}"}

            # save to sandbox for verbose multimodal analysis report
            output_dir = str(Path(ANALYSIS_OUTPUT_PATH).parent)
            try:
                sandbox.exec("mkdir", "-p", output_dir).wait()
                with sandbox.open(ANALYSIS_OUTPUT_PATH, "w") as f:
                    f.write(analysis_md)
                print(f"{COLOR['GREEN']}  Saved to {ANALYSIS_OUTPUT_PATH}{COLOR['ENDC']}")
            except Exception as e:
                print(f"{COLOR['RED']}  Failed to write: {e}{COLOR['ENDC']}")
                return {"success": False, "error": f"Failed to save analysis: {e}"}

            return {"success": True, "analysis_path": ANALYSIS_OUTPUT_PATH}

        return analyze_multimodal
