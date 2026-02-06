# Kling AI API Integration Guide

This document provides comprehensive guidance for using the Kling AI API for video and image generation.

---

## 1. Overview & Protocol

Kling AI provides an asynchronous API for high-quality Image and Video generation.

- **Base URL:** `https://api-singapore.klingai.com` (Singapore region)
- **Protocol:** HTTPS / JSON
- **Authentication:** Custom **JWT (JSON Web Token)** signed with Access Key (AK) and Secret Key (SK)
- **Workflow:** Asynchronous - Submit `POST` request → Get `task_id` → Poll with `GET` until completion

---

## 2. Authentication (CRITICAL)

**Do not use standard API Key headers.** You must generate a dynamic JWT Token for every request.

### 2.1 Credentials

- **Access Key (AK):** Your public identifier
- **Secret Key (SK):** Your private signing key (never send over the network)

### 2.2 JWT Generation

The API requires a JWT token signed using **HS256** algorithm.

- **Header:** `{"alg": "HS256", "typ": "JWT"}`
- **Payload:**
  - `iss`: Your Access Key (AK)
  - `exp`: Expiration time (Current Unix Timestamp + 1800 seconds)
  - `nbf`: Not Before time (Current Unix Timestamp - 5 seconds)

### 2.3 Python Implementation

```python
import time
import jwt  # pip install pyjwt

def generate_kling_token(access_key: str, secret_key: str) -> str:
    headers = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "iss": access_key,
        "exp": int(time.time()) + 1800,  # Valid for 30 minutes
        "nbf": int(time.time()) - 5       # Valid from 5 seconds ago
    }
    return jwt.encode(payload, secret_key, algorithm="HS256", headers=headers)

# Usage
# token = generate_kling_token(AK, SK)
# headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
```

---

## 3. Endpoint Selection Guide 

**Different models require different API endpoints.** Using the wrong endpoint will result in `{"code":1201,"message":"model is not supported"}` error.

| Model | Text-to-Video Endpoint | Image-to-Video Endpoint | Notes |
|-------|------------------------|-------------------------|-------|
| `kling-video-o1` | `/v1/videos/omni-video` | `/v1/videos/omni-video` | Uses `image_list` for i2v |
| `kling-v1` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v1-5` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v1-6` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v2-master` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v2-1` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v2-1-master` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v2-5-turbo` | `/v1/videos/text2video` | `/v1/videos/image2video` | Uses `image` for i2v |
| `kling-v2-6` | `/v1/videos/text2video` | `/v1/videos/image2video` | **PRO mode only**, uses `image` for i2v |

> **Key Differences:**
> - `omni-video` (kling-video-o1): Uses `image_list: [{"image_url": "...", "type": "first_frame"}]`
> - `image2video` (all other models): Uses `image: "base64_string"` directly

---

## 4. Model Capability Map

### 4.1 kling-video-o1 (Unified Omni-Video Endpoint)

| Feature | std | pro |
|---------|-----|-----|
| Video Generation | ✅ | ✅ |

> **Note:** kling-video-o1 uses `/v1/videos/omni-video` endpoint and supports multiple input types (text, image, video reference).

### 4.2 kling-v1

| Feature | std 5s | std 10s | pro 5s | pro 10s |
|---------|--------|---------|--------|---------|
| **Text to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| camera control | ✅ | - | - | - |
| **Image to Video** | | | | |
| video generation | ✅ | - | ✅ | - |
| start/end frame | ✅ | - | ✅ | - |
| motion brush | ✅ | - | ✅ | - |
| **Others** | | | | |
| video extension | ✅ | ✅ | ✅ | ✅ |
| video effects (Hug/Kiss/Heart) | ✅ | ✅ | ✅ | ✅ |

### 4.3 kling-v1-5

| Feature | std 5s | std 10s | pro 5s | pro 10s |
|---------|--------|---------|--------|---------|
| **Text to Video** | | | | |
| video generation | - | - | - | - |
| **Image to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| start/end frame | ✅ | - | ✅ | - |
| end frame | ✅ | - | ✅ | - |
| **Others** | | | | |
| video extension | ✅ | ✅ | ✅ | ✅ |
| video effects | ✅ | ✅ | ✅ | ✅ |

### 4.4 kling-v1-6

| Feature | std 5s | std 10s | pro 5s | pro 10s |
|---------|--------|---------|--------|---------|
| **Text to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| **Image to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| start/end frame | ✅ | - | ✅ | - |
| **Others** | | | | |
| multi-image/element | ✅ | ✅ | ✅ | ✅ |
| multi-elements | ✅ | ✅ | ✅ | ✅ |
| video extension | ✅ | ✅ | ✅ | ✅ |
| video effects | ✅ | ✅ | ✅ | ✅ |

### 4.5 kling-v2-master

| Feature | 5s | 10s |
|---------|-----|-----|
| **Text to Video** | | |
| video generation | ✅ | ✅ |
| **Image to Video** | | |
| video generation | ✅ | - |

### 4.6 kling-v2-1

| Feature | std 5s | std 10s | pro 5s | pro 10s |
|---------|--------|---------|--------|---------|
| **Text to Video** | | | | |
| gif | - | - | - | - |
| **Image to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| static/tail frame | - | - | - | - |

### 4.7 kling-v2-1-master

| Feature | 5s | 10s |
|---------|-----|-----|
| **Text to Video** | | |
| video generation | ✅ | ✅ |
| **Image to Video** | | |
| video generation | ✅ | - |

### 4.8 kling-v2-5-turbo

| Feature | std 5s | std 10s | pro 5s | pro 10s |
|---------|--------|---------|--------|---------|
| **Text to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| **Image to Video** | | | | |
| video generation | ✅ | ✅ | ✅ | ✅ |
| start/end frame | ✅ | ✅ | ✅ | ✅ |

### 4.9 kling-v2-6 (⚠️ PRO MODE ONLY)

