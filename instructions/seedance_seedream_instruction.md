# Seedance & Seedream API Reference

ByteDance's generative media models available through BytePlus ModelArk.

---

# Part 1: Seedance Video Generation

Seedance is ByteDance's video generation model with strong semantic understanding.

**Available Models:**

| Model | Model ID | Capabilities | Resolution | Duration | Audio |
|-------|----------|--------------|------------|----------|-------|
| Seedance 1.5 Pro | `seedance-1-5-pro-251215` | T2V, I2V (first frame), I2V (first+last frame) | 480p, 720p | 4-12s | ✅ |
| Seedance 1.0 Pro | `seedance-1-0-pro-250528` | T2V, I2V (first frame), I2V (first+last frame) | 480p, 720p, 1080p | 2-12s | ❌ |
| Seedance 1.0 Pro Fast | `seedance-1-0-pro-fast-251015` | T2V, I2V (first frame) | 480p, 720p, 1080p | 2-12s | ❌ |
| Seedance 1.0 Lite (T2V) | `seedance-1-0-lite-t2v-250428` | T2V | 480p, 720p, 1080p | 2-12s | ❌ |
| Seedance 1.0 Lite (I2V) | `seedance-1-0-lite-i2v-250428` | I2V (first frame), I2V (first+last frame), I2V (reference images) | 480p, 720p, 1080p | 2-12s | ❌ |

**Key Capabilities:**
- Text-to-Video (T2V)
- Image-to-Video - First Frame (I2V)
- Image-to-Video - First and Last Frames
- Image-to-Video - Reference Images (1-4 images, Seedance 1.0 Lite only)
- Audio-Video Generation (Seedance 1.5 Pro only)

---

## 1. Overview & Protocol

- **Base URL:** `https://ark.ap-southeast.bytepluses.com/api/v3`
- **Protocol:** HTTPS / JSON
- **Authentication:** Bearer Token with `ARK_API_KEY`
- **Workflow:** Asynchronous - Submit `POST` request → Get `task_id` → Poll with `GET` until completion

### Rate Limits

| Model | Online (RPM) | Online (Concurrency) | Offline (TPD) |
|-------|--------------|----------------------|---------------|
| Seedance 1.5 Pro | 600 | 10 | 500B |
| Seedance 1.0 Pro | 600 | 10 | 500B |
| Seedance 1.0 Pro Fast | 600 | 10 | 500B |
| Seedance 1.0 Lite | 300 | 5 | 250B |

---

## 2. Authentication

Use the `ARK_API_KEY` environment variable for Bearer token authentication.

```python
import os
from byteplussdkarkruntime import Ark

# Initialize client with API key from environment
client = Ark(
    base_url="https://ark.ap-southeast.bytepluses.com/api/v3",
    api_key=os.environ.get("ARK_API_KEY"),
)
```

**Get API Key:** https://console.byteplus.com/ark/region:ark+ap-southeast-1/apikey

---

## 3. Quick Start

Video generation is asynchronous:
1. Call `POST /contents/generations/tasks` → Returns `task_id`
2. Poll `GET /contents/generations/tasks/{id}` until status is `succeeded`
3. Download video from `content.video_url`

### Text-to-Video (Basic)

```python
import os
import time
from byteplussdkarkruntime import Ark

client = Ark(
    base_url="https://ark.ap-southeast.bytepluses.com/api/v3",
    api_key=os.environ.get("ARK_API_KEY"),
)

# Create task
result = client.content_generation.tasks.create(
    model="seedance-1-0-pro-250528",
    content=[{
        "type": "text",
        "text": "A cinematic shot of a lion walking through the savannah at sunset"
    }]
)
task_id = result.id

# Poll until complete
while True:
    status_result = client.content_generation.tasks.get(task_id=task_id)
    if status_result.status == "succeeded":
        video_url = status_result.content.video_url
        print(f"Video URL: {video_url}")
        break
    elif status_result.status == "failed":
        print(f"Error: {status_result.error}")
        break
    time.sleep(10)
```

### Image-to-Video (First Frame)

```python
result = client.content_generation.tasks.create(
    model="seedance-1-0-pro-250528",
    content=[
        {
            "type": "text",
            "text": "The cat slowly wakes up and stretches  --ratio adaptive  --dur 5"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/cat.png"}
        }
    ]
)
```

### Image-to-Video (First + Last Frame)

```python
result = client.content_generation.tasks.create(
    model="seedance-1-5-pro-251215",
    content=[
        {
            "type": "text",
            "text": "Smooth cinematic transition between scenes"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/start.png"},
            "role": "first_frame"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/end.png"},
            "role": "last_frame"
        }
    ],
    generate_audio=True,  # Optional: enable audio (Seedance 1.5 Pro only)
)
```

### Image-to-Video (Reference Images, 1-4 images)

> Only supported by `seedance-1-0-lite-i2v-250428`

```python
result = client.content_generation.tasks.create(
    model="seedance-1-0-lite-i2v-250428",
    content=[
        {
            "type": "text",
            "text": "A boy from [Image 1] and a dog from [Image 2] playing in the park from [Image 3]"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/boy.png"},
            "role": "reference_image"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/dog.png"},
            "role": "reference_image"
        },
        {
            "type": "image_url",
            "image_url": {"url": "https://example.com/park.png"},
            "role": "reference_image"
        }
    ]
)
```

### With Audio Generation (Seedance 1.5 Pro)

```python
result = client.content_generation.tasks.create(
    model="seedance-1-5-pro-251215",
    content=[{
        "type": "text",
        "text": "A pianist playing a gentle melody, soft piano music playing"
    }],
    generate_audio=True,  # Enable audio generation
)
```

**Audio Prompt Tips:**
- Model auto-generates voice, sound effects, or background music based on prompt
- **Dialogue should be in double quotes:**
  ```python
  "A man stops a woman and says, \"Remember, never point your finger at the moon.\""
  ```
