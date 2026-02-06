# Sora Series - OpenAI Video Generation API

Sora is OpenAI's state-of-the-art video generation model capable of creating richly detailed, dynamic video clips with audio from text prompts or images.

## Available Models

| Model | Description | Best For |
|-------|-------------|----------|
| **sora-2** | Fast, flexible | Rapid iteration, concepting, social media, prototypes |
| **sora-2-pro** | Higher quality, slower | Production-quality output, cinematic footage, marketing assets |

**Key Differences:**
- `sora-2`: Faster turnaround, good for exploration and experimentation
- `sora-2-pro`: Better fidelity, more polished results, longer render time

---

## Pricing

| Model | Resolution | Duration | Price |
|-------|------------|----------|-------|
| **sora-2** | 480p | 5s | $0.25 |
| **sora-2** | 480p | 10s | $0.40 |
| **sora-2** | 480p | 20s | $0.70 |
| **sora-2** | 720p | 5s | $0.50 |
| **sora-2** | 720p | 10s | $0.80 |
| **sora-2** | 720p | 20s | $1.40 |
| **sora-2** | 1080p | 5s | $1.00 |
| **sora-2** | 1080p | 10s | $1.60 |
| **sora-2** | 1080p | 20s | $2.80 |
| **sora-2-pro** | 480p | 5s | $1.00 |
| **sora-2-pro** | 480p | 10s | $1.60 |
| **sora-2-pro** | 480p | 20s | $2.80 |
| **sora-2-pro** | 720p | 5s | $2.00 |
| **sora-2-pro** | 720p | 10s | $3.20 |
| **sora-2-pro** | 720p | 20s | $5.60 |
| **sora-2-pro** | 1080p | 5s | $4.00 |
| **sora-2-pro** | 1080p | 10s | $6.40 |
| **sora-2-pro** | 1080p | 20s | $11.20 |

> **Note:** Pricing is per video. Remix uses the same pricing as new generation.

---

## Quick Start

The sandbox has `openai` pre-installed and `OPENAI_API_KEY` in environment.

### Text-to-Video (Basic)

```python
from openai import OpenAI
import time

client = OpenAI()

# 1. Start generation
video = client.videos.create(
    model="sora-2",
    prompt="A cat walking on a beach at sunset, cinematic lighting"
)
print(f"Video generation started: {video.id}")

# 2. Poll until complete
while video.status in ("queued", "in_progress"):
    time.sleep(10)
    video = client.videos.retrieve(video.id)
    print(f"Status: {video.status}, Progress: {video.progress}%")

# 3. Download result
if video.status == "completed":
    content = client.videos.download_content(video.id, variant="video")
    content.write_to_file("/data/output/video.mp4")
    print("Video saved!")
else:
    print(f"Failed: {video.error.message if video.error else 'Unknown error'}")
```

### Using Helper Method

```python
from openai import OpenAI

client = OpenAI()

# create_and_poll handles the polling loop automatically
video = client.videos.create_and_poll(
    model="sora-2",
    prompt="A spaceship flying through a nebula, epic cinematic shot"
)

if video.status == "completed":
    content = client.videos.download_content(video.id, variant="video")
    content.write_to_file("/data/output/video.mp4")
```

---

## API Workflow

Sora uses an **asynchronous** workflow:

```
POST /videos → Get job ID → Poll status → Download when complete
```

### 1. Create Video Job

```python
video = client.videos.create(
    model="sora-2",           # or "sora-2-pro"
    prompt="Your description",
    size="1280x720",          # Resolution
    seconds=10                # Duration (5, 10, or 20)
)
# Returns: video.id, video.status ("queued")
```

### 2. Monitor Progress

```python
# Manual polling
video = client.videos.retrieve(video.id)
print(f"Status: {video.status}, Progress: {video.progress}%")

# Or use create_and_poll for automatic polling
video = client.videos.create_and_poll(...)
```

**Status Values:**
| Status | Description |
|--------|-------------|
| `queued` | Job is waiting to start |
| `in_progress` | Currently rendering |
| `completed` | Ready to download |
| `failed` | Generation failed |

### 3. Download Results

```python
# Download video (MP4)
content = client.videos.download_content(video.id, variant="video")
content.write_to_file("/data/output/video.mp4")

# Download thumbnail (WebP)
thumb = client.videos.download_content(video.id, variant="thumbnail")
thumb.write_to_file("/data/output/thumbnail.webp")

# Download spritesheet (JPG)
sprite = client.videos.download_content(video.id, variant="spritesheet")
sprite.write_to_file("/data/output/spritesheet.jpg")
```

> **Note:** Download URLs expire after 1 hour. Save to your storage promptly.

---

## Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `model` | string | ✅ | `sora-2` or `sora-2-pro` |
| `prompt` | string | ✅ | Text description of the video |
| `size` | string | ❌ | Resolution: `854x480`, `1280x720`, `1920x1080` (default: `1280x720`) |
| `seconds` | int | ❌ | Duration: `5`, `10`, or `20` (default: `10`) |
| `input_reference` | file | ❌ | Image to use as first frame |