| Feature | std 5s | std 10s | std other | pro 5s | pro 10s | pro other |
|---------|--------|---------|-----------|--------|---------|-----------|
| **Text to Video** | | | | | | |
| video generation | - | - | - | ✅ | ✅ | - |
| **Image to Video** | | | | | | |
| video generation | - | - | - | ✅ | ✅ | - |
| start/end frame | - | - | - | ✅ (no audio) | ✅ (no audio) | - |
| voice control | - | - | - | ✅ | ✅ | - |
| motion control | - | - | ✅ | - | - | ✅ |

> **⚠️ Important:** 
> - kling-v2-6 does NOT support std mode. You must use `mode: "pro"` for text-to-video and image-to-video.
> - kling-v2-6 does NOT support the `/v1/videos/omni-video` endpoint. Use `/v1/videos/text2video` for t2v and `/v1/videos/image2video` for i2v.

### 4.10 Resolution & Frame Rate

| Model | Mode | Resolution | Frame Rate |
|-------|------|------------|------------|
| kling-v1 | std | 720p | 30fps |
| kling-v1 | pro | 720p | 30fps |
| kling-v1-5 | std | 720p | 30fps |
| kling-v1-5 | pro | 1080p | 30fps |
| kling-v1-6 (i2v) | std | 720p | 30fps |
| kling-v1-6 (i2v) | pro | 1080p | 30fps |
| kling-v1-6 (t2v) | std | 720p | 24fps |
| kling-v1-6 (t2v) | pro | 1080p | 24fps |
| kling-v2-master | - | 720p | 24fps |
| kling-v2-1 (i2v) | std | 720p | 24fps |
| kling-v2-1 (i2v) | pro | 1080p | 24fps |
| kling-v2-1-master | - | 1080p | 24fps |
| kling-v2-5 (i2v) | pro | 1080p | 24fps |
| kling-v2-6 (t2v) | pro | 1080p | 24fps |

### 4.11 Additional Features

| Feature | Support | Description |
|---------|---------|-------------|
| lip sync | ✅ | Combine with text or audio to drive mouth shape of characters |
| video to audio | ✅ | Add audio to all Kling-generated videos and user uploads |
| text to audio | ✅ | Generate audio from text prompts |

---

## 5. Omni-Video API (kling-video-o1 ONLY)

The `/v1/videos/omni-video` endpoint is a unified interface supporting multiple video generation scenarios.

> **⚠️ CRITICAL:** This endpoint **ONLY** supports `kling-video-o1`. All other models (v1.x, v2.x series) must use the legacy endpoints (`/v1/videos/text2video` and `/v1/videos/image2video`).

### 5.1 Create Task

- **Endpoint:** `POST /v1/videos/omni-video`
- **Request Format:** `application/json`

#### Request Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `model_name` | string | **Yes** | - | `kling-video-o1` **ONLY** |
| `prompt` | string | **Yes** | - | Text description (max 2500 chars) |
| `negative_prompt` | string | No | - | Elements to exclude (max 2500 chars) |
| `image_list` | array | No | - | List of input images (see structure below) |
| `video_list` | array | No | - | List of reference videos (see structure below) |
| `element_list` | array | No | - | List of element references |

#### image_list Object Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `image_url` | string | **Yes** | Image URL or **Base64 string** (without `data:image/...` prefix) |
| `type` | string | No | Frame type: `"first_frame"` or `"end_frame"` |

#### video_list Object Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `video_url` | string | **Yes** | Video URL |
| `refer_type` | string | No | `"base"` (for editing) or `"feature"` (for reference) |
| `keep_original_sound` | string | No | `"yes"` or `"no"` |
| `mode` | string | No | `std` | `std` (Standard) or `pro` (Professional) |
| `aspect_ratio` | string | No | `16:9` | `16:9`, `9:16`, `1:1` |
| `duration` | string | No | `5` | Video duration in seconds |
| `cfg_scale` | float | No | 0.5 | Creativity (0.0-1.0). Higher = closer to prompt |
| `camera_control` | object | No | - | Camera movement settings |
| `callback_url` | string | No | - | Webhook URL for status updates |
| `external_task_id` | string | No | - | Custom task ID for tracking |

### 5.2 Query Task

- **Endpoint:** `GET /v1/videos/omni-video/{task_id}`

---

## 6. Video Generation Scenarios

### 6.1 Text to Video (Basic)

```json
{
    "model_name": "kling-video-o1",
    "prompt": "The person in the video is dancing.",
    "mode": "pro",
    "aspect_ratio": "1:1",
    "duration": "7"
}
```

### 6.2 Image to Video (Start & End Frames)

Use `image_list` with `type` field to specify frame positions.

```json
{
    "model_name": "kling-video-o1",
    "prompt": "The person in the video is dancing.",
    "image_list": [
        {"image_url": "https://...", "type": "first_frame"},
        {"image_url": "https://...", "type": "end_frame"}
    ],
    "mode": "pro"
}
```

### 6.3 Video Reference (Generate Next/Previous Shot)

Use `video_list` with `refer_type` to reference existing videos.

```json
{
    "model_name": "kling-video-o1",
    "prompt": "Based on <<<video_1>>>, generate the next shot.",
    "video_list": [
        {
            "video_url": "https://...",
            "refer_type": "feature",
            "keep_original_sound": "yes"
        }
    ],
    "mode": "pro"
}
```

**`refer_type` values:**
- `base`: Use video as base for editing/transformation
- `feature`: Extract features for generation reference

### 6.4 Transformation (Video Editing)

Supports inpainting, outpainting, style changes, subject swapping.

```json
{
    "model_name": "kling-video-o1",
    "prompt": "Put the crown from <<<image_1>>> on the girl in blue from <<<video_1>>>.",
    "image_list": [{"image_url": "xxx"}],
    "video_list": [
        {
            "video_url": "xxxxxxxx",
            "refer_type": "base",
            "keep_original_sound": "yes"
        }
    ],
    "mode": "pro"
}
```