- Describe audio elements in prompt: "gentle piano music", "birds chirping", "rain falling"

---

## 4. API Endpoints

### Create Task

- **Endpoint:** `POST /api/v3/contents/generations/tasks`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `model` | string | Yes | Model ID (e.g., `seedance-1-5-pro-251215`) |
| `content` | array | Yes | List of content items (text and/or images) |
| `generate_audio` | boolean | No | Enable audio generation (Seedance 1.5 Pro only) |
| `service_tier` | string | No | `default` (online) or `flex` (offline, 50% cheaper) |
| `execution_expires_after` | integer | No | Task expiration threshold in seconds. Default: 172800 (48h). Range: [3600, 259200] |
| `callback_url` | string | No | Webhook URL for status updates |
| `return_last_frame` | boolean | No | Return last frame URL for consecutive video generation |

#### Content Item Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | `text` or `image_url` |
| `text` | string | Conditional | Text prompt (when type=text) |
| `image_url` | object | Conditional | `{"url": "..."}` — supports **HTTP URL or Base64 data URL** |
| `role` | string | No | `first_frame`, `last_frame`, or `reference_image` |

#### Image URL Formats (Local Files Supported!)

The `image_url.url` field supports two formats:

1. **Base64 Data URL (Recommended for local files)**:
   ```python
   import base64
   
   with open("/data/images/my_image.png", "rb") as f:
       b64 = base64.b64encode(f.read()).decode()
   
   {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}}
   ```

2. **HTTP/HTTPS URL**: Direct link to an accessible image
   ```python
   {"type": "image_url", "image_url": {"url": "https://cdn.example.com/image.png"}}
   ```

> Seedance **requires** the `data:image/<format>;base64,` prefix for Base64 images.

#### Helper Function for Local Images

```python
import base64
from pathlib import Path


def image_to_base64_url(image_path: str | Path) -> str:
    """
    Convert local image file to Base64 data URL for Seedance API.
    
    Args:
        image_path: Path to the local image file
    
    Returns:
        Base64 data URL string (with data:image/... prefix)
    """
    path = Path(image_path)
    ext = path.suffix.lower().lstrip(".")
    
    # Map extensions to MIME types
    mime_map = {"jpg": "jpeg", "jpeg": "jpeg", "png": "png", "webp": "webp", "gif": "gif"}
    mime_type = mime_map.get(ext, "png")
    
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    
    return f"data:image/{mime_type};base64,{b64}"


# Usage:
image_url = image_to_base64_url("/data/images/input.png")
content = [
    {"type": "text", "text": "Animate this scene"},
    {"type": "image_url", "image_url": {"url": image_url}}
]
```

### Query Task

- **Endpoint:** `GET /api/v3/contents/generations/tasks/{task_id}`

### List Tasks

- **Endpoint:** `GET /api/v3/contents/generations/tasks`

| Parameter | Type | Description |
|-----------|------|-------------|
| `page_size` | integer | Number of results per page |
| `status` | string | Filter by status (`queued`, `running`, `succeeded`, `failed`) |

### Delete/Cancel Task

- **Endpoint:** `DELETE /api/v3/contents/generations/tasks/{task_id}`

---

## 5. Video Output Specifications

Control video output by appending `--[parameter]` to the text prompt:

```python
content=[{
    "type": "text",
    "text": "A cat yawning at the camera  --rs 720p --rt 16:9 --dur 5 --fps 24 --wm true"
}]
```

### Parameters

| Parameter | Short | Values | Description |
|-----------|-------|--------|-------------|
| `--rs` | resolution | `480p`, `720p`, `1080p` | Video resolution |
| `--rt` | ratio | `16:9`, `4:3`, `1:1`, `3:4`, `9:16`, `21:9`, `adaptive` | Aspect ratio |
| `--dur` | duration | See table below | Duration in seconds (⚠️ varies by model) |
| `--frames` | frames | `29-289` | Frame count (alternative to duration, **not supported by 1.5 Pro**) |
| `--fps` | framerate | `24` | Frame rate |
| `--wm` | watermark | `true`, `false` | Include watermark |
| `--seed` | seed | integer | Random seed for reproducibility |
| `--cf` | camera_fixed | `true`, `false` | Fix camera position (not supported for reference images) |

### Duration Limits by Model

| Model | Duration Range | Notes |
|-------|---------------|-------|
| **Seedance 1.5 Pro** | **4-12s** or **-1** | Minimum 4 seconds (NOT 2s!). Set `-1` for auto-length |
| Seedance 1.0 Pro | 2-12s | Full range |
| Seedance 1.0 Pro Fast | 2-12s | Full range |
| Seedance 1.0 Lite | 2-12s | Full range |

**Seedance 1.5 Pro Auto-Duration:** Set `--dur -1` to let the model decide optimal length (4-12s):
```python
"text": "A dramatic scene unfolds  --dur -1"  # Model chooses best duration
```

**Common Error:** Using `--dur 2` or `--dur 3` with Seedance 1.5 Pro will fail:
```
Error: the specified duration is not supported for model seedance-1-5-pro
```

**Safe default:** Use `--dur 5` which works for all models.

### Frames Parameter (Alternative to Duration)

For precise control over video length (including fractional seconds), use `--frames` instead of `--dur`:

```python
# Formula: frames = duration × 24
# Valid range: [29, 289], must be in format 25 + 4n

"text": "A quick motion  --frames 57"  # 57/24 = 2.375 seconds
```

| Desired Duration | Calculation | Valid Frames |
|-----------------|-------------|--------------|
| 2s | 2 × 24 = 48 | 49 (closest: 25+4×6) |
| 2.5s | 2.5 × 24 = 60 | 61 (closest: 25+4×9) |
| 5s | 5 × 24 = 120 | 121 (closest: 25+4×24) |

> ⚠️ **Note:** `--frames` is NOT supported by Seedance 1.5 Pro.

### Resolution by Aspect Ratio

**720p Gear:**

