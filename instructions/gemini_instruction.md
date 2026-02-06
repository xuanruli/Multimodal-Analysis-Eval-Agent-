# Gemini Models - General API Guide

Gemini is Google's most capable AI model family, built for multimodal understanding and generation across text, images, video, audio, and documents.

## Available Models

| Model | Code | Context (In/Out) | Knowledge Cutoff | Best For |
|-------|------|------------------|------------------|----------|
| **Gemini 3 Pro** | `gemini-3-pro-preview` | 1M / 64k | Jan 2025 | Complex reasoning, agentic workflows |
| **Gemini 3 Flash** | `gemini-3-flash-preview` | 1M / 64k | Jan 2025 | Pro intelligence at Flash speed |
| **Gemini 2.5 Flash** | `gemini-2.5-flash` | 1M / 8k | - | Fast, versatile, cost-effective |
| **Gemini 2.5 Pro** | `gemini-2.5-pro` | 1M / 64k | - | Complex tasks, long context |

---

## Pricing

### Gemini 3 Series

| Model | Input | Output |
|-------|-------|--------|
| **gemini-3-pro-preview** | $2/1M tokens (<200k), $4/1M (>200k) | $12/1M tokens (<200k), $18/1M (>200k) |
| **gemini-3-flash-preview** | $0.50/1M tokens | $3/1M tokens |

### Gemini 2.5 Series

| Model | Input | Output | Thinking Output |
|-------|-------|--------|-----------------|
| **gemini-2.5-flash** | $0.15/1M | $0.60/1M | $3.50/1M |
| **gemini-2.5-pro** | $1.25/1M (<200k), $2.50/1M (>200k) | $10/1M (<200k), $15/1M (>200k) | $10/1M |

> **Free Tier:** Available for `gemini-2.5-flash` and `gemini-3-flash-preview` only.

---

## Quick Start

The sandbox has `google-genai` pre-installed and `GOOGLE_API_KEY` in environment.

### Basic Text Generation

```python
from google import genai

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="How does AI work?"
)
print(response.text)
```

### With System Instructions

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    config=types.GenerateContentConfig(
        system_instruction="You are a helpful coding assistant."
    ),
    contents="Explain Python decorators"
)
print(response.text)
```

---

## Thinking / Reasoning

Gemini models can "think" before responding for complex tasks.

### Gemini 3: Thinking Level

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-3-pro-preview",
    contents="Solve this step by step: If 3x + 5 = 20, what is x?",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="high")
    ),
)
print(response.text)
```

**Gemini 3 Thinking Levels:**

| Level | Description | Use Case |
|-------|-------------|----------|
| `low` | Minimizes latency | Simple tasks, chat, high-throughput |
| `high` (default) | Maximizes reasoning | Complex reasoning, math, coding |
| `minimal` (Flash only) | Almost no thinking | Ultra-fast responses |
| `medium` (Flash only) | Balanced | General tasks |

### Gemini 2.5: Thinking Budget

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Solve this step by step: If 3x + 5 = 20, what is x?",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_budget=1024)
    ),
)
print(response.text)
```

> **Note:** Set `thinking_budget=0` to disable thinking. Don't mix `thinking_level` and `thinking_budget` in the same request.

---

## Image Understanding

### From Local File

```python
from google import genai
from google.genai import types
from pathlib import Path

client = genai.Client()

image_path = Path("/data/images/sample.jpg")
image_bytes = image_path.read_bytes()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
        "Describe this image in detail."
    ]
)
print(response.text)
```

### From URL

```python
from google import genai
from google.genai import types
import requests

client = genai.Client()

image_url = "https://example.com/image.jpg"
image_bytes = requests.get(image_url).content

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
        "What is in this image?"
    ]
)
print(response.text)
```

### Multiple Images

```python
from google import genai
from google.genai import types
from pathlib import Path

client = genai.Client()

image1 = Path("/data/images/before.jpg").read_bytes()
image2 = Path("/data/images/after.jpg").read_bytes()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        "What is different between these two images?",
        types.Part.from_bytes(data=image1, mime_type="image/jpeg"),
        types.Part.from_bytes(data=image2, mime_type="image/jpeg"),
    ]
)
print(response.text)
```

### Object Detection (Gemini 2.0+)

```python
from google import genai
from google.genai import types
from PIL import Image
import json