### 6.5 Video with Element References

Reference specific elements from images/videos using `element_list`.

```json
{
    "model_name": "kling-video-o1",
    "prompt": "Referring to the camera movement style in <<<video_1>>>, generate a video: <<<element_1>>> and <<<element_2>>> strolling through the streets of Tokyo, encountering <<<image_1>>> by chance.",
    "image_list": [{"image_url": "xxx"}],
    "element_list": [
        {"element_id": "xxx"},
        {"element_id": "xxx"}
    ],
    "video_list": [
        {
            "video_url": "xxxxxxxx",
            "refer_type": "feature",
            "keep_original_sound": "yes"
        }
    ],
    "mode": "pro",
    "aspect_ratio": "1:1",
    "duration": "7"
}
```

---

## 7. Text to Video API (Legacy)

> **Note:** Use this endpoint for all models EXCEPT `kling-video-o1`. This includes all v1.x and v2.x series models.

### 7.1 Create Task

- **Endpoint:** `POST /v1/videos/text2video`

#### Request Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `model_name` | string | **Yes** | - | `kling-v1`, `kling-v1-5`, `kling-v1-6`, `kling-v2-master`, `kling-v2-1`, `kling-v2-1-master`, `kling-v2-5-turbo`, `kling-v2-6` |
| `prompt` | string | **Yes** | - | Video description |
| `negative_prompt` | string | No | - | Elements to exclude |
| `mode` | string | No | `std` | `std` or `pro` |
| `duration` | string | No | `5` | `"5"` or `"10"` |
| `aspect_ratio` | string | No | `16:9` | `16:9`, `9:16`, `1:1` |
| `camera_control` | object | No | - | Camera settings |
| `cfg_scale` | float | No | 0.5 | Creativity scale |
| `callback_url` | string | No | - | Webhook URL |

### 7.2 Query Task

- **Endpoint:** `GET /v1/videos/text2video/{task_id}`
- **Query Parameters:** `pageNum` (default: 1), `pageSize` (default: 30)

---

## 8. Image to Video API

> **Note:** Use this endpoint for all models EXCEPT `kling-video-o1`. This includes all v1.x and v2.x series models.

### 8.1 Create Task

- **Endpoint:** `POST /v1/videos/image2video`

#### Request Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `model_name` | string | **Yes** | - | `kling-v1`, `kling-v1-5`, `kling-v1-6`, `kling-v2-master`, `kling-v2-1`, `kling-v2-1-master`, `kling-v2-5-turbo`, `kling-v2-6` |
| `image` | string | **Yes** | - | Start frame (URL or Base64) |
| `image_tail` | string | No | - | End frame |
| `prompt` | string | No | - | Motion description |
| `negative_prompt` | string | No | - | Elements to exclude |
| `mode` | string | No | `std` | Quality mode |
| `duration` | string | No | `5` | Duration |
| `cfg_scale` | float | No | 0.5 | Creativity |
| `static_mask` | string | No | - | Areas to keep static (Base64) |
| `dynamic_masks` | array | No | - | Motion brush masks |

#### Dynamic Mask Object

```json
{
    "mask": "base64_string",
    "trajectories": [
        {"x": 123, "y": 456},
        {"x": 234, "y": 567}
    ]
}
```

### 8.2 Query Task

- **Endpoint:** `GET /v1/videos/image2video/{task_id}`

---

## 9. Motion Control API (Dance/Motion Transfer)

### 9.1 Create Task

- **Endpoint:** `POST /v1/videos/motion-control`

#### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `model_name` | string | **Yes** | `kling-v2-6` |
| `image_url` | string | **Yes** | Subject image URL |
| `video_url` | string | **Yes** | Motion reference video URL |
| `prompt` | string | No | Description |
| `keep_original_sound` | string | No | `"yes"` or `"no"` |
| `character_orientation` | string | No | `"image"` or `"video"` |
| `mode` | string | No | `std` or `pro` |
| `callback_url` | string | No | Webhook URL |
| `external_task_id` | string | No | Custom task ID |

#### Example

```json
{
    "model_name": "kling-v2-6",
    "image_url": "https://example.com/person.png",
    "video_url": "https://example.com/dance.mp4",
    "prompt": "The girl is wearing a loose gray T-shirt and denim shorts",
    "keep_original_sound": "yes",
    "character_orientation": "image",
    "mode": "pro"
}
```

### 9.2 Query Task (Single)

- **Endpoint:** `GET /v1/videos/motion-control/{task_id}`

### 9.3 Query Task (List)

- **Endpoint:** `GET /v1/videos/motion-control`
- **Query Parameters:**
  - `pageNum`: Page number (default: 1, range: 1-1000)
  - `pageSize`: Items per page (default: 30, range: 1-500)

---

## 10. Multi-Elements API (Video Editing with Selections)

> **Operation Guide:** When using Multi-Elements, the video must first be initialized. When replacing or removing elements within existing video, relevant elements need to be marked beforehand.

### 10.1 Initialize Video for Editing

- **Endpoint:** `POST /v1/videos/multi-elements/init-selection`

#### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `video_id` | string | Optional | ID of video generated by Kling AI (within 30 days, duration 2-5s or 7-10s) |
| `video_url` | string | Optional | URL of uploaded video (mp4/mov, 2-5s or 7-10s, 720-2160px, 24/30/60 fps) |

> **Note:** Either `video_id` or `video_url` must be provided, but not both.

#### Response

```json
{
    "code": 0,
    "message": "string",
    "request_id": "string",
    "data": {
        "status": 0,
        "session_id": "id",
        "fps": 30.0,
        "original_duration": 1000,
        "width": 720,
        "height": 1280,
        "total_frame": 300,
        "normalized_video": "url"
    }
}
```

