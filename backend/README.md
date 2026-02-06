# Model Evaluation Agent Backend

A LangGraph-based evaluation agent running on Modal with multimodal analysis and code execution capabilities.

## Features

- **LangGraph Agent**: Multi-step reasoning with tool calling (ReAct pattern)
- **Multimodal Analysis**: `analyze_multimodal` tool calls Gemini for image/video/audio analysis
- **Code Execution**: Safe Python execution in Modal Sandbox
- **Structured Reports**: DSL-based report generation with frontend rendering
- **Streaming API**: SSE-based real-time response streaming

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      LangGraph Flow                          │
│                                                              │
│   [generate] ──┬──► [execute_tools] ──┐                     │
│       ▲        │         │            │                     │
│       │        │    ┌────┴────┐       │                     │
│       │        │    │ Tools:  │       │                     │
│       │        │    │ • execute_code  │                     │
│       │        │    │ • analyze_multimodal │                │
│       │        │    └─────────┘       │                     │
│       │        │                      │                     │
│       └────────┴──────────────────────┘                     │
│                │                                             │
│                ▼                                             │
│            [finish] ──► END                                  │
└─────────────────────────────────────────────────────────────┘
```

## Setup

### Prerequisites

1. Install Modal CLI:
   ```bash
   pip install modal
   modal token new
   ```

2. Create Modal secrets at [Modal Secrets Dashboard](https://modal.com/secrets):
   - `openai-secret` with `OPENAI_API_KEY`
   - `gemini-secret` with `GOOGLE_API_KEY`
   - `langsmith-secret` with `LANGSMITH_API_KEY`
   - `googlecloud-secret` with `SERVICE_ACCOUNT_JSON`

### Install Dependencies

```bash
cd backend
uv sync
```

## Usage

### Deploy to Modal

```bash
modal deploy -m backend.app
```

### Local Development

```bash
# Run with a question
modal run -m backend.app --question "What evaluation data is available?"

# Debug mode (uses smaller model)
modal run -m backend.app --debug --question "List the files"
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/ask/stream` | POST | Stream agent responses (SSE) |
| `/health` | GET | Health check |
| `/files` | GET | List available files |
| `/upload` | POST | Upload file to sandbox |
| `/export` | POST | Export report to GCS |
| `/images/{path}` | GET | Serve images from sandbox |

## Project Structure

```
backend/
├── app.py              # Modal app, FastAPI endpoints
├── src/
│   ├── common.py       # GraphState, config, constants
│   ├── nodes.py        # LangGraph nodes (generate, execute_tools, finish)
│   ├── edges.py        # Graph construction
│   ├── tools.py        # Agent tools (execute_code, analyze_multimodal)
│   ├── schemas.py      # Pydantic models for structured output
│   ├── prompt.py       # System prompt template
│   └── sandbox_tools.py # Helper functions for sandbox
├── utils/
│   ├── stream.py       # SSE event serialization
│   ├── sandbox.py      # Sandbox management
│   ├── gcs.py          # GCS export
│   ├── report_dsl.py   # Report DSL functions
│   └── models.py       # Request/Response models
└── pyproject.toml
```

## Available Tools

### `execute_code`
Execute Python code in Modal Sandbox.

```python
execute_code(code="print('hello')", display_output=False)
```

- `code`: Python code to execute
- `display_output`: If True, stdout is rendered as report to user

### `analyze_multimodal`
Analyze queued multimodal content using Gemini reasoning model.

```python
# First, queue content in sandbox code:
from sandbox_tools import queue_for_analysis

queue_for_analysis("Model A Output", "/data/images/output1.png", "image")
queue_for_analysis("Model B Output", "/data/images/output2.png", "image")
queue_for_analysis("Model Response", "/data/outputs/response.txt", "long_output")

# Then call the tool (no parameters):
analyze_multimodal()
```

Returns:
- `success`: Whether analysis completed
- `analysis_path`: Path to saved MD analysis (`/data/.analysis/report.md`)

Media types: `"image"`, `"video"`, `"audio"`, `"long_output"`

## Models

- **Coding LLM**: `gpt-5.1-codex` (default) / `gpt-4o-mini` (debug)
- **Multimodal LLM**: `gemini-2.5-pro-preview-06-05` (for `analyze_multimodal`)

## Frontend Setup

After deploying the backend, set up the frontend:

```bash
cd frontend

npm install

echo "NEXT_PUBLIC_API_URL=https://your-username--model-eval-app-web.modal.run" > .env.local

npm run dev
```

Visit `http://localhost:3000` to use the agent.
