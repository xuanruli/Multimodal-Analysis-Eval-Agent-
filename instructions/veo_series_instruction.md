# Veo Video Generation API

Veo 3.1 is Google's model for generating 8-second 720p/1080p videos with audio.

**Available Models:**
| Model | Code | Audio | Resolution |
|-------|------|-------|------------|
| Veo 3.1 | `veo-3.1-generate-preview` | ✅ | 720p, 1080p |
| Veo 3.1 Fast | `veo-3.1-fast-generate-preview` | ✅ | 720p, 1080p |
| Veo 3 | `veo-3.0-generate-001` | ✅ | 720p, 1080p |
| Veo 2 | `veo-2.0-generate-001` | ❌ | 720p |

**Key Capabilities:**
- Text-to-Video, Image-to-Video, Video Extension (3.1 only), Reference Images (3.1 only), Frame Interpolation (3.1 only)

---

## Quick Start

The sandbox has `google-genai` pre-installed and `GOOGLE_API_KEY` in environment.

### Text-to-Video

> ⚠️ **CRITICAL**: Always use `client.operations.get(operation)` - pass the operation object, NOT a string name.

```python
    import time
    from google import genai
    from google.genai import types

    client = genai.Client()

    operation = client.models.generate_videos(
        model="veo-3.1-generate-preview",
    prompt="A cinematic shot of a lion walking through the savannah at sunset",
    )

    while not operation.done:
        time.sleep(10)
        operation = client.operations.get(operation)  # ← Pass operation object, NOT string

    generated_video = operation.response.generated_videos[0]
    video_bytes = client.files.download(file=generated_video.video)  # Returns bytes
    with open("/data/videos/output.mp4", "wb") as f:
        f.write(video_bytes)
```

### Loading Images

```python
from google.genai import types

# From local file
image = types.Image.from_file(location="/data/images/my_image.png")

# From GCS
image = types.Image.from_file(location="gs://bucket/path/to/image.png")
```

### Image-to-Video

```python
    import time
    from google import genai
from google.genai import types

    client = genai.Client()
start_image = types.Image.from_file(location="/data/images/cat.png")

    operation = client.models.generate_videos(
        model="veo-3.1-generate-preview",
    prompt="The cat slowly wakes up and stretches",
    image=start_image,  # This image becomes the first frame
)

    while not operation.done:
        time.sleep(10)
        operation = client.operations.get(operation)

generated_video = operation.response.generated_videos[0]
video_bytes = client.files.download(file=generated_video.video)
with open("/data/videos/cat_waking.mp4", "wb") as f:
    f.write(video_bytes)
```

### Reference Images (Veo 3.1 only)

Use up to 3 reference images to preserve specific subjects/assets in the video:

```python
    import time
    from google import genai
from google.genai import types

    client = genai.Client()

# Load reference images
dress_img = types.Image.from_file(location="/data/images/dress.png")
person_img = types.Image.from_file(location="/data/images/person.png")

# Create reference objects with reference_type="asset" to preserve appearance
dress_ref = types.VideoGenerationReferenceImage(image=dress_img, reference_type="asset")
person_ref = types.VideoGenerationReferenceImage(image=person_img, reference_type="asset")

    operation = client.models.generate_videos(
        model="veo-3.1-generate-preview",
    prompt="A woman wearing the dress walks down a runway",
    config=types.GenerateVideosConfig(reference_images=[dress_ref, person_ref]),
    )

    while not operation.done:
        time.sleep(10)
        operation = client.operations.get(operation)

generated_video = operation.response.generated_videos[0]
video_bytes = client.files.download(file=generated_video.video)
with open("/data/videos/runway.mp4", "wb") as f:
    f.write(video_bytes)
```

### Frame Interpolation (First + Last Frame, Veo 3.1 only)

Generate video that transitions from a starting image to an ending image:

```python
    import time
    from google import genai
    from google.genai import types

    client = genai.Client()

first_frame = types.Image.from_file(location="/data/images/start.png")
last_frame = types.Image.from_file(location="/data/images/end.png")

    operation = client.models.generate_videos(
        model="veo-3.1-generate-preview",
    prompt="Smooth cinematic transition between the two scenes",
    image=first_frame,  # First frame of the video
    config=types.GenerateVideosConfig(last_frame=last_frame),  # Last frame
    )

    while not operation.done:
        time.sleep(10)
        operation = client.operations.get(operation)

generated_video = operation.response.generated_videos[0]
video_bytes = client.files.download(file=generated_video.video)
with open("/data/videos/interpolation.mp4", "wb") as f:
    f.write(video_bytes)
```

### Video Extension (Veo 3.1 only)

Extend a previously generated Veo video by up to 7 seconds (can repeat up to 20 times):

```python
    import time
    from google import genai
    from google.genai import types

    client = genai.Client()

# Step 1: Generate initial video
initial_op = client.models.generate_videos(
        model="veo-3.1-generate-preview",
    prompt="A butterfly lands on a flower",
)
while not initial_op.done:
    time.sleep(10)
    initial_op = client.operations.get(initial_op)

# Step 2: Extend the video
extend_op = client.models.generate_videos(
    model="veo-3.1-generate-preview",
    video=initial_op.response.generated_videos[0].video,  # Pass the generated video
    prompt="The butterfly flies away into the sunset",
    config=types.GenerateVideosConfig(resolution="720p"),
)
while not extend_op.done:
        time.sleep(10)
    extend_op = client.operations.get(extend_op)

# The extended video includes both original + extension
extended_video = extend_op.response.generated_videos[0]
video_bytes = client.files.download(file=extended_video.video)
with open("/data/videos/butterfly_extended.mp4", "wb") as f:
    f.write(video_bytes)
```

---

## GenerateVideosConfig Options

```python
config = types.GenerateVideosConfig(
    negative_prompt="blurry, low quality",
    aspect_ratio="16:9",       # or "9:16"
    resolution="720p",         # or "1080p" (8s only)
    duration_seconds=8,        # 4, 6, or 8
    number_of_videos=1,
    reference_images=[...],    # up to 3 (Veo 3.1)
    last_frame=image,          # for interpolation (Veo 3.1)
    person_generation="allow_adult",  # or "dont_allow" (⚠️ "allow_all" NOT supported)
)
```

---

## API Parameters

| Parameter | Description | Values |
|-----------|-------------|--------|
| `prompt` | Text description (supports audio cues) | string |
| `negative_prompt` | What to avoid | string |
| `image` | Starting frame | `types.Image` |
| `last_frame` | End frame for interpolation | `types.Image` (Veo 3.1) |
| `reference_images` | Up to 3 reference images | `VideoGenerationReferenceImage[]` (Veo 3.1) |
| `video` | Video to extend | `Video` (Veo 3.1) |
| `aspect_ratio` | `"16:9"` (default) or `"9:16"` | string |
| `resolution` | `"720p"` (default) or `"1080p"` (8s only) | string |
| `duration_seconds` | `4`, `6`, or `8` | int |

---

## Response Objects

**Operation** (returned by `generate_videos()`):
- `done` - Boolean, check this for polling ✅
- `response.generated_videos` - List of generated videos (after `done=True`)
- ⚠️ **Do NOT access `operation.metadata`** - it may be `None`

**GeneratedVideo** (from `operation.response.generated_videos[0]`):
- `video` - The Video object (use for download or passing to extension)
- `video.uri` - The video's URI string (e.g., for logging)

**⚠️ Note**: `GeneratedVideo` is a Pydantic model without `.to_dict()`. To log metadata:
```python
# ✅ Correct way to record metadata
result = {
    "video_uri": generated_video.video.uri,
    "output_path": "/data/videos/output.mp4",
}

# ❌ Wrong - will raise AttributeError
# result = generated_video.to_dict()
```

---

## Prompt Writing Tips

Include these elements:
- **Subject**: person, animal, object, scenery
- **Action**: what's happening (walking, running, turning)
- **Style**: cinematic, sci-fi, cartoon, film noir
- **Camera** (optional): aerial view, close-up, dolly shot, wide shot
- **Ambiance** (optional): warm tones, night, blue tones