| Field | Description |
|-------|-------------|
| `session_id` | Session ID for editing operations (valid for 24 hours) |
| `fps` | Frames per second (include when requesting preview) |
| `original_duration` | Video duration in milliseconds (include when creating tasks) |
| `width` / `height` | Video dimensions |
| `total_frame` | Total frames (include when creating tasks) |
| `normalized_video` | URL of the initialized video |

### 10.2 Add Video Selection Area

- **Endpoint:** `POST /v1/videos/multi-elements/add-selection`
- **Description:** Add selection points to mark elements in the video

### 10.3 Delete Video Selection Area

- **Endpoint:** `POST /v1/videos/multi-elements/delete-selection`
- **Description:** Remove selection points from marked elements

### 10.4 Clear Video Selection

- **Endpoint:** `POST /v1/videos/multi-elements/clear-selection`
- **Description:** Clear all selections from the video

### 10.5 Preview Video with Selected Areas

- **Endpoint:** `POST /v1/videos/multi-elements/preview`
- **Description:** Generate preview with marked selections highlighted

---

## 11. Camera Control

The `camera_control` object controls camera movement in videos.

### 11.1 Preset Types

| Type | Description |
|------|-------------|
| `simple` | Basic camera with manual config |
| `down_back` | Camera moves down and back |
| `forward_up` | Camera moves forward and up |
| `right_turn_forward` | Camera turns right while moving forward |
| `left_turn_forward` | Camera turns left while moving forward |

### 11.2 Config Parameters

All values range from **-10 to 10**:

| Parameter | Description |
|-----------|-------------|
| `horizontal` | Horizontal movement (negative = left, positive = right) |
| `vertical` | Vertical movement (negative = down, positive = up) |
| `pan` | Horizontal rotation |
| `tilt` | Vertical rotation |
| `roll` | Roll rotation |
| `zoom` | Zoom (negative = zoom out, positive = zoom in) |

### Example

```json
{
    "camera_control": {
    "type": "simple", 
    "config": {
        "pan": 2.5,
        "zoom": -1.0
        }
    }
}
```

---

## 12. Task Response Structure

### Common Response

```json
{
  "code": 0,
  "message": "string",
    "request_id": "string",
  "data": {
    "task_id": "string",
    "task_status": "string", 
        "task_status_msg": "string",
        "task_info": {
            "external_task_id": "string"
        },
        "created_at": 1722769557708,
        "updated_at": 1722769557708,
    "task_result": {
      "videos": [
        {
          "id": "string",
                    "url": "https://...",
                    "duration": "string"
        }
      ]
    }
  }
}
```

### Task Status Values

| Status | Description |
|--------|-------------|
| `submitted` | Task received |
| `processing` | Currently generating |
| `succeed` | Completed successfully |
| `failed` | Generation failed (check `task_status_msg`) |

---

## 13. Duration Support FAQ

| Scenario | Duration Options |
|----------|------------------|
| Text-to-video, Image-to-video (no first/last frame) | 5s or 10s |
| Video editing (`video_list` with `refer_type: base`) | Matches input video duration |
| Image + subject, or video with `refer_type: feature` | 3-10s |

### How to Extend a Video?

Use "video reference" with prompt like:
- `"Based on <<<video_1>>>, generate the next shot."`
- `"Generate the previous shot based on [@video]."`

### Aspect Ratio Support

- **Not Supported:** Video editing (transformation), image-to-video with first/last frame
- **Supported:** Text-to-video, image/subject reference, video reference (next/previous shot)

---

## 14. Important Constraints

1. **Base64 Images:** Do NOT include `data:image/png;base64,` prefix. Send raw base64 string only.

2. **Token Expiration:** JWT is valid for 30 minutes. Regenerate token for long-running polls.

3. **Video URL Expiration:** Generated video URLs expire after **30 days**. Download promptly.

4. **Model Compatibility:** Always verify model supports your desired feature using Capability Map.

5. **Security:** Never expose Secret Key (SK) in client-side code.

---

## 15. Complete Python Example (Sandbox-Ready)

This example includes all utilities needed for sandbox environments: loading images from files, saving videos locally, and both text-to-video and image-to-video generation.