client = genai.Client()

image = Image.open("/data/images/sample.png")

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        image,
        "Detect all prominent items. Return JSON with box_2d as [ymin, xmin, ymax, xmax] normalized to 0-1000."
    ],
    config=types.GenerateContentConfig(response_mime_type="application/json")
)

# Convert normalized coordinates to absolute
width, height = image.size
boxes = json.loads(response.text)
for box in boxes:
    abs_y1 = int(box["box_2d"][0]/1000 * height)
    abs_x1 = int(box["box_2d"][1]/1000 * width)
    abs_y2 = int(box["box_2d"][2]/1000 * height)
    abs_x2 = int(box["box_2d"][3]/1000 * width)
    print(f"{box.get('label', 'object')}: [{abs_x1}, {abs_y1}, {abs_x2}, {abs_y2}]")
```

**Supported Image Formats:** PNG, JPEG, WEBP, HEIC, HEIF

---

## Video Understanding

### Upload and Analyze

```python
from google import genai
from google.genai import types

client = genai.Client()

# Upload video using Files API
video_file = client.files.upload(file="/data/videos/sample.mp4")

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        video_file,
        "Summarize this video. Include timestamps for key moments."
    ]
)
print(response.text)
```

### YouTube URL (Preview)

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=types.Content(
        parts=[
            types.Part(
                file_data=types.FileData(
                    file_uri="https://www.youtube.com/watch?v=VIDEO_ID"
                )
            ),
            types.Part(text="Summarize this video in 3 sentences.")
        ]
    )
)
print(response.text)
```

### Video Clipping

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=types.Content(
        parts=[
            types.Part(
                file_data=types.FileData(
                    file_uri="https://www.youtube.com/watch?v=VIDEO_ID"
                ),
                video_metadata=types.VideoMetadata(
                    start_offset="60s",
                    end_offset="120s"
                )
            ),
            types.Part(text="What happens in this segment?")
        ]
    )
)
print(response.text)
```

### Refer to Timestamps

```python
prompt = "What happens at 01:30 and 02:45?"
```

**Video Token Calculation:**
- Default: ~300 tokens/second (258 tokens/frame + 32 tokens/second audio)
- Low resolution: ~100 tokens/second

**Supported Formats:** MP4, MPEG, MOV, AVI, FLV, MPG, WEBM, WMV, 3GPP

---

## Audio Understanding

### Upload and Transcribe

```python
from google import genai

client = genai.Client()

audio_file = client.files.upload(file="/data/audio/sample.mp3")

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[audio_file, "Generate a transcript of this audio."]
)
print(response.text)
```

### Inline Audio (< 20MB)

```python
from google import genai
from google.genai import types
from pathlib import Path

client = genai.Client()

audio_bytes = Path("/data/audio/sample.mp3").read_bytes()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        "Describe this audio clip",
        types.Part.from_bytes(data=audio_bytes, mime_type="audio/mp3")
    ]
)
print(response.text)
```

### Refer to Timestamps

```python
prompt = "Provide a transcript from 02:30 to 03:29."
```

**Audio Token Calculation:** 32 tokens/second (1 minute = 1,920 tokens)

**Supported Formats:** WAV, MP3, AIFF, AAC, OGG, FLAC

---

## Document / PDF Processing

### Inline PDF (< 20MB)

```python
from google import genai
from google.genai import types
from pathlib import Path

client = genai.Client()

pdf_bytes = Path("/data/docs/report.pdf").read_bytes()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Part.from_bytes(data=pdf_bytes, mime_type="application/pdf"),
        "Summarize this document."
    ]
)
print(response.text)
```

### Large PDF via Files API

```python
from google import genai
import io
import httpx

client = genai.Client()

# From URL
pdf_url = "https://example.com/large-document.pdf"
doc_io = io.BytesIO(httpx.get(pdf_url).content)

uploaded_doc = client.files.upload(
    file=doc_io,
    config=dict(mime_type="application/pdf")
)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[uploaded_doc, "Extract key findings from this document."]
)
print(response.text)
```

**PDF Limits:** Up to 50MB or 1000 pages. Each page = 258 tokens.

---

## Media Resolution (Gemini 3)

Control token usage vs. quality for images/video:

```python
from google import genai
from google.genai import types
import base64

# Requires v1alpha API
client = genai.Client(http_options={'api_version': 'v1alpha'})