| Aspect Ratio | Resolution |
|--------------|------------|
| 16:9 | 1280×720 |
| 4:3 | 1112×834 |
| 1:1 | 960×960 |
| 3:4 | 834×1112 |
| 9:16 | 720×1280 |
| 21:9 | 1470×630 |

**1080p Gear:**

| Aspect Ratio | Resolution |
|--------------|------------|
| 16:9 | 1920×1088 |
| 4:3 | 1664×1248 |
| 1:1 | 1440×1440 |
| 3:4 | 1248×1664 |
| 9:16 | 1088×1920 |
| 21:9 | 2176×928 |

---

## 6. Task Response Structure

### Create Task Response

```json
{
  "id": "cgt-2025******-****"
}
```

### Query Task Response (Success)

```json
{
  "id": "cgt-2025****",
  "model": "seedance-1-0-pro-250528",
  "status": "succeeded",
  "content": {
    "video_url": "https://ark-content-generation-ap-southeast-1.tos-ap-southeast-1.volces.com/****",
    "last_frame_url": "https://..."
  },
  "usage": {
    "completion_tokens": 246840,
    "total_tokens": 246840
  },
  "created_at": 1765510475,
  "updated_at": 1765510559,
  "seed": 58944,
  "resolution": "1080p",
  "ratio": "16:9",
  "duration": 5,
  "frames": null,
  "framespersecond": 24,
  "generate_audio": false,
  "service_tier": "default",
  "execution_expires_after": 172800
}
```

> **Note:** Only one of `duration` or `frames` is returned. If `--frames` was specified, `frames` is returned; otherwise `duration`.

### Task Status Values

| Status | Description |
|--------|-------------|
| `queued` | Task is in queue |
| `running` | Currently generating |
| `succeeded` | Completed successfully |
| `failed` | Generation failed |
| `expired` | Task expired (offline mode) |

---

## 7. Advanced Features

### Webhook Notifications

Receive status updates via POST requests to your server:

```python
result = client.content_generation.tasks.create(
    model="seedance-1-0-pro-250528",
    content=[{"type": "text", "text": "A sunset over the ocean"}],
    callback_url="https://your-server.com/webhook",
)
```

Webhook payload structure matches the Query Task response.

### Offline Inference (50% Cheaper)

For latency-insensitive workloads:

```python
result = client.content_generation.tasks.create(
    model="seedance-1-0-pro-250528",
    content=[{"type": "text", "text": "A sunset over the ocean"}],
    service_tier="flex",  # Enable offline mode
    execution_expires_after=172800,  # 48 hours timeout
)
```

### Generate Consecutive Videos

Use `last_frame_url` from previous video as input for the next:

```python
def generate_video_chain(prompts, initial_image_url):
    """Generate a chain of consecutive videos."""
    video_urls = []
    current_image = initial_image_url
    
    for prompt in prompts:
        result = client.content_generation.tasks.create(
            model="seedance-1-0-pro-250528",
            content=[
                {"type": "text", "text": f"{prompt}  --ratio adaptive  --dur 5"},
                {"type": "image_url", "image_url": {"url": current_image}}
            ],
            return_last_frame=True,
        )
        
        # Poll for completion
        while True:
            status = client.content_generation.tasks.get(task_id=result.id)
            if status.status == "succeeded":
                video_urls.append(status.content.video_url)
                current_image = status.content.last_frame_url
                break
            elif status.status == "failed":
                raise Exception(f"Failed: {status.error}")
            time.sleep(10)
    
    return video_urls
```

---

## 8. Pricing

### Billing Formula

Video generation uses token-based billing:

```
Inference Cost = Token Unit Price × Video Token Consumption
```

Token consumption is approximately calculated as:

```
Video Token Consumption ≈ (Width × Height × Frame Rate × Duration) / 1024
```

> **Note:** The actual number of tokens used is determined by the `usage` field in the API response. Charges apply only to successfully generated videos.

### Unit Pricing

| Model | Online Inference (USD/M Tokens) | Offline Inference (USD/M Tokens) |
|-------|--------------------------------|----------------------------------|
| Seedance 1.5 Pro (with audio) | 2.4 | 1.2 |
| Seedance 1.5 Pro (without audio) | 1.2 | 0.6 |
| Seedance 1.0 Pro | 2.5 | 1.25 |
| Seedance 1.0 Pro Fast | 1.0 | 0.5 |
| Seedance 1.0 Lite | 1.8 | 0.9 |

### Billing Examples

#### Seedance 1.5 Pro

| Resolution | Ratio | Dimensions (px) | FPS | Duration | Tokens | Price (No Audio) | Price (With Audio) |
|------------|-------|-----------------|-----|----------|--------|------------------|-------------------|
| 480p | 16:9 | 864×496 | 24 | 5s | 50,220 | $0.06 | $0.12 |
| 480p | 1:1 | 640×640 | 24 | 5s | 48,000 | $0.06 | $0.12 |
| 720p | 16:9 | 1280×720 | 24 | 5s | 108,000 | $0.13 | $0.26 |
| 720p | 1:1 | 960×960 | 24 | 5s | 108,000 | $0.13 | $0.26 |

#### Seedance 1.0 Pro

| Resolution | Ratio | Dimensions (px) | FPS | Duration | Tokens | Price (USD) |
|------------|-------|-----------------|-----|----------|--------|-------------|
| 480p | 16:9 | 864×480 | 24 | 5s | 48,600 | $0.12 |
| 480p | 16:9 | 864×480 | 24 | 10s | 97,000 | $0.24 |
| 720p | 16:9 | 1248×704 | 24 | 5s | 102,960 | $0.26 |
| 720p | 16:9 | 1248×704 | 24 | 10s | 205,920 | $0.51 |
| 1080p | 16:9 | 1920×1088 | 24 | 5s | 244,800 | $0.61 |
| 1080p | 16:9 | 1920×1088 | 24 | 10s | 489,600 | $1.22 |
| 1080p | 1:1 | 1440×1440 | 24 | 5s | 243,000 | $0.61 |
| 1080p | 21:9 | 2176×928 | 24 | 10s | 473,280 | $1.18 |