```python
"""
Kling AI Video Generation - Sandbox-Ready Implementation

Features:
- Load images from local files (base64 encoding)
- Save generated videos locally
- Text-to-Video and Image-to-Video support
- Cost calculation
- Environment variable configuration
"""

import base64
import math
import os
import time
from dataclasses import dataclass
from pathlib import Path

import jwt
import requests
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

KLING_API_BASE = "https://api-singapore.klingai.com"
KLING_ACCESS_KEY = os.getenv("KLING_ACCESS_KEY", "")
KLING_SECRET_KEY = os.getenv("KLING_SECRET_KEY", "")


# ============================================================================
# Authentication
# ============================================================================

def encode_jwt_token() -> str:
    """Generate JWT token for Kling API authentication."""
    headers = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "iss": KLING_ACCESS_KEY,
        "exp": int(time.time()) + 1800,
        "nbf": int(time.time()) - 5,
    }
    return jwt.encode(payload, KLING_SECRET_KEY, headers=headers)


def get_headers() -> dict:
    """Get request headers with fresh JWT token."""
    return {
        "Authorization": f"Bearer {encode_jwt_token()}",
        "Content-Type": "application/json",
    }


# ============================================================================
# Image Utilities (for Sandbox)
# ============================================================================

def image_to_base64(image_path: str | Path) -> str:
    """
    Convert local image file to base64 string.
    
    Args:
        image_path: Path to the image file (png, jpg, webp supported)
    
    Returns:
        Base64 encoded string (without data:image prefix)
    """
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def get_images_from_folder(folder_path: str | Path, limit: int = 10) -> list[Path]:
    """
    Get image files from a folder.
    
    Args:
        folder_path: Path to folder containing images
        limit: Maximum number of images to return
    
    Returns:
        List of image file paths
    """
    folder = Path(folder_path)
    extensions = ["*.png", "*.jpg", "*.jpeg", "*.webp"]
    images = []
    for ext in extensions:
        images.extend(folder.glob(ext))
    return sorted(images)[:limit]


# ============================================================================
# Video Download (for Sandbox)
# ============================================================================

def download_video(url: str, output_path: str | Path) -> bool:
    """
    Download video from URL and save to local file.
    
    Args:
        url: Video URL (from Kling API response)
        output_path: Local path to save the video
    
    Returns:
        True if successful, False otherwise
    """
    try:
        response = requests.get(url, timeout=300, stream=True)
        response.raise_for_status()
        with open(output_path, "wb") as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        return True
    except Exception as e:
        print(f"Download error: {e}")
        return False


# ============================================================================
# Endpoint Selection Helper
# ============================================================================

def get_endpoint_for_model(model: str, task_type: str) -> str:
    """
    Get the correct API endpoint for a given model.
    
    CRITICAL: kling-video-o1 uses /v1/videos/omni-video
              All other models use /v1/videos/text2video or /v1/videos/image2video
    
    Args:
        model: Model name (e.g., "kling-video-o1", "kling-v2-6")
        task_type: "t2v" for text-to-video, "i2v" for image-to-video
    
    Returns:
        The correct API endpoint URL
    """
    if model == "kling-video-o1":
        return f"{KLING_API_BASE}/v1/videos/omni-video"
    elif task_type == "t2v":
        return f"{KLING_API_BASE}/v1/videos/text2video"
    else:  # i2v
        return f"{KLING_API_BASE}/v1/videos/image2video"


def get_query_endpoint_for_model(model: str, task_type: str, task_id: str) -> str:
    """Get the correct query endpoint for polling task status."""
    if model == "kling-video-o1":
        return f"{KLING_API_BASE}/v1/videos/omni-video/{task_id}"
    elif task_type == "t2v":
        return f"{KLING_API_BASE}/v1/videos/text2video/{task_id}"
    else:  # i2v
        return f"{KLING_API_BASE}/v1/videos/image2video/{task_id}"


# ============================================================================
# Text-to-Video
# ============================================================================

def create_text_to_video(
    prompt: str,
    model: str = "kling-video-o1",
    mode: str = "std",
    duration: str = "5",
    aspect_ratio: str = "16:9",
) -> tuple[str, str]:
    """
    Create a text-to-video task.
    
    Args:
        prompt: Text description of the video
        model: Model name (kling-video-o1, kling-v1-6, kling-v2-6, etc.)
        mode: Quality mode (std or pro). Note: kling-v2-6 only supports pro
        duration: Video duration in seconds ("5" or "10")
        aspect_ratio: Video aspect ratio ("16:9", "9:16", "1:1")
    
    Returns:
        Tuple of (task_id, model) for polling
    """
    url = get_endpoint_for_model(model, "t2v")
    data = {
        "model_name": model,
        "prompt": prompt,
        "mode": mode,
        "duration": duration,
        "aspect_ratio": aspect_ratio,
    }
    
    response = requests.post(url, headers=get_headers(), json=data, timeout=60)
    response.raise_for_status()
    result = response.json()
    
    if result.get("code") != 0:
        raise Exception(f"API Error: {result}")
    
    return result["data"]["task_id"], model


# ============================================================================
# Image-to-Video
# ============================================================================

def create_image_to_video(
    image_path: str | Path,
    prompt: str = "",
    model: str = "kling-video-o1",
    mode: str = "std",
    duration: str = "5",
) -> tuple[str, str]:
    """
    Create an image-to-video task from a local image file.
    
    Args:
        image_path: Path to the input image (first frame)
        prompt: Optional text prompt to guide motion
        model: Model name
        mode: Quality mode (std or pro)
        duration: Video duration
    
    Returns:
        Tuple of (task_id, model) for polling
    """
    url = get_endpoint_for_model(model, "i2v")
    image_base64 = image_to_base64(image_path)
    
    # Different payload structure for different endpoints
    if model == "kling-video-o1":
        # omni-video uses image_list
        data = {
            "model_name": model,
            "prompt": prompt,
            "image_list": [{"image_url": image_base64, "type": "first_frame"}],
            "mode": mode,
            "duration": duration,
        }
    else:
        # Legacy image2video uses "image" field directly
        data = {
            "model_name": model,
            "image": image_base64,
            "prompt": prompt,
            "mode": mode,
            "duration": duration,
        }
    
    response = requests.post(url, headers=get_headers(), json=data, timeout=60)
    response.raise_for_status()
    result = response.json()
    
    if result.get("code") != 0:
        raise Exception(f"API Error: {result}")
    
    return result["data"]["task_id"], model


# ============================================================================
# Task Polling
# ============================================================================

def poll_task(task_id: str, model: str = "kling-video-o1", task_type: str = "t2v", max_wait: int = 600) -> dict:
    """
    Poll task status until completion.
    
    Args:
        task_id: Task ID from create functions
        model: Model name (needed to determine correct query endpoint)
        task_type: "t2v" or "i2v"
        max_wait: Maximum seconds to wait
    
    Returns:
        Dict with video_url and duration
    """
    url = get_query_endpoint_for_model(model, task_type, task_id)
    start_time = time.time()
    
    while time.time() - start_time < max_wait:
        response = requests.get(url, headers=get_headers(), timeout=60)
        result = response.json()
        status = result.get("data", {}).get("task_status", "unknown")
        
        print(f"[{int(time.time() - start_time)}s] Status: {status}")
        
        if status == "succeed":
            videos = result["data"]["task_result"]["videos"]
            if videos:
                return {
                    "video_url": videos[0]["url"],
                    "duration": float(videos[0].get("duration", "5")),
                }
            raise Exception("No videos in response")
        elif status == "failed":
            msg = result["data"].get("task_status_msg", "Unknown")
            raise Exception(f"Task failed: {msg}")
        
        time.sleep(10)
    
    raise TimeoutError(f"Task {task_id} timed out")


# ============================================================================
# Cost Calculation
# ============================================================================

@dataclass
class CostResult:
    units: float
    price_usd: float
    details: str


def calculate_cost(
    model: str,
    mode: str,
    duration: float,
    is_i2v: bool = False,
) -> CostResult:
    """
    Calculate the cost of a video generation task.
    
    Args:
        model: Model name used
        mode: Quality mode (std/pro)
        duration: Actual video duration in seconds
        is_i2v: Whether this was image-to-video
    
    Returns:
        CostResult with units and price
    """
    duration_rounded = math.ceil(duration)
    
    # Per-second pricing (kling-video-o1) - without video input
    if model == "kling-video-o1":
        rates = {"std": (0.6, 0.084), "pro": (0.8, 0.112)}
        units_per_sec, price_per_sec = rates.get(mode, (0.6, 0.084))
        return CostResult(
            units=duration_rounded * units_per_sec,
            price_usd=duration_rounded * price_per_sec,
            details=f"{duration_rounded}s × {units_per_sec} units/s",
        )
    
    # Flat rate pricing
    flat_rates = {
        ("kling-v1-6", "std"): (2, 0.28),
        ("kling-v1-6", "pro"): (5, 0.70),
        ("kling-v2-6", "pro"): (2.5, 0.35),  # 5s without audio
    }
    key = (model, mode)
    if key in flat_rates:
        units, price = flat_rates[key]
        return CostResult(units=units, price_usd=price, details=f"Flat rate")
    
    return CostResult(0, 0, "Unknown model/mode")


# ============================================================================
# Main Example
# ============================================================================

def main():
    """Example usage for sandbox environment."""
    
    # === Text-to-Video with kling-video-o1 (uses omni-video endpoint) ===
    print("=== Text-to-Video (kling-video-o1) ===")
    prompt = "A serene lake at sunset with mountains in the background"
    
    task_id, model = create_text_to_video(prompt, model="kling-video-o1", mode="std")
    print(f"Task ID: {task_id}")
    
    result = poll_task(task_id, model=model, task_type="t2v")
    print(f"Video URL: {result['video_url']}")
    
    # Download video
    output_path = f"output_t2v_{task_id[:8]}.mp4"
    if download_video(result["video_url"], output_path):
        print(f"Saved to: {output_path}")
    
    # Calculate cost
    cost = calculate_cost("kling-video-o1", "std", result["duration"])
    print(f"Cost: ${cost.price_usd:.2f} ({cost.units} units)")
    
    # === Text-to-Video with kling-v2-6 (uses text2video endpoint, pro mode only) ===
    print("\n=== Text-to-Video (kling-v2-6) ===")
    task_id, model = create_text_to_video(prompt, model="kling-v2-6", mode="pro")
    print(f"Task ID: {task_id}")
    
    result = poll_task(task_id, model=model, task_type="t2v")
    output_path = f"output_v26_t2v_{task_id[:8]}.mp4"
    download_video(result["video_url"], output_path)
    print(f"Saved to: {output_path}")
    
    # === Image-to-Video ===
    print("\n=== Image-to-Video ===")
    image_path = "/path/to/your/image.png"  # Replace with actual path
    
    if Path(image_path).exists():
        # Using kling-video-o1 (omni-video endpoint)
        task_id, model = create_image_to_video(
            image_path,
            prompt="The scene comes to life with gentle movement",
            model="kling-video-o1",
            mode="std",
        )
        print(f"Task ID: {task_id}")
        
        result = poll_task(task_id, model=model, task_type="i2v")
        output_path = f"output_i2v_{task_id[:8]}.mp4"
        download_video(result["video_url"], output_path)
        print(f"Saved to: {output_path}")
        
        # Using kling-v2-6 (image2video endpoint, pro mode only)
        task_id, model = create_image_to_video(
            image_path,
            prompt="The scene comes to life with gentle movement",
            model="kling-v2-6",
            mode="pro",
        )
        print(f"Task ID (v2-6): {task_id}")
        
        result = poll_task(task_id, model=model, task_type="i2v")
        output_path = f"output_v26_i2v_{task_id[:8]}.mp4"
        download_video(result["video_url"], output_path)
        print(f"Saved to: {output_path}")


if __name__ == "__main__":
    main()
```