response = client.models.generate_content(
    model="gemini-3-pro-preview",
    contents=[
        types.Content(
            parts=[
                types.Part(text="What is in this image?"),
                types.Part(
                    inline_data=types.Blob(
                        mime_type="image/jpeg",
                        data=base64.b64decode("..."),
                    ),
                    media_resolution={"level": "media_resolution_high"}
                )
            ]
        )
    ]
)
```

**Resolution Settings:**

| Media Type | Recommended | Max Tokens |
|------------|-------------|------------|
| Images | `media_resolution_high` | 1120 |
| PDFs | `media_resolution_medium` | 560 |
| Video (general) | `media_resolution_low` | 70/frame |
| Video (OCR) | `media_resolution_high` | 280/frame |

---

## Streaming

```python
from google import genai

client = genai.Client()

response = client.models.generate_content_stream(
    model="gemini-2.5-flash",
    contents="Explain quantum computing in detail."
)

for chunk in response:
    print(chunk.text, end="")
```

---

## Multi-Turn Conversations (Chat)

```python
from google import genai

client = genai.Client()

chat = client.chats.create(model="gemini-2.5-flash")

response = chat.send_message("I have 2 dogs in my house.")
print(response.text)

response = chat.send_message("How many paws are in my house?")
print(response.text)

# View history
for message in chat.get_history():
    print(f"{message.role}: {message.parts[0].text}")
```

---

## Structured Output (JSON)

```python
from google import genai
from google.genai import types
from pydantic import BaseModel
from typing import List

class Recipe(BaseModel):
    name: str
    ingredients: List[str]
    steps: List[str]

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Give me a recipe for chocolate chip cookies",
    config=types.GenerateContentConfig(
        response_mime_type="application/json",
        response_json_schema=Recipe.model_json_schema()
    )
)

recipe = Recipe.model_validate_json(response.text)
print(recipe)
```

---

## Built-in Tools

Gemini has several built-in tools that extend its capabilities with real-time data and code execution.

| Tool | Description | Use Case |
|------|-------------|----------|
| **Google Search** | Access real-time web information | Current events, live data, fact-checking |
| **URL Context** | Fetch and analyze web page content | Summarizing articles, extracting data from URLs |
| **Code Execution** | Run Python code in sandbox | Math, data analysis, algorithms |
| **File Search** | Search through uploaded files | RAG over documents |

---

### Google Search Grounding

Connects the model to Google Search for real-time information. The model decides when to search based on the query.

**Basic Usage:**

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="What are today's top news stories?",
    config=types.GenerateContentConfig(
        tools=[{"google_search": {}}]
    )
)
print(response.text)
```

**Access Search Sources (Grounding Metadata):**

```python
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Who won the latest FIFA World Cup?",
    config=types.GenerateContentConfig(
        tools=[{"google_search": {}}]
    )
)

# Get the answer
print(response.text)

# Access grounding metadata (sources)
grounding_metadata = response.candidates[0].grounding_metadata
if grounding_metadata:
    print("\n--- Sources ---")
    for chunk in grounding_metadata.grounding_chunks:
        if chunk.web:
            print(f"- {chunk.web.title}: {chunk.web.uri}")
    
    # Search queries used
    if grounding_metadata.web_search_queries:
        print(f"\nSearch queries: {grounding_metadata.web_search_queries}")
```

**Dynamic Retrieval (Control When to Search):**

```python
from google.genai import types

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Explain quantum computing",
    config=types.GenerateContentConfig(
        tools=[
            types.Tool(
                google_search=types.GoogleSearch(),
            )
        ],
        # Dynamic retrieval threshold (0.0 = always search, 1.0 = never search)
        # Default is around 0.3
    )
)
```

**When to Use Google Search:**
- Current events, news, live scores
- Recent information (after model's knowledge cutoff)
- Fact-checking and verification
- Real-time data (weather, stock prices, etc.)

---

### URL Context

Fetches and analyzes content from specified URLs. The model can read web pages you reference.

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Summarize the main points from https://blog.google/technology/ai/",
    config=types.GenerateContentConfig(
        tools=[{"url_context": {}}]
    )
)
print(response.text)
```

**When to Use URL Context:**
- Analyzing specific web pages
- Extracting data from known URLs
- Comparing content across multiple URLs

---

### Code Execution

Runs Python code in a secure sandbox environment. Great for calculations, data processing, and algorithmic tasks.

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Calculate the factorial of 20 and verify it's correct",
    config=types.GenerateContentConfig(
        tools=[{"code_execution": {}}]
    )
)
print(response.text)

# Access executed code and results
for part in response.candidates[0].content.parts:
    if part.executable_code:
        print(f"\n--- Code ---\n{part.executable_code.code}")
    if part.code_execution_result:
        print(f"\n--- Output ---\n{part.code_execution_result.output}")
```