#### Seedance 1.0 Pro Fast

| Resolution | Ratio | Dimensions (px) | FPS | Duration | Tokens | Price (USD) |
|------------|-------|-----------------|-----|----------|--------|-------------|
| 480p | 16:9 | 864×480 | 24 | 5s | 48,600 | $0.05 |
| 720p | 16:9 | 1248×704 | 24 | 5s | 102,960 | $0.10 |
| 720p | 16:9 | 1248×704 | 24 | 10s | 205,920 | $0.21 |
| 1080p | 16:9 | 1920×1088 | 24 | 5s | 244,800 | $0.24 |
| 1080p | 16:9 | 1920×1088 | 24 | 10s | 489,600 | $0.49 |

#### Seedance 1.0 Lite

| Resolution | Ratio | Dimensions (px) | FPS | Duration | Tokens | Price (USD) |
|------------|-------|-----------------|-----|----------|--------|-------------|
| 480p | 16:9 | 864×480 | 24 | 5s | 48,600 | $0.09 |
| 720p | 16:9 | 1248×704 | 24 | 5s | 102,960 | $0.19 |
| 720p | 16:9 | 1248×704 | 24 | 10s | 205,920 | $0.37 |
| 1080p | 16:9 | 1920×1088 | 24 | 5s | 244,800 | $0.44 |
| 1080p | 16:9 | 1920×1088 | 24 | 10s | 489,600 | $0.88 |

### Free Credits

Each model includes **200M tokens** of free credit.

---

## 9. Usage Limitations

### Image Input Requirements

| Constraint | Value |
|------------|-------|
| Formats | JPEG, PNG, WebP, BMP, TIFF, GIF (**1.5 Pro also supports HEIC, HEIF**) |
| Aspect ratio | 0.4 ~ 2.5 |
| Short side | > 300 px |
| Long side | < 6000 px |
| Max file size | 30 MB |

**Base64 Supported:**
- **Local files work!** Convert to base64 data URL: `data:image/png;base64,{b64_string}`
- Unlike Kling API, Seedance **requires** the `data:image/...;base64,` prefix

```python
import base64
with open("local_image.png", "rb") as f:
    b64_url = f"data:image/png;base64,{base64.b64encode(f.read()).decode()}"
```

### Retention Period
- Task data retained for **24 hours** only
- Download generated videos promptly

### Image Cropping Logic
When video aspect ratio differs from input image, ModelArk auto-crops using center-based cropping:
- If image is "too tall" → Width-based cropping
- If image is "too wide" → Height-based cropping
- Crop area is always centered

### Content Restrictions
- No real people/celebrities
- No copyrighted content
- No explicit/violent content

---

## 10. Complete Python Example

```python
"""
Seedance Video Generation - Complete Example
"""

import base64
import os
import time
from pathlib import Path

import requests
from byteplussdkarkruntime import Ark


# Initialize client
client = Ark(
    base_url="https://ark.ap-southeast.bytepluses.com/api/v3",
    api_key=os.environ.get("ARK_API_KEY"),
)


def image_to_base64_url(image_path: str | Path) -> str:
    """
    Convert local image file to Base64 data URL for Seedance API.
    
    Args:
        image_path: Path to the local image file
    
    Returns:
        Base64 data URL string (with data:image/... prefix required by Seedance)
    """
    path = Path(image_path)
    ext = path.suffix.lower().lstrip(".")
    mime_map = {"jpg": "jpeg", "jpeg": "jpeg", "png": "png", "webp": "webp", "gif": "gif"}
    mime_type = mime_map.get(ext, "png")
    
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    return f"data:image/{mime_type};base64,{b64}"


def generate_video(
    prompt: str,
    model: str = "seedance-1-0-pro-250528",
    image_path: str | Path | None = None,
    generate_audio: bool = False,
    output_path: str | None = None,
) -> dict:
    """
    Generate a video with polling and optional download.
    
    Args:
        prompt: Text description of the video
        model: Model ID to use
        image_path: Optional local image path for first frame (will be converted to Base64)
        generate_audio: Enable audio (Seedance 1.5 Pro only)
        output_path: Local path to save video (optional)
    
    Returns:
        dict with video_url, duration, status
    """
    # Build content
    content = [{"type": "text", "text": prompt}]
    if image_path:
        image_url = image_to_base64_url(image_path)
        content.append({
            "type": "image_url",
            "image_url": {"url": image_url}
        })
    
    # Create task
    print(f"Creating video task...")
    result = client.content_generation.tasks.create(
        model=model,
        content=content,
        generate_audio=generate_audio,
    )
    task_id = result.id
    print(f"Task ID: {task_id}")
    
    # Poll for completion
    start_time = time.time()
    while True:
        status_result = client.content_generation.tasks.get(task_id=task_id)
        status = status_result.status
        elapsed = int(time.time() - start_time)
        print(f"[{elapsed}s] Status: {status}")
        
        if status == "succeeded":
            video_url = status_result.content.video_url
            duration = status_result.duration
            
            # Download if output path provided
            if output_path:
                print(f"Downloading video...")
                response = requests.get(video_url, timeout=300)
                with open(output_path, "wb") as f:
                    f.write(response.content)
                print(f"Saved to: {output_path}")
            
            return {
                "status": "success",
                "video_url": video_url,
                "duration": duration,
                "task_id": task_id,
            }
        
        elif status == "failed":
            return {
                "status": "failed",
                "error": str(status_result.error),
                "task_id": task_id,
            }
        
        time.sleep(10)


def generate_video_i2v_with_frames(
    prompt: str,
    first_frame_url: str,
    last_frame_url: str = None,
    model: str = "seedance-1-5-pro-251215",
    generate_audio: bool = True,
) -> dict:
    """Generate video with first frame (and optional last frame)."""
    content = [{"type": "text", "text": prompt}]
    
    # Add first frame
    first_frame = {
        "type": "image_url",
        "image_url": {"url": first_frame_url},
    }
    if last_frame_url:
        first_frame["role"] = "first_frame"
    content.append(first_frame)
    
    # Add last frame if provided
    if last_frame_url:
        content.append({
            "type": "image_url",
            "image_url": {"url": last_frame_url},
            "role": "last_frame"
        })
    
    result = client.content_generation.tasks.create(
        model=model,
        content=content,
        generate_audio=generate_audio,
    )
    
    # Poll (simplified)
    while True:
        status_result = client.content_generation.tasks.get(task_id=result.id)
        if status_result.status == "succeeded":
            return {
                "status": "success",
                "video_url": status_result.content.video_url,
            }
        elif status_result.status == "failed":
            return {"status": "failed", "error": str(status_result.error)}
        time.sleep(10)


# Example usage
if __name__ == "__main__":
    # Text-to-Video
    result = generate_video(
        prompt="A serene mountain lake at sunrise, mist rising from the water",
        model="seedance-1-0-pro-250528",
        output_path="output_t2v.mp4",
    )
    print(f"Result: {result}")
    
    # Image-to-Video with local image file
    result = generate_video(
        prompt="The scene comes to life with gentle movement  --dur 5",
        model="seedance-1-5-pro-251215",
        image_path="/data/images/input.png",  # Local file, converted to Base64 automatically
        generate_audio=True,
        output_path="output_i2v.mp4",
    )
    print(f"Result: {result}")
```