**Audio cues (Veo 3+):**
- Dialogue: `"This is the key," he whispered.`
- SFX: `tires screeching, engine roaring`
- Ambient: `birds chirping, wind howling`

---

## Pricing (Paid Tier)

All Veo models are **per-second billing** (only charged if video is successfully generated).

| Model | Standard | Fast |
|-------|----------|------|
| **Veo 3.1** | $0.40/s | $0.15/s |
| **Veo 3** | $0.40/s | $0.15/s |
| **Veo 2** | $0.35/s | - |

**Examples:**
- 8s video with Veo 3.1 Standard: 8 × $0.40 = **$3.20**
- 8s video with Veo 3.1 Fast: 8 × $0.15 = **$1.20**
- 8s video with Veo 2: 8 × $0.35 = **$2.80**

> **Note:** Free Tier is not available for Veo models. Audio is included in the price for Veo 3/3.1.

---

## Error Handling

### Common Errors

The API may return errors or empty responses when content is blocked:

```python
import time
from google import genai
from google.genai import types

client = genai.Client()

try:
    operation = client.models.generate_videos(
        model="veo-3.1-generate-preview",
        prompt="A cat walking on a beach",
    )
    
    while not operation.done:
        time.sleep(10)
        operation = client.operations.get(operation)
    
    # Check if generation succeeded
    if operation.response is None:
        print("Generation failed - no response")
    elif not operation.response.generated_videos:
        print("No videos generated - content may be blocked")
    else:
        generated_video = operation.response.generated_videos[0]
        video_bytes = client.files.download(file=generated_video.video)
        with open("/data/videos/output.mp4", "wb") as f:
            f.write(video_bytes)
        
except Exception as e:
    print(f"API Error: {e}")
```

### Content Restrictions

The following will cause generation to fail:

| Restriction | Examples |
|-------------|----------|
| **Real people** | Celebrities, public figures |
| **Copyrighted content** | Characters, logos, music |
| **Sensitive content** | Violence, explicit material |
| **Face generation** | May be restricted in some regions |

### Robust Error Handling Pattern

```python
def generate_video_safe(
    prompt: str,
    output_path: str,
    model: str = "veo-3.1-generate-preview",
    image: types.Image = None,
    config: types.GenerateVideosConfig = None,
) -> dict:
    """Generate video with proper error handling.
    
    Returns:
        dict with 'success', 'path', 'error' keys
    """
    import time
    from google import genai
    from google.genai import types
    
    client = genai.Client()
    
    try:
        operation = client.models.generate_videos(
            model=model,
            prompt=prompt,
            image=image,
            config=config,
        )
        
        # Poll for completion
        while not operation.done:
            time.sleep(10)
            operation = client.operations.get(operation)
        
        # Check for valid response
        if operation.response is None:
            return {"success": False, "error": "No response from API", "path": None}
        
        if not operation.response.generated_videos:
            return {"success": False, "error": "No videos generated - content blocked", "path": None}
        
        # Download and save
        generated_video = operation.response.generated_videos[0]
        video_bytes = client.files.download(file=generated_video.video)
        with open(output_path, "wb") as f:
            f.write(video_bytes)
        
        return {"success": True, "path": output_path, "error": None}
        
    except Exception as e:
        return {"success": False, "error": str(e), "path": None}
```

### Operation Status Handling

```python
# Check operation status before accessing response
if operation.done:
    if operation.response and operation.response.generated_videos:
        # Success - process video
        video = operation.response.generated_videos[0]
    else:
        # Failed - check for error info
        print("Generation failed")
else:
    # Still processing
    print(f"Still processing...")
```

---

## Limitations

- **Latency**: 11 seconds to 6 minutes
- **Video retention**: 2 days (download before deletion)
- **Regional**: EU/UK/CH/MENA may have `personGeneration` restrictions
- **Extension**: Only works with Veo-generated videos, max 141s input
- **No real people**: Cannot generate videos of real individuals