**Supported Libraries:**
- NumPy, Pandas, Matplotlib
- SymPy, SciPy
- Standard Python libraries

**When to Use Code Execution:**
- Complex calculations
- Data analysis and visualization
- Algorithm verification
- String/text processing

---

### Combining Multiple Tools

You can enable multiple tools in a single request:

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Search for the current Bitcoin price and calculate how much 0.5 BTC is worth",
    config=types.GenerateContentConfig(
        tools=[
            {"google_search": {}},
            {"code_execution": {}}
        ]
    )
)
print(response.text)
```

### Combined Tools with Structured Output (Gemini 3)

Gemini 3 can combine tools with JSON schema output:

```python
from google import genai
from pydantic import BaseModel
from typing import List

class WeatherInfo(BaseModel):
    location: str
    temperature: str
    condition: str
    sources: List[str]

client = genai.Client()

response = client.models.generate_content(
    model="gemini-3-pro-preview",
    contents="What is the current weather in Tokyo?",
    config={
        "tools": [
            {"google_search": {}},
            {"url_context": {}}
        ],
        "response_mime_type": "application/json",
        "response_json_schema": WeatherInfo.model_json_schema(),
    },
)
result = WeatherInfo.model_validate_json(response.text)
print(result)
```

### Tool Support by Model

| Tool | Gemini 3 | Gemini 2.5 | Notes |
|------|----------|------------|-------|
| Google Search | ✅ | ✅ | Free until Jan 5, 2026 for Gemini 3 |
| URL Context | ✅ | ✅ | |
| Code Execution | ✅ | ✅ | |
| File Search | ✅ | ✅ | |
| Maps Grounding | ❌ | ✅ | Not yet for Gemini 3 |
| Computer Use | ❌ | ✅ | Not yet for Gemini 3 |

---

## Thought Signatures (Gemini 3)

Gemini 3 uses thought signatures to maintain reasoning context across API calls.

**Key Points:**
- For **Function Calling**: Signatures are strictly validated. Missing = 400 error.
- For **Text/Chat**: Not strictly validated, but improves quality.
- For **Image Generation/Editing**: Strictly validated.

**SDK Handling:** If using official SDKs with chat history, thought signatures are handled automatically.

**Migration Dummy Signature:** When transferring from other models without a valid signature:
```python
"thoughtSignature": "context_engineering_is_the_way_to_go"
```

---

## Files API

### Upload File

```python
from google import genai

client = genai.Client()

uploaded_file = client.files.upload(file="/path/to/file.pdf")
print(f"Uploaded: {uploaded_file.name}")
print(f"URI: {uploaded_file.uri}")
```

### Get File Info

```python
file_info = client.files.get(name=uploaded_file.name)
print(file_info.model_dump_json(indent=2))
```

### List Files

```python
for f in client.files.list():
    print(f"{f.name}: {f.state}")
```

### Delete File

```python
client.files.delete(name=uploaded_file.name)
```

> **Note:** Files are automatically deleted after 48 hours.

---

## Count Tokens

```python
from google import genai

client = genai.Client()

response = client.models.count_tokens(
    model="gemini-2.5-flash",
    contents="How many tokens is this text?"
)
print(f"Total tokens: {response.total_tokens}")
```

---

## Temperature

- **Gemini 2.5:** Adjustable (0.0 - 2.0), default varies by model.
- **Gemini 3:** **Strongly recommend keeping at 1.0 (default)**. Lower values may cause looping or degraded performance.

```python
from google import genai
from google.genai import types

client = genai.Client()

# For Gemini 2.5 only
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Write a creative story",
    config=types.GenerateContentConfig(temperature=0.9)
)
```

---

## Structured Output (JSON Schema)

Gemini can generate responses that conform to a provided JSON Schema, guaranteeing predictable and parsable results.

### Basic Usage with Pydantic

```python
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import List, Optional