---

## 11. cURL Examples

### Model IDs Quick Reference

| Model | Model ID | Use Case |
|-------|----------|----------|
| Seedance 1.5 Pro | `seedance-1-5-pro-251215` | Best quality, audio support, 4-12s |
| Seedance 1.0 Pro | `seedance-1-0-pro-250528` | High quality, 1080p, 2-12s |
| Seedance 1.0 Pro Fast | `seedance-1-0-pro-fast-251015` | Faster generation, T2V & I2V first frame only |
| Seedance 1.0 Lite T2V | `seedance-1-0-lite-t2v-250428` | Text-to-video only, cheaper |
| Seedance 1.0 Lite I2V | `seedance-1-0-lite-i2v-250428` | Image-to-video, supports reference images (1-4) |

### Create Text-to-Video Task

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedance-1-0-pro-250528",
    "content": [
      {
        "type": "text",
        "text": "A lion walking through the savannah at sunset  --rs 720p --dur 5"
      }
    ]
  }'
```

### Create Image-to-Video Task with Audio

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedance-1-5-pro-251215",
    "content": [
      {
        "type": "text",
        "text": "The girl opens her eyes and smiles  --ratio adaptive  --dur 5"
      },
      {
        "type": "image_url",
        "image_url": {
          "url": "https://example.com/portrait.png"
        }
      }
    ],
    "generate_audio": true
  }'
```


### Create I2V with Reference Images (Lite Only)

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedance-1-0-lite-i2v-250428",
    "content": [
      {
        "type": "text",
        "text": "A boy from [Image 1] and a dog from [Image 2] playing in the park"
      },
      {
        "type": "image_url",
        "image_url": {"url": "https://example.com/boy.png"},
        "role": "reference_image"
      },
      {
        "type": "image_url",
        "image_url": {"url": "https://example.com/dog.png"},
        "role": "reference_image"
      }
    ]
  }'
```

### Query Task Status

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks/cgt-2025**** \
  -H "Authorization: Bearer $ARK_API_KEY"
```

### Delete/Cancel Task

```bash
curl -X DELETE https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks/cgt-2025**** \
  -H "Authorization: Bearer $ARK_API_KEY"
```

---

## 12. Prompt Tips

**Structure:** `Subject + Action + Style + Camera (optional) + Ambiance (optional)`

**Examples:**
- Basic: `"A cat stretching on a sunny windowsill"`
- With style: `"Photorealistic style: A hiker walking through a forest at dawn"`
- With camera: `"A bird taking flight, slow motion, close-up shot"`
- With audio cue (1.5 Pro): `"A pianist playing softly, gentle piano music in the background"`

**Best Practices:**
1. Be specific about subject and motion
2. Use descriptive adjectives for style
3. Specify camera movement if needed
4. Add audio descriptions for Seedance 1.5 Pro
5. Use `--ratio adaptive` for image-to-video to preserve aspect ratio

---

---

# Part 2: Seedream Image Generation

Seedream is ByteDance's advanced image generation model supporting text-to-image, image-to-image, multi-image fusion, and batch generation.

**Available Models:**

| Model | Model ID | Capabilities | Max Images/Min | Price (USD/image) | Free Credit |
|-------|----------|--------------|----------------|-------------------|-------------|
| Seedream 4.5 | `seedream-4-5-251128` | T2I, I2I, Multi-Image, Batch | 500 | $0.04 | 200 images |
| Seedream 4.0 | `seedream-4-0-250828` | T2I, I2I, Multi-Image, Batch | 500 | $0.03 | 200 images |
| Seedream 3.0 T2I | `seedream-3-0-t2i` | T2I | 500 | $0.03 | 200 images |
| SeedEdit 3.0 I2I | `seededit-3-0-i2i` | I2I | 500 | $0.03 | 200 images |

**Key Capabilities:**
- Text-to-Image (T2I)
- Single Image-to-Image (I2I) editing
- Multi-reference image blending (up to 14 images)
- Sequential batch image generation
- Streaming output support

---

## 13. Seedream Overview & Protocol

- **Base URL:** `https://ark.ap-southeast.bytepluses.com/api/v3`
- **Endpoint:** `POST /api/v3/images/generations`
- **Protocol:** HTTPS / JSON (Synchronous)
- **Authentication:** Bearer Token with `ARK_API_KEY`

