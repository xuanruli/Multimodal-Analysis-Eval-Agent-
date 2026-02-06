import json
from typing import Literal

import modal
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.prompts import ChatPromptTemplate
from langgraph.config import get_config
from langgraph.types import Command

from ..core.config import (
    COLOR,
    MAX_ITERATIONS,
    REMOTE_DOCS_PATH,
    get_llm,
    get_sandbox_dependencies_str,
)
from ..core.prompts import SYSTEM_PROMPT_TEMPLATE
from ..sandbox import MediaLoader, SandboxTools
from ..utils.ast_tree import get_tree_string
from .state import GraphState


class Nodes:
    """Langgraph nodes for eval agent."""

    def __init__(
        self,
        sandbox: modal.Sandbox,
        debug: bool = False,
    ):
        self.sandbox = sandbox
        self.debug = debug
        self.llm = get_llm(debug=debug)

        if sandbox:
            self.sandbox_tools = SandboxTools(sandbox)
            self.tools = self.sandbox_tools.get_tools()
            self.media_loader = MediaLoader(sandbox)

        self.llm_with_tools = self.llm.bind_tools(self.tools)

    @property
    def node_map(self) -> dict:
        """Map of node functions."""
        return {
            "generate": self.generate,
            "handle_outputs": self.handle_outputs,
            "finish": self.finish,
        }

    async def generate(self, state: GraphState) -> Command[Literal["execute_tools", "finish"]]:
        """Resoning Node."""
        print(f"{COLOR['HEADER']} Generate Node{COLOR['ENDC']}")

        stored_messages = state.get("messages", [])
        stored_iterations = state.get("iterations", 0)
        msg_types = {}
        for m in stored_messages:
            t = type(m).__name__
            msg_types[t] = msg_types.get(t, 0) + 1
        print(f"  [DEBUG] State: {len(stored_messages)} msgs, iter={stored_iterations}")
        print(f"  [DEBUG] Types: {msg_types}")

        messages = list(state.get("messages", []))

        if not messages or not isinstance(messages[0], SystemMessage):
            docs_tree = get_tree_string(REMOTE_DOCS_PATH)
            prompt = ChatPromptTemplate.from_template(
                SYSTEM_PROMPT_TEMPLATE, template_format="jinja2"
            )
            system_prompt = prompt.format(
                docs_tree=docs_tree,
                sandbox_dependencies=get_sandbox_dependencies_str(),
            )
            messages = [SystemMessage(content=system_prompt)] + messages

        thread_id = get_config()["configurable"]["thread_id"]
        cache_key = f"cache_{thread_id}"

        response = await self.llm_with_tools.ainvoke(
            messages,
            prompt_cache_key=cache_key,
        )

        self._log_token_usage(response)

        response = self._process_response(response)

        iterations = state.get("iterations", 0) + 1
        print(f"{COLOR['BLUE']}  Iteration: {iterations}/{MAX_ITERATIONS}{COLOR['ENDC']}")

        if iterations >= MAX_ITERATIONS:
            print(f"{COLOR['YELLOW']}  Max iterations reached{COLOR['ENDC']}")
            return Command(
                update={"messages": [response], "iterations": iterations},
                goto="finish",
            )

        if isinstance(response, AIMessage) and response.tool_calls:
            print(f"{COLOR['BLUE']}  → Routing to: execute_tools{COLOR['ENDC']}")
            return Command(
                update={"messages": [response], "iterations": iterations},
                goto="execute_tools",
            )

        print(f"{COLOR['BLUE']}  → Routing to: finish{COLOR['ENDC']}")
        return Command(
            update={"messages": [response], "iterations": iterations},
            goto="finish",
        )

    def _process_response(self, response: AIMessage) -> AIMessage:
        """Process response to extract only text content."""
        if not isinstance(response.content, list):
            return response

        new_content = ""

        for block in response.content:
            if isinstance(block, str):
                new_content += block
            elif isinstance(block, dict):
                if block.get("type") == "text":
                    new_content += block.get("text", "")

        if new_content:
            return AIMessage(
                content=new_content,
                tool_calls=response.tool_calls,
                usage_metadata=response.usage_metadata,
                id=response.id,
                response_metadata=response.response_metadata,
            )

        return response

    async def handle_outputs(self, state: GraphState) -> Command[Literal["generate"]]:
        """Handler Node for special logic in eval agent."""
        print(f"{COLOR['HEADER']} Handle Outputs Node{COLOR['ENDC']}")

        report_dsl_outputs = []
        image_messages = []

        if self.media_loader:
            # check for any report dsl or image
            reports = await self.media_loader.pop_display_reports()
            report_dsl_outputs.extend(reports)
            if reports:
                print(f"{COLOR['BLUE']}  → {len(reports)} display reports captured{COLOR['ENDC']}")

            images = await self.media_loader.pop_display_images()
            if images:
                img_msg = self._create_image_message_state(images)
                if img_msg:
                    image_messages.append(img_msg)

        update_dict: dict = {"messages": image_messages} if image_messages else {}
        if report_dsl_outputs:
            update_dict["report_dsl_outputs"] = report_dsl_outputs

        messages = state.get("messages", [])
        if messages and isinstance(messages[-1], ToolMessage):
            print(f"{COLOR['BLUE']}  → Triggering files_updated event{COLOR['ENDC']}")
            update_dict["files_updated"] = True

        report_state = await self._sync_report_state_from_sandbox()
        if report_state:
            update_dict["report"] = report_state
            print(f"{COLOR['BLUE']}  → Report state synced{COLOR['ENDC']}")

        print(f"{COLOR['BLUE']}  → Routing to: generate{COLOR['ENDC']}")
        return Command(update=update_dict, goto="generate")

    async def _sync_report_state_from_sandbox(self) -> dict | None:
        report_state_file = "/data/.report_state.json"
        try:
            async with self.sandbox.open(report_state_file, "r") as f:
                content = await f.read.aio()
                return json.loads(content)
        except (FileNotFoundError, json.JSONDecodeError):
            return None
        except Exception as e:
            print(f"{COLOR['YELLOW']}  Failed to read report state: {e}{COLOR['ENDC']}")
            return None

    def _create_image_message_state(self, images: list[dict]) -> HumanMessage | None:
        if not images:
            return None

        content = []
        for img in images:
            label = img.get("label", "Image")
            path = img.get("path")
            data_url = img.get("data_url")
            if data_url:
                content.append({"type": "text", "text": f"\n=== {path} === {label} ==="})
                content.append(
                    {
                        "type": "image_url",
                        "image_url": {"url": data_url, "detail": "auto"},
                    }
                )

        if not content:
            return None

        print(f"{COLOR['GREEN']} Created image message with {len(images)} images{COLOR['ENDC']}")
        # Langgraph way to handle multimodal messages needs a HumanMessage
        return HumanMessage(content=content)

    def _log_token_usage(self, response: AIMessage) -> None:
        usage = getattr(response, "usage_metadata", None)
        if not usage:
            meta = getattr(response, "response_metadata", {})
            usage = meta.get("usage", {})

        if not usage:
            return

        input_tokens = usage.get("input_tokens", 0)
        output_tokens = usage.get("output_tokens", 0)
        total_tokens = usage.get("total_tokens", input_tokens + output_tokens)
        input_details = usage.get("input_token_details", {}) or {}
        output_details = usage.get("output_token_details", {}) or {}
        cached = input_details.get("cache_read", 0) if isinstance(input_details, dict) else 0
        reasoning = output_details.get("reasoning", 0) if isinstance(output_details, dict) else 0

        print(
            f"{COLOR['CYAN']}  Tokens: {input_tokens} in (+{cached} cached) → "
            f"{output_tokens} out (+{reasoning} reasoning) = {total_tokens}{COLOR['ENDC']}"
        )

    def finish(self, state: GraphState) -> dict:
        """Finish Node."""
        print(f"{COLOR['HEADER']} Finish Node{COLOR['ENDC']}")

        messages = list(state.get("messages", []))
        if not messages:
            return {"response": "No response generated."}

        for msg in reversed(messages):
            if isinstance(msg, AIMessage):
                if getattr(msg, "tool_calls", None):
                    continue
                if msg.content:
                    return {"response": str(msg.content)}

        return {"response": "No response generated."}