class Ingredient(BaseModel):
    name: str = Field(description="Name of the ingredient")
    quantity: str = Field(description="Quantity with units")

class Recipe(BaseModel):
    recipe_name: str
    prep_time_minutes: Optional[int]
    ingredients: List[Ingredient]
    instructions: List[str]

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Extract the recipe: Mix 2 cups flour, 1 cup sugar, bake at 350F for 30 min.",
    config={
        "response_mime_type": "application/json",
        "response_json_schema": Recipe.model_json_schema(),
    },
)

recipe = Recipe.model_validate_json(response.text)
print(recipe)
```

### Classification with Enum

```python
from typing import Literal

class Feedback(BaseModel):
    sentiment: Literal["positive", "neutral", "negative"]
    summary: str

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="The new UI is great! Very intuitive.",
    config={
        "response_mime_type": "application/json",
        "response_json_schema": Feedback.model_json_schema(),
    },
)
```

### Streaming Structured Output

```python
response_stream = client.models.generate_content_stream(
    model="gemini-2.5-flash",
    contents="Extract recipe details...",
    config={
        "response_mime_type": "application/json",
        "response_json_schema": Recipe.model_json_schema(),
    },
)

json_chunks = ""
for chunk in response_stream:
    json_chunks += chunk.text
    
# Parse complete JSON at the end
recipe = Recipe.model_validate_json(json_chunks)
```

### Structured Output with Tools (Gemini 3 Only)

```python
from pydantic import BaseModel
from typing import List

class SearchResult(BaseModel):
    title: str
    summary: str
    sources: List[str]

response = client.models.generate_content(
    model="gemini-3-pro-preview",
    contents="What's the weather in Tokyo today?",
    config={
        "tools": [{"google_search": {}}],
        "response_mime_type": "application/json",
        "response_json_schema": SearchResult.model_json_schema(),
    },
)
```

### Supported JSON Schema Types

| Type | Description |
|------|-------------|
| `string` | Text, supports `enum` and `format` |
| `number` | Floating-point, supports `minimum`/`maximum` |
| `integer` | Whole numbers |
| `boolean` | true/false |
| `object` | Key-value pairs with `properties` and `required` |
| `array` | Lists with `items`, `minItems`, `maxItems` |
| `null` | Use `{"type": ["string", "null"]}` for nullable |

---

## Function Calling

Function calling lets you connect models to external tools and APIs. The model determines when to call functions and provides the necessary parameters.

### Basic Function Calling

```python
from google import genai
from google.genai import types

# 1. Define function declaration
get_weather_fn = {
    "name": "get_weather",
    "description": "Gets current weather for a location.",
    "parameters": {
        "type": "object",
        "properties": {
            "location": {
                "type": "string",
                "description": "City and state, e.g., 'San Francisco, CA'"
            },
            "unit": {
                "type": "string",
                "enum": ["celsius", "fahrenheit"],
                "description": "Temperature unit"
            }
        },
        "required": ["location"]
    }
}

client = genai.Client()

# 2. Send request with function declarations
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="What's the weather in Boston?",
    config=types.GenerateContentConfig(
        tools=[types.Tool(function_declarations=[get_weather_fn])]
    )
)

# 3. Check for function call
if response.candidates[0].content.parts[0].function_call:
    fn_call = response.candidates[0].content.parts[0].function_call
    print(f"Function: {fn_call.name}")
    print(f"Args: {fn_call.args}")
    
    # 4. Execute your function (you implement this)
    # result = get_weather(**fn_call.args)
```

### Automatic Function Calling (Python Only)

The SDK can automatically handle the function call cycle:

```python
from google import genai
from google.genai import types

def get_weather(location: str, unit: str = "celsius") -> dict:
    """Gets current weather for a location.
    
    Args:
        location: City and state, e.g., 'San Francisco, CA'
        unit: Temperature unit (celsius or fahrenheit)
    
    Returns:
        Weather data dictionary.
    """
    # Your API call here
    return {"temperature": 22, "unit": unit, "condition": "sunny"}

client = genai.Client()

# SDK handles the entire function call cycle
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="What's the weather in Tokyo?",
    config=types.GenerateContentConfig(
        tools=[get_weather]  # Pass function directly
    )
)