### Model Comparison

| Feature | Seedream 4.5 | Seedream 4.0 |
|---------|--------------|--------------|
| Subject consistency | ✅ Enhanced | ✅ Good |
| Portrait refinement | ✅ Enhanced | ✅ Good |
| Small-text generation | ✅ Enhanced | ✅ Basic |
| Multi-image composition | ✅ Significantly stronger | ✅ Good |
| Prompt optimization mode | `standard` only | `standard`, `fast` |
| Price per image | $0.04 | $0.03 |

---

## 14. Seedream Quick Start

### Text-to-Image (Basic)

```python
import os
from byteplussdkarkruntime import Ark

client = Ark(
    base_url="https://ark.ap-southeast.bytepluses.com/api/v3",
    api_key=os.environ.get("ARK_API_KEY"),
)

response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Vibrant close-up editorial portrait, model with piercing gaze, wearing a sculptural hat, rich color blocking, sharp focus on eyes, shallow depth of field, Vogue magazine cover aesthetic, shot on medium format, dramatic studio lighting.",
    size="2K",
    response_format="url",
    watermark=False
)

print(response.data[0].url)
```

### Image-to-Image (Single Image Editing)

```python
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Keep the model's pose and the flowing shape of the liquid dress unchanged. Change the clothing material from silver metal to completely transparent clear water.",
    image="https://example.com/input.png",
    size="2K",
    response_format="url",
    watermark=False
)

print(response.data[0].url)
```

### Multi-Image Blending

```python
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Replace the clothing in image 1 with the outfit from image 2.",
    image=[
        "https://example.com/model.png",
        "https://example.com/outfit.png"
    ],
    size="2K",
    sequential_image_generation="disabled",
    response_format="url",
    watermark=False
)

print(response.data[0].url)
```

---

## 15. Batch Image Generation

Generate multiple thematically related images in a single request.

**Batch Error Handling:**
- If an image fails due to **content filter**: Generation continues for remaining images
- If an image fails due to **500 error**: Generation stops, no subsequent images generated
- Only successfully generated images are charged

### Text-to-Batch-Image

```python
from byteplussdkarkruntime.types.images.images import SequentialImageGenerationOptions

response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Generate a series of 4 coherent illustrations focusing on the same corner of a courtyard across the four seasons, presented in a unified style.",
    size="2K",
    sequential_image_generation="auto",
    sequential_image_generation_options=SequentialImageGenerationOptions(max_images=4),
    response_format="url",
    watermark=False
)

for image in response.data:
    print(f"URL: {image.url}, Size: {image.size}")
```

### Image-to-Batch-Image

```python
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Using this LOGO as a reference, create a visual design system for an outdoor sports brand named GREEN, including packaging bags, hats, cards, lanyards.",
    image="https://example.com/logo.png",
    size="2K",
    sequential_image_generation="auto",
    sequential_image_generation_options=SequentialImageGenerationOptions(max_images=4),
    response_format="url",
    watermark=False
)

for image in response.data:
    print(f"URL: {image.url}, Size: {image.size}")
```

### Multi-Image-to-Batch-Image

```python
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Generate 3 images of a girl and a cow plushie happily riding a roller coaster in an amusement park, depicting morning, noon, and night.",
    image=[
        "https://example.com/girl.png",
        "https://example.com/plushie.png"
    ],
    size="2K",
    sequential_image_generation="auto",
    sequential_image_generation_options=SequentialImageGenerationOptions(max_images=3),
    response_format="url",
    watermark=False
)

for image in response.data:
    print(f"URL: {image.url}, Size: {image.size}")
```

---

## 16. Seedream API Parameters

### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `model` | string | Yes | Model ID (e.g., `seedream-4-5-251128`) |
| `prompt` | string | Yes | Text description (max 600 English words) |
| `image` | string or array | No | Input image URL(s) for I2I or multi-image (max 14 images) |
| `size` | string | No | Output size: `1K`, `2K`, `4K`, or `WIDTHxHEIGHT` |
| `response_format` | string | No | `url` or `b64_json` |
| `watermark` | boolean | No | Add "AI generated" watermark |
| `stream` | boolean | No | Enable streaming output (4.0/4.5 only) |
| `sequential_image_generation` | string | No | `auto` (batch) or `disabled` (single) (4.0/4.5 only) |
| `sequential_image_generation_options` | object | No | `{"max_images": N}` for batch (max 15, input+output ≤ 15) |
| `optimize_prompt_options` | object | No | `{"mode": "standard"}` or `{"mode": "fast"}` (4.0 only) |
| `seed` | integer | No | Random seed [-1, 2147483647] (**3.0 series only**) |
| `guidance_scale` | float | No | Prompt adherence [1-10], default 2.5 for t2i, 5.5 for i2i (**3.0 series only**) |

### Size Specifications

**Method 1: Resolution Preset**
| Value | Seedream 4.5 | Seedream 4.0 | Seedream 3.0 T2I | SeedEdit 3.0 I2I |
|-------|--------------|--------------|------------------|------------------|
| `1K` | ❌ | ✅ | ❌ | ❌ |
| `2K` | ✅ (default) | ✅ (default) | ✅ (default) | ❌ |
| `4K` | ✅ | ✅ | ❌ | ❌ |
| `adaptive` | ❌ | ❌ | ❌ | ✅ (only option) |

**Method 2: Exact Dimensions (`WIDTHxHEIGHT`)**

| Model | Total Pixels Range | Aspect Ratio |
|-------|-------------------|--------------|
| Seedream 4.5 | [3,686,400 - 16,777,216] (min ~1920×1920) | [1/16, 16] |
| Seedream 4.0 | [921,600 - 16,777,216] (min ~960×960) | [1/16, 16] |
| Seedream 3.0 T2I | [262,144 - 4,194,304] (~512×512 to 2048×2048) | [1/3, 3] |
| SeedEdit 3.0 I2I | `adaptive` only | N/A |