---

## 16. Pricing & Cost Calculation

### 16.1 Billing Model Types

| Type | Description | How to Identify |
|------|-------------|-----------------|
| **Flat Rate** | Fixed cost per video | Spec says "X-second video duration" |
| **Per Second** | Cost × actual duration | Spec says "per second video duration" |

### 16.2 Image Generation Pricing (Kolors)

| Model | Operation | Units | Price ($) |
|-------|-----------|-------|-----------|
| Kolors Image-O1 | text-to-image | 8 | 0.028 |
| Kolors Image-O1 | image-to-image | 8 | 0.028 |
| Kolors Image-O1 | image editing | 8 | 0.028 |
| Kolors V1.0 | text-to-image | 1 | 0.0035 |
| Kolors V1.0 | image-to-image | 1 | 0.0035 |
| Kolors V1.5 | text-to-image | 4 | 0.014 |
| Kolors V1.5 | image-to-image | 8 | 0.028 |
| Kolors V2.0 | text-to-image | 4 | 0.014 |
| Kolors V2.0 | image-to-image | 8 | 0.028 |
| Kolors V2.0-new | image-to-image | 8 | 0.028 |
| Kolors V2.0 | multi-image-to-image | 16 | 0.056 |
| Kolors V2.1 | text-to-image | 4 | 0.014 |
| Kolors V2.1 | multi-image-to-image | 16 | 0.056 |
| - | Image Editing (expansion) | 8 | 0.028 |

### 16.3 Video Generation Pricing

#### kling-video-o1 (Per Second Pricing)