### Supported Resolutions

| Size | Aspect Ratio | Name |
|------|--------------|------|
| `854x480` | 16:9 | 480p |
| `1280x720` | 16:9 | 720p |
| `1920x1080` | 16:9 | 1080p |

---

## Image-to-Video

Use an image as the **first frame** of your video. The image must match the target video resolution.

```python
from openai import OpenAI
from pathlib import Path

client = OpenAI()

# Load image
image_path = Path("/data/images/start_frame.jpg")

# Create video from image
video = client.videos.create_and_poll(
    model="sora-2-pro",
    prompt="She turns around and smiles, then slowly walks out of frame",
    size="1280x720",
    seconds=8,
    input_reference=image_path
)

if video.status == "completed":
    content = client.videos.download_content(video.id, variant="video")
    content.write_to_file("/data/output/video.mp4")
```

**Supported Image Formats:** JPEG, PNG, WebP

**Requirements:**
- Image resolution must match target video `size`
- No human faces in input images (currently rejected)

---

## Remix

Remix lets you modify an existing video without regenerating from scratch. It preserves structure, continuity, and composition while applying targeted changes.

```python
from openai import OpenAI

client = OpenAI()

# First, create the original video
original = client.videos.create_and_poll(
    model="sora-2",
    prompt="A purple monster coming out of a refrigerator"
)

# Then remix it
remix = client.videos.remix(
    video_id=original.id,
    prompt="Change the color of the monster to orange"
)

# Poll remix status
while remix.status in ("queued", "in_progress"):
    time.sleep(10)
    remix = client.videos.retrieve(remix.id)

# Download remixed video
if remix.status == "completed":
    content = client.videos.download_content(remix.id, variant="video")
    content.write_to_file("/data/output/remix.mp4")
```

**Best Practices for Remix:**
- Make **one clear change** at a time
- Smaller, focused edits preserve more fidelity
- Good for: color changes, adding elements, style shifts
- Avoid: completely changing the scene or subject

---

## List and Delete Videos

### List All Videos

```python
from openai import OpenAI

client = OpenAI()

# List videos with pagination
videos = client.videos.list(limit=20)

for video in videos.data:
    print(f"{video.id}: {video.status} - {video.created_at}")
```

### Delete a Video

```python
client.videos.delete(video.id)
print(f"Deleted video: {video.id}")
```

---

## Prompting Guide

For best results, describe: **shot type, subject, action, setting, and lighting**.

### Good Prompt Structure

```
[Shot type] of [subject] [action] in [setting], [lighting/mood], [camera movement]
```

### Examples

| Prompt | Description |
|--------|-------------|
| "Wide shot of a child flying a red kite in a grassy park, golden hour sunlight, camera slowly pans upward" | Complete, specific |
| "Close-up of steaming coffee cup on wooden table, morning light through blinds, soft depth of field" | Cinematic detail |
| "Drone shot following a sports car on a mountain road, autumn colors, late afternoon sun" | Dynamic camera |

### Prompt Tips

1. **Be specific:** Avoid vague descriptions like "a nice video"
2. **Include camera:** Wide shot, close-up, tracking shot, drone shot, etc.
3. **Describe lighting:** Golden hour, harsh sun, neon lights, soft diffused light
4. **Add motion:** Camera pans, tilts, follows subject, static shot
5. **Set the mood:** Cinematic, documentary, dreamy, energetic

### Avoid

- Generic prompts: "A cool video of something interesting"
- Conflicting instructions: "Fast action in slow motion"
- Copyrighted content: Characters, music, logos
- Real people: Including public figures

---

## Content Restrictions

The API enforces these restrictions:

| Restriction | Description |
|-------------|-------------|
| **Age-appropriate** | Only content suitable for under 18 |
| **No copyrighted characters** | No branded characters or logos |
| **No copyrighted music** | Audio must be original or licensed |
| **No real people** | Cannot generate real individuals or public figures |
| **No faces in input** | Input images with human faces are rejected |

Prompts violating these rules will result in failed generations.

---

## Complete Example: Text-to-Video Pipeline