**Recommended Dimensions:**
| Aspect Ratio | Dimensions |
|--------------|------------|
| 1:1 | 2048×2048 |
| 4:3 | 2304×1728 |
| 3:4 | 1728×2304 |
| 16:9 | 2560×1440 |
| 9:16 | 1440×2560 |
| 21:9 | 3024×1296 |

### Image Input Limitations

| Constraint | Value |
|------------|-------|
| Formats | JPEG, PNG, WEBP, BMP, TIFF, GIF |
| Aspect ratio | [1/16, 16] |
| Min dimensions | 14px width/height |
| Max file size | 10 MB |
| Max total pixels | 36,000,000 (6000×6000) |
| Max reference images | 14 |

### Image URL Formats

The `image` parameter supports two formats:

1. **Base64 Data URL (Recommended for local files)**: `"data:image/png;base64,iVBORw0KGgo..."`
2. **HTTP/HTTPS URL**: `"https://cdn.example.com/image.png"`

```python
import base64
from pathlib import Path


def image_to_base64_url(image_path: str | Path) -> str:
    """Convert local image to Base64 data URL for Seedream API."""
    path = Path(image_path)
    ext = path.suffix.lower().lstrip(".")
    mime_map = {"jpg": "jpeg", "jpeg": "jpeg", "png": "png", "webp": "webp", "gif": "gif"}
    mime_type = mime_map.get(ext, "png")
    
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    return f"data:image/{mime_type};base64,{b64}"


# Single image from local file
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Transform this scene to winter",
    image=image_to_base64_url("/data/images/summer.png"),
    size="2K",
)

# Multiple local images
response = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Put the person from image 1 in the background from image 2",
    image=[
        image_to_base64_url("/data/images/person.png"),
        image_to_base64_url("/data/images/background.png"),
    ],
    sequential_image_generation="disabled",
    size="2K",
)
```

---

## 17. Streaming Output

Enable real-time image delivery for batch generation:

```python
stream = client.images.generate(
    model="seedream-4-5-251128",
    prompt="Generate four images with characters wearing sunglasses, riding motorcycles, wearing hats, and holding lollipops",
    image="https://example.com/character.png",
    size="2K",
    sequential_image_generation="auto",
    sequential_image_generation_options=SequentialImageGenerationOptions(max_images=4),
    response_format="url",
    stream=True,
    watermark=False
)

for event in stream:
    if event is None:
        continue
    if event.type == "image_generation.partial_failed":
        print(f"Error: {event.error}")
    elif event.type == "image_generation.partial_succeeded":
        if event.url:
            print(f"Image ready: {event.url}")
    elif event.type == "image_generation.completed":
        print(f"Completed. Usage: {event.usage}")
```

---

## 18. Seedream cURL Examples

### Text-to-Image

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/images/generations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedream-4-5-251128",
    "prompt": "A stunning mountain landscape at golden hour",
    "size": "2K",
    "watermark": false
  }'
```

### Image-to-Image

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/images/generations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedream-4-5-251128",
    "prompt": "Transform the scene to winter with snow covering everything",
    "image": "https://example.com/summer-scene.png",
    "size": "2K",
    "watermark": false
  }'
```

### Multi-Image Blending

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/images/generations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedream-4-5-251128",
    "prompt": "Combine the person from image 1 with the background from image 2",
    "image": ["https://example.com/person.png", "https://example.com/background.png"],
    "sequential_image_generation": "disabled",
    "size": "2K",
    "watermark": false
  }'
```

### Batch Generation

```bash
curl https://ark.ap-southeast.bytepluses.com/api/v3/images/generations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY" \
  -d '{
    "model": "seedream-4-5-251128",
    "prompt": "Generate 4 seasonal variations of a cozy cabin",
    "size": "2K",
    "sequential_image_generation": "auto",
    "sequential_image_generation_options": {"max_images": 4},
    "watermark": false
  }'
```

---

## 19. Seedream Prompt Best Practices

**Structure:** `Subject + Action/State + Environment + Style + Details`

**Tips:**
1. Use coherent natural language to describe subject + action + environment
2. Include style descriptors: color, lighting, composition when aesthetics matter
3. Keep prompts under **600 English words** (long prompts may cause detail loss)
4. Reference images by number in multi-image prompts: "the person from image 1"
5. Specify output format in prompt for batch: "Generate 4 illustrations..."

**Examples:**
- Basic: `"A serene lake surrounded by autumn trees at sunset"`
- Detailed: `"Vibrant close-up editorial portrait, model with piercing gaze, wearing a sculptural hat, rich color blocking, sharp focus on eyes, shallow depth of field, Vogue magazine cover aesthetic"`
- Multi-image: `"Replace the clothing in image 1 with the outfit from image 2, keeping the pose and background unchanged"`
- Batch: `"Generate a series of 4 coherent illustrations showing morning, noon, evening, and night versions of the same street scene"`

---

## 20. Complete Seedream Example

```python
"""
Seedream Image Generation - Complete Example
"""

import os
from byteplussdkarkruntime import Ark
from byteplussdkarkruntime.types.images.images import SequentialImageGenerationOptions
import requests


# Initialize client
client = Ark(
    base_url="https://ark.ap-southeast.bytepluses.com/api/v3",
    api_key=os.environ.get("ARK_API_KEY"),
)


def generate_image(
    prompt: str,
    model: str = "seedream-4-5-251128",
    image: str | list[str] | None = None,
    size: str = "2K",
    output_path: str | None = None,
) -> dict:
    """
    Generate a single image.
    
    Args:
        prompt: Text description
        model: Model ID
        image: Optional input image URL(s)
        size: Output size
        output_path: Optional local path to save image
    
    Returns:
        dict with image_url and metadata
    """
    kwargs = {
        "model": model,
        "prompt": prompt,
        "size": size,
        "response_format": "url",
        "watermark": False,
    }
    
    if image:
        kwargs["image"] = image
        if isinstance(image, list):
            kwargs["sequential_image_generation"] = "disabled"
    
    response = client.images.generate(**kwargs)
    image_url = response.data[0].url
    
    if output_path:
        img_response = requests.get(image_url, timeout=60)
        with open(output_path, "wb") as f:
            f.write(img_response.content)
        print(f"Saved to: {output_path}")
    
    return {
        "status": "success",
        "image_url": image_url,
        "size": response.data[0].size,
    }