| Mode | Video Input | Units/Second | Price/Second ($) |
|------|-------------|--------------|------------------|
| std | No | 0.6 | 0.084 |
| std | Yes | 0.9 | 0.126 |
| pro | No | 0.8 | 0.112 |
| pro | Yes | 1.2 | 0.168 |

#### kling-v1 Series (Flat Rate)

| Model | Mode | Duration | Units | Price ($) |
|-------|------|----------|-------|-----------|
| kling-v1 | std | 5s | 1 | 0.14 |
| kling-v1 | std | 10s | 2 | 0.28 |
| kling-v1 | pro | 5s | 3.5 | 0.49 |
| kling-v1 | pro | 10s | 7 | 0.98 |
| kling-v1-5 | std | 5s | 2 | 0.28 |
| kling-v1-5 | std | 10s | 4 | 0.56 |
| kling-v1-5 | pro | 5s | 3.5 | 0.49 |
| kling-v1-5 | pro | 10s | 7 | 0.98 |
| kling-v1-6 | std | 5s | 2 | 0.28 |
| kling-v1-6 | std | 10s | 4 | 0.56 |
| kling-v1-6 | pro | 5s | 3.5 | 0.49 |
| kling-v1-6 | pro | 10s | 7 | 0.98 |
| kling-v1-6 (multi-image) | std | 5s | 2 | 0.28 |
| kling-v1-6 (multi-image) | std | 10s | 4 | 0.56 |
| kling-v1-6 (multi-image) | pro | 5s | 3.5 | 0.49 |
| kling-v1-6 (multi-image) | pro | 10s | 7 | 0.98 |

#### kling-v2 Series (Flat Rate)

| Model | Mode | Duration | Units | Price ($) |
|-------|------|----------|-------|-----------|
| kling-v2 (Master) | - | 5s | 10 | 1.40 |
| kling-v2 (Master) | - | 10s | 20 | 2.80 |
| kling-v2-1 | std | 5s | 2 | 0.28 |
| kling-v2-1 | std | 10s | 4 | 0.56 |
| kling-v2-1 | pro | 5s | 3.5 | 0.49 |
| kling-v2-1 | pro | 10s | 7 | 0.98 |
| kling-v2-1 (Master) | - | 5s | 10 | 1.40 |
| kling-v2-1 (Master) | - | 10s | 20 | 2.80 |
| kling-v2-5 (Turbo) | std | 5s | 1.5 | 0.21 |
| kling-v2-5 (Turbo) | std | 10s | 3 | 0.42 |
| kling-v2-5 (Turbo) | pro | 5s | 2.5 | 0.35 |
| kling-v2-5 (Turbo) | pro | 10s | 5 | 0.70 |

#### kling-v2-6 Video Generation (PRO MODE ONLY)

| Feature | Duration | Units | Price ($) |
|---------|----------|-------|-----------|
| **Without native audio** | 5s | 2.5 | 0.35 |
| **Without native audio** | 10s | 5 | 0.70 |
| **With audio, no voice control** | 5s | 5 | 0.70 |
| **With audio, no voice control** | 10s | 10 | 1.40 |
| **With audio + voice control** | 5s | 6 | 0.84 |
| **With audio + voice control** | 10s | 12 | 1.68 |

#### kling-v2-6 Motion Control (Per Second)

| Mode | Units/Second | Price/Second ($) |
|------|--------------|------------------|
| std | 0.5 | 0.07 |
| pro | 0.8 | 0.112 |

#### Multi-Elements (kling-v1-6)

| Mode | Duration | Units | Price ($) |
|------|----------|-------|-----------|
| std | 5s | 3 | 0.42 |
| std | 10s | 6 | 0.84 |
| pro | 5s | 5 | 0.70 |
| pro | 10s | 10 | 1.40 |

#### Video Extension (Flat Rate per Extension)

| Model | Mode | Duration | Units | Price ($) |
|-------|------|----------|-------|-----------|
| kling-v1 | std | 4-5s | 1 | 0.14 |
| kling-v1 | pro | 4-5s | 3.5 | 0.49 |
| kling-v1-5 | std | 4-5s | 2 | 0.28 |
| kling-v1-5 | pro | 4-5s | 3.5 | 0.49 |
| kling-v1-6 | std | 4-5s | 2 | 0.28 |
| kling-v1-6 | pro | 4-5s | 3.5 | 0.49 |

#### Special Effects

| Effect | Units | Price ($) |
|--------|-------|-----------|
| Hug, Kiss, Heart Gesture | 3.5 | 0.28 |
| Single Image Effect (aging, expression, etc.) | 1.5 | 0.49 |

### 16.4 Cost Calculation Function