```python
from openai import OpenAI
from pathlib import Path
import time

def generate_video(
    prompt: str,
    output_path: str,
    model: str = "sora-2",
    size: str = "1280x720",
    seconds: int = 10
) -> dict:
    """Generate a video from text prompt.
    
    Args:
        prompt: Text description of the video
        output_path: Path to save the video file
        model: sora-2 or sora-2-pro
        size: Resolution (854x480, 1280x720, 1920x1080)
        seconds: Duration (5, 10, or 20)
    
    Returns:
        Video metadata dictionary
    """
    client = OpenAI()
    
    # Start generation
    print(f"Starting video generation...")
    video = client.videos.create(
        model=model,
        prompt=prompt,
        size=size,
        seconds=seconds
    )
    print(f"Job ID: {video.id}")
    
    # Poll for completion
    while video.status in ("queued", "in_progress"):
        progress = video.progress or 0
        print(f"Status: {video.status} | Progress: {progress}%")
        time.sleep(10)
        video = client.videos.retrieve(video.id)
    
    # Handle result
    if video.status == "completed":
        print("Downloading video...")
        content = client.videos.download_content(video.id, variant="video")
        content.write_to_file(output_path)
        print(f"Saved to: {output_path}")
        
        # Also save thumbnail
        thumb_path = output_path.replace(".mp4", "_thumb.webp")
        thumb = client.videos.download_content(video.id, variant="thumbnail")
        thumb.write_to_file(thumb_path)
        
        return {
            "id": video.id,
            "status": "completed",
            "path": output_path,
            "thumbnail": thumb_path
        }
    else:
        error_msg = video.error.message if video.error else "Unknown error"
        print(f"Generation failed: {error_msg}")
        return {
            "id": video.id,
            "status": "failed",
            "error": error_msg
        }


# Usage
if __name__ == "__main__":
    result = generate_video(
        prompt="Aerial drone shot of a futuristic city at night, neon lights reflecting on wet streets, flying cars in the distance",
        output_path="/data/output/futuristic_city.mp4",
        model="sora-2-pro",
        size="1920x1080",
        seconds=10
    )
    print(result)
```

---

## Complete Example: Image-to-Video Pipeline

```python
from openai import OpenAI
from pathlib import Path
import time

def image_to_video(
    image_path: str,
    prompt: str,
    output_path: str,
    model: str = "sora-2-pro",
    seconds: int = 8
) -> dict:
    """Generate a video from an input image.
    
    Args:
        image_path: Path to the input image (first frame)
        prompt: Description of what happens in the video
        output_path: Path to save the video file
        model: sora-2 or sora-2-pro
        seconds: Duration (5, 10, or 20)
    
    Returns:
        Video metadata dictionary
    """
    client = OpenAI()
    image = Path(image_path)
    
    # Determine size from image (must match exactly)
    # For this example, we assume 720p
    size = "1280x720"
    
    print(f"Starting image-to-video generation...")
    video = client.videos.create_and_poll(
        model=model,
        prompt=prompt,
        size=size,
        seconds=seconds,
        input_reference=image
    )
    
    if video.status == "completed":
        content = client.videos.download_content(video.id, variant="video")
        content.write_to_file(output_path)
        print(f"Saved to: {output_path}")
        return {"id": video.id, "status": "completed", "path": output_path}
    else:
        return {"id": video.id, "status": "failed"}


# Usage
if __name__ == "__main__":
    result = image_to_video(
        image_path="/data/images/character.jpg",
        prompt="The character turns to face the camera and waves hello",
        output_path="/data/output/character_wave.mp4"
    )
```

---

## Error Handling

```python
from openai import OpenAI

client = OpenAI()

try:
    video = client.videos.create_and_poll(
        model="sora-2",
        prompt="A robot dancing in a disco"
    )
    
    if video.status == "completed":
        content = client.videos.download_content(video.id, variant="video")
        content.write_to_file("/data/output/video.mp4")
    elif video.status == "failed":
        error = video.error.message if video.error else "Unknown error"
        print(f"Generation failed: {error}")
        
except Exception as e:
    print(f"API Error: {e}")
```

**Common Errors:**
- Content policy violation (copyrighted/inappropriate content)
- Invalid image format or resolution mismatch
- Rate limiting

---

## Webhooks (Alternative to Polling)

Instead of polling, you can use webhooks to get notified when a video completes.

**Event Types:**
- `video.completed`: Video generation finished successfully
- `video.failed`: Video generation failed

**Webhook Payload:**

```json
{
  "id": "evt_abc123",
  "object": "event",
  "created_at": 1758941485,
  "type": "video.completed",
  "data": {
    "id": "video_abc123"
  }
}
```

Configure webhooks in your [OpenAI dashboard](https://platform.openai.com/settings/project/webhooks).

---

## Model Selection Guide

| Scenario | Recommended Model |
|----------|-------------------|
| Rapid prototyping | sora-2 |
| Social media content | sora-2 |
| Client presentations | sora-2-pro |
| Marketing/advertising | sora-2-pro |
| Cinematic footage | sora-2-pro |
| Quick iterations | sora-2 |
| Final production | sora-2-pro |

---

## Limitations

| Constraint | Value |
|------------|-------|
| Max duration | 20 seconds |
| Supported resolutions | 480p, 720p, 1080p (16:9 only) |
| Download URL expiry | 1 hour |
| Input image faces | Not allowed |
| Real people | Not allowed |

---

## Tips for Cost Optimization

1. **Use sora-2 for exploration:** Iterate quickly at lower cost
2. **Lower resolution first:** Test at 480p, then upgrade to 1080p
3. **Shorter duration:** Start with 5s clips to validate prompts
4. **Remix instead of regenerate:** Preserve what works, modify only what needs to change
5. **Delete unused videos:** Clean up storage to avoid clutter