print(response.text)  # "The weather in Tokyo is 22°C and sunny."
```

### Manual Function Call Handling

```python
from google import genai
from google.genai import types

client = genai.Client()
tools = types.Tool(function_declarations=[get_weather_fn])
config = types.GenerateContentConfig(tools=[tools])

# Initial request
contents = [
    types.Content(role="user", parts=[types.Part(text="What's the weather in NYC?")])
]

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=contents,
    config=config
)

# Handle function call
fn_call = response.candidates[0].content.parts[0].function_call
if fn_call:
    # Execute your function
    result = {"temperature": 18, "condition": "cloudy"}
    
    # Send result back
    contents.append(response.candidates[0].content)
    contents.append(types.Content(
        role="user",
        parts=[types.Part.from_function_response(
            name=fn_call.name,
            response={"result": result}
        )]
    ))
    
    # Get final response
    final_response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=contents,
        config=config
    )
    print(final_response.text)
```

### Parallel Function Calling

Multiple independent functions can be called in one response:

```python
# Model can return multiple function calls
for fn_call in response.function_calls:
    print(f"{fn_call.name}({fn_call.args})")
```

### Function Calling Modes

```python
config = types.GenerateContentConfig(
    tools=[tools],
    tool_config=types.ToolConfig(
        function_calling_config=types.FunctionCallingConfig(
            mode="ANY",  # Force function call
            allowed_function_names=["get_weather"]  # Limit to specific functions
        )
    )
)
```

| Mode | Description |
|------|-------------|
| `AUTO` (default) | Model decides whether to call function or respond with text |
| `ANY` | Model must call a function |
| `NONE` | Disable function calling |

### Best Practices

- **Clear descriptions:** Be specific about function purpose and parameters
- **Use enums:** For limited valid values, use `enum` instead of description
- **Strong typing:** Use specific types (`integer`, `string`) to reduce errors
- **Low temperature:** Use `temperature=0` for deterministic function calls (Gemini 2.5 only)
- **Limit tools:** Keep active tools to 10-20 for best accuracy
- **Validate:** Always validate function call results before using

---

## Best Practices

### Prompting
- **Be specific:** Direct, clear instructions work better than verbose prompts.
- **Context placement:** For large data, place instructions at the end after the data.
- **Anchor to data:** Start with "Based on the information above..."

### Images
- Ensure correct rotation.
- Use clear, non-blurry images.
- Place text prompt after the image in contents array.

### Video
- Use one video per prompt for best results.
- Fast action may lose detail at 1 FPS sampling.

### PDFs
- Rotate pages correctly before upload.
- Native text is extracted automatically in Gemini 3.

---

## Model Selection Guide

| Use Case | Recommended Model |
|----------|-------------------|
| Complex reasoning, math, coding | Gemini 3 Pro |
| Fast responses, high throughput | Gemini 2.5 Flash |
| Long document analysis | Gemini 2.5 Pro |
| Cost-sensitive applications | Gemini 2.5 Flash |
| Agentic workflows | Gemini 3 Pro |
| Real-time grounded responses | Gemini 3 with Google Search |

---

## Limitations

| Constraint | Value |
|------------|-------|
| Max images per request | 3,600 |
| Max video length | 2 hours (2M context) or 6 hours (low resolution) |
| Max audio length | 9.5 hours |
| Max PDF size | 50MB or 1000 pages |
| Inline data limit | 20MB total request size |
| File API retention | 48 hours |

---

## Error Handling

```python
from google import genai
from google.genai import types

client = genai.Client()

try:
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents="Hello"
    )
    print(response.text)
except Exception as e:
    print(f"Error: {e}")
```

Common errors:
- `400`: Invalid request (e.g., missing thought signature in Gemini 3)
- `429`: Rate limit exceeded
- `500`: Server error

---

## Migrating from Gemini 2.5 to Gemini 3

1. **Thinking:** Replace complex prompt engineering with `thinking_level: "high"`.
2. **Temperature:** Remove explicit temperature settings; use default 1.0.
3. **PDFs:** Test with `media_resolution_high` if parsing accuracy drops.
4. **Token usage:** May increase for PDFs, decrease for video.
5. **Segmentation:** Not supported in Gemini 3; use Gemini 2.5 Flash.
6. **Tools:** Maps grounding and Computer Use not yet supported.