```python
from typing import Literal
from dataclasses import dataclass


@dataclass
class CostResult:
    """Result of cost calculation."""
    units: float
    price_usd: float
    billing_type: str  # "flat" or "per_second"
    details: str


# Pricing tables
VIDEO_PRICING_PER_SECOND = {
    # (model, mode, has_video_input): (units_per_second, price_per_second)
    ("kling-video-o1", "std", False): (0.6, 0.084),
    ("kling-video-o1", "std", True): (0.9, 0.126),
    ("kling-video-o1", "pro", False): (0.8, 0.112),
    ("kling-video-o1", "pro", True): (1.2, 0.168),
    ("kling-v2-6-motion", "std", True): (0.5, 0.07),
    ("kling-v2-6-motion", "pro", True): (0.8, 0.112),
}

VIDEO_PRICING_FLAT = {
    # (model, mode, duration): (units, price)
    ("kling-v1", "std", 5): (1, 0.14),
    ("kling-v1", "std", 10): (2, 0.28),
    ("kling-v1", "pro", 5): (3.5, 0.49),
    ("kling-v1", "pro", 10): (7, 0.98),
    ("kling-v1-5", "std", 5): (2, 0.28),
    ("kling-v1-5", "std", 10): (4, 0.56),
    ("kling-v1-5", "pro", 5): (3.5, 0.49),
    ("kling-v1-5", "pro", 10): (7, 0.98),
    ("kling-v1-6", "std", 5): (2, 0.28),
    ("kling-v1-6", "std", 10): (4, 0.56),
    ("kling-v1-6", "pro", 5): (3.5, 0.49),
    ("kling-v1-6", "pro", 10): (7, 0.98),
    ("kling-v2-1", "std", 5): (2, 0.28),
    ("kling-v2-1", "std", 10): (4, 0.56),
    ("kling-v2-1", "pro", 5): (3.5, 0.49),
    ("kling-v2-1", "pro", 10): (7, 0.98),
    ("kling-v2-5-turbo", "std", 5): (1.5, 0.21),
    ("kling-v2-5-turbo", "std", 10): (3, 0.42),
    ("kling-v2-5-turbo", "pro", 5): (2.5, 0.35),
    ("kling-v2-5-turbo", "pro", 10): (5, 0.70),
}


def calculate_video_cost(
    model_name: str,
    mode: str = "std",
    duration_seconds: float = 5.0,
    has_video_input: bool = False,
    operation_type: str = "text2video",
) -> CostResult:
    """
    Calculate the cost of a video generation task.
    
    Args:
        model_name: Model used (e.g., "kling-video-o1", "kling-v1-5")
        mode: Quality mode ("std" or "pro")
        duration_seconds: Actual video duration in seconds
        has_video_input: Whether video_list was provided in request
        operation_type: Type of operation ("text2video", "image2video", "motion_control")
    
    Returns:
        CostResult with units, price, and billing details.
    
    Example:
        >>> result = calculate_video_cost("kling-video-o1", "std", 5.0)
        >>> print(f"Cost: ${result.price_usd:.2f} ({result.units} units)")
        Cost: $0.42 (3.0 units)
    """
    # Round duration up to nearest second for billing
    duration_rounded = int(duration_seconds) + (1 if duration_seconds % 1 > 0 else 0)
    
    # Check per-second pricing first (kling-video-o1, motion control)
    if model_name == "kling-video-o1":
        key = (model_name, mode, has_video_input)
        if key in VIDEO_PRICING_PER_SECOND:
            units_per_sec, price_per_sec = VIDEO_PRICING_PER_SECOND[key]
            total_units = duration_rounded * units_per_sec
            total_price = duration_rounded * price_per_sec
            return CostResult(
                units=total_units,
                price_usd=total_price,
                billing_type="per_second",
                details=f"{duration_rounded}s × {units_per_sec} units/s = {total_units} units"
            )
    
    # Check motion control
    if operation_type == "motion_control":
        key = ("kling-v2-6-motion", mode, True)
        if key in VIDEO_PRICING_PER_SECOND:
            units_per_sec, price_per_sec = VIDEO_PRICING_PER_SECOND[key]
            total_units = duration_rounded * units_per_sec
            total_price = duration_rounded * price_per_sec
            return CostResult(
                units=total_units,
                price_usd=total_price,
                billing_type="per_second",
                details=f"Motion Control: {duration_rounded}s × {units_per_sec} units/s"
            )
    
    # Check flat rate pricing
    # Map duration to standard bucket (5 or 10)
    duration_bucket = 5 if duration_rounded <= 5 else 10
    key = (model_name, mode, duration_bucket)
    
    if key in VIDEO_PRICING_FLAT:
        units, price = VIDEO_PRICING_FLAT[key]
        return CostResult(
            units=units,
            price_usd=price,
            billing_type="flat",
            details=f"Flat rate for {duration_bucket}s {mode} video"
        )
    
    # Unknown pricing
    return CostResult(
        units=0,
        price_usd=0,
        billing_type="unknown",
        details=f"Pricing not found for {model_name}/{mode}/{duration_rounded}s"
    )


# Convenience function for quick estimation
def estimate_cost(
    model: str = "kling-video-o1",
    mode: str = "std", 
    duration: float = 5.0
) -> str:
    """Quick cost estimation with formatted output."""
    result = calculate_video_cost(model, mode, duration)
    return f"${result.price_usd:.2f} ({result.units} units) - {result.details}"


# Example usage
if __name__ == "__main__":
    # Our test case
    print("Test case (kling-video-o1, std, 5s):")
    print(estimate_cost("kling-video-o1", "std", 5.0))
    
    # Pro mode comparison
    print("\nPro mode (kling-video-o1, pro, 5s):")
    print(estimate_cost("kling-video-o1", "pro", 5.0))
    
    # Legacy model
    print("\nLegacy model (kling-v1-5, std, 5s):")
    print(estimate_cost("kling-v1-5", "std", 5.0))
```

### 16.5 Cost Calculation Examples

| Scenario | Model | Mode | Duration | Units | Cost ($) |
|----------|-------|------|----------|-------|----------|
| Our test | kling-video-o1 | std | 5s | 3.0 | 0.42 |
| Pro quality | kling-video-o1 | pro | 5s | 4.0 | 0.56 |
| Legacy cheap | kling-v1 | std | 5s | 1.0 | 0.14 |
| Motion Control | kling-v2-6 | std | 5s | 2.5 | 0.35 |
| 10s video | kling-video-o1 | std | 10s | 6.0 | 0.84 |

### 16.6 Key Billing Rules

1. **Per-second models** round duration UP to nearest second
2. **Flat rate models** charge by duration bucket (5s or 10s)
3. **Video input** may affect pricing for some models
4. **1 Unit ≈ $0.175** (varies by model/package)
5. **Generated URLs expire after 30 days** - download promptly

---

## 17. Error Codes

| Code | Description |
|------|-------------|
| 0 | Success |
| Non-zero | Error (see `message` field for details) |

Common error scenarios:
- Invalid model name
- Content risk control triggered
- Rate limit exceeded
- Invalid parameters