def generate_batch_images(
    prompt: str,
    max_images: int = 4,
    model: str = "seedream-4-5-251128",
    image: str | list[str] | None = None,
    size: str = "2K",
) -> list[dict]:
    """
    Generate multiple related images.
    
    Args:
        prompt: Text description
        max_images: Number of images to generate
        model: Model ID
        image: Optional input image URL(s)
        size: Output size
    
    Returns:
        List of dicts with image_url and metadata
    """
    kwargs = {
        "model": model,
        "prompt": prompt,
        "size": size,
        "sequential_image_generation": "auto",
        "sequential_image_generation_options": SequentialImageGenerationOptions(max_images=max_images),
        "response_format": "url",
        "watermark": False,
    }
    
    if image:
        kwargs["image"] = image
    
    response = client.images.generate(**kwargs)
    
    results = []
    for img in response.data:
        results.append({
            "image_url": img.url,
            "size": img.size,
        })
    
    return results


# Example usage
if __name__ == "__main__":
    # Text-to-Image
    result = generate_image(
        prompt="A majestic lion in the African savannah at sunset, photorealistic",
        output_path="output_t2i.jpg",
    )
    print(f"T2I Result: {result}")
    
    # Image-to-Image
    result = generate_image(
        prompt="Transform to a winter scene with snow",
        image="https://example.com/summer.jpg",
        output_path="output_i2i.jpg",
    )
    print(f"I2I Result: {result}")
    
    # Multi-image blending
    result = generate_image(
        prompt="Put the person from image 1 in the setting from image 2",
        image=[
            "https://example.com/person.jpg",
            "https://example.com/background.jpg"
        ],
        output_path="output_blend.jpg",
    )
    print(f"Blend Result: {result}")
    
    # Batch generation
    results = generate_batch_images(
        prompt="Generate 4 seasonal variations of a Japanese garden",
        max_images=4,
    )
    for i, result in enumerate(results):
        print(f"Batch Image {i+1}: {result['image_url']}")
```

---

## 21. Seedream Usage Limitations

### SDK Version
Upgrade to the latest SDK version for full functionality:
```bash
pip install --upgrade byteplus-python-sdk-v2
```

### Retention Period
- Generated image URLs are retained for **24 hours**
- Download images promptly after generation

### Content Restrictions
- No real people/celebrities
- No copyrighted content
- No explicit/violent content
- Failed generations due to moderation are not charged

---

## 22. Pricing Summary

### Video Generation (Seedance)

| Model | Online (USD/M Tokens) | Offline (USD/M Tokens) |
|-------|----------------------|------------------------|
| Seedance 1.5 Pro (with audio) | 2.4 | 1.2 |
| Seedance 1.5 Pro (no audio) | 1.2 | 0.6 |
| Seedance 1.0 Pro | 2.5 | 1.25 |
| Seedance 1.0 Pro Fast | 1.0 | 0.5 |
| Seedance 1.0 Lite | 1.8 | 0.9 |

### Image Generation (Seedream)

| Model | Price (USD/image) |
|-------|-------------------|
| Seedream 4.5 | $0.04 |
| Seedream 4.0 | $0.03 |
| Seedream 3.0 T2I | $0.03 |
| SeedEdit 3.0 I2I | $0.03 |

> **Note:** Charges apply only to successfully generated content. Failed generations due to moderation are not charged.

---

## 23. Cost Calculation Guide

### Seedance Video Cost

**Formula:**
```
Cost = tokens × price_per_M_tokens / 1,000,000
```

**Get tokens from API response:**
```python
status_result = client.content_generation.tasks.get(task_id=task_id)
tokens = status_result.usage.total_tokens  # e.g., 244800
```

**Estimate tokens (before generation):**
```
Tokens ≈ (Width × Height × FPS × Duration) / 1024
```

Example: 1080p 16:9 5s → `(1920 × 1088 × 24 × 5) / 1024 ≈ 244,800 tokens`

**Pricing (USD per M tokens):**

| Model | Online | Offline (flex) |
|-------|--------|----------------|
| seedance-1-5-pro (audio) | 2.4 | 1.2 |
| seedance-1-5-pro (no audio) | 1.2 | 0.6 |
| seedance-1-0-pro | 2.5 | 1.25 |
| seedance-1-0-pro-fast | 1.0 | 0.5 |
| seedance-1-0-lite | 1.8 | 0.9 |

**Example calculation:**
```python
# 1080p 16:9, 5s video with seedance-1-0-pro
tokens = 244800
cost = tokens * 2.5 / 1_000_000  # = $0.612
```

### Seedream Image Cost

**Simple per-image pricing:**

| Model | Price/image |
|-------|-------------|
| seedream-4-5 | $0.04 |
| seedream-4-0 | $0.03 |
| seedream-3-0 / seededit-3-0 | $0.03 |

**Token calculation (for API response):**
```python
# output_tokens = sum(width × height) / 256, rounded to integer
# Example: 2048×2048 image → (2048 × 2048) / 256 = 16,384 tokens
```

**Example:**
```python
num_images = len(response.data)
cost = num_images * 0.04  # for seedream-4-5
```

### Quick Reference

| Scenario | Tokens | Cost |
|----------|--------|------|
| 1080p 16:9 5s (Pro) | ~245K | $0.61 |
| 1080p 16:9 10s (Pro) | ~490K | $1.22 |
| 720p 16:9 5s (Lite) | ~108K | $0.19 |
| 4 images (4.5) | - | $0.16 |
