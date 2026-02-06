# Nano Banana Series - Gemini Image Generation API

Gemini's native image generation capability allows you to generate, edit, and iterate on images conversationally.

## Available Models

| Alias | Official Name | Code | Max Input Images | Max Resolution | Thinking | Search Grounding |
|-------|---------------|------|------------------|----------------|----------|------------------|
| **Nano Banana 1** | Nano Banana | `gemini-2.5-flash-image` | 3 (high fidelity) | 1K | ❌ | ❌ |
| **Nano Banana 2** | Nano Banana Pro | `gemini-3-pro-image-preview` | 14 (5 high fidelity) | 4K | ✅ | ✅ |

**Key Capabilities:**
- Text-to-Image generation
- Image editing (add/remove/modify elements)
- Multi-turn conversational refinement
- Multi-image composition & style transfer
- High-fidelity text rendering (logos, diagrams, posters)
- Character consistency (360° views)

All generated images include a SynthID watermark.

---

## Pricing

### Nano Banana 1 (`gemini-2.5-flash-image`)

| Type | Price per 1M tokens | Per Image Cost |
|------|---------------------|----------------|
| Input (text/image) | $0.30 | - |
| Output (image) | $30.00 | **$0.039** (1,290 tokens) |

### Nano Banana 2 (`gemini-3-pro-image-preview`)

| Type | Price per 1M tokens | Per Image Cost |
|------|---------------------|----------------|
| Input (text/image) | $2.00 | ~$0.001 (560 tokens) |
| Output (text/thinking) | $12.00 | - |
| Output (1K/2K image) | $120.00 | **$0.134** (1,120 tokens) |
| Output (4K image) | $120.00 | **$0.24** (2,000 tokens) |

**Cost Summary:**

| Model | Resolution | Cost per Image |
|-------|------------|----------------|
| Nano Banana 1 | 1K | ~$0.039 |
| Nano Banana 2 | 1K/2K | ~$0.134 |
| Nano Banana 2 | 4K | ~$0.24 |

> **Note:** Free Tier is not available for image generation models. Thinking tokens and text output are charged separately for Pro.

---

## Quick Start

The sandbox has `google-genai` pre-installed and `GOOGLE_API_KEY` in environment.

### Text-to-Image

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=["A serene Japanese garden with cherry blossoms at sunset"],
)

for part in response.parts:
    if part.text is not None:
        print(part.text)
    elif part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/garden.png")
        print("Image saved to /data/images/garden.png")
```

### Image Editing

```python
from google import genai
from PIL import Image

client = genai.Client()

# Load source image
source_image = Image.open("/data/images/living_room.png")

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[
        source_image,
        "Change only the blue sofa to a vintage brown leather chesterfield. Keep everything else unchanged."
    ],
)

for part in response.parts:
    if part.inline_data is not None:
        result = part.as_image()
        result.save("/data/images/living_room_edited.png")
```

### Multi-Image Composition

```python
from google import genai
from PIL import Image

client = genai.Client()

# Load multiple reference images
dress_img = Image.open("/data/images/dress.png")
model_img = Image.open("/data/images/model.png")

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[
        dress_img,
        model_img,
        "Create a professional e-commerce photo. Let the woman from image 2 wear the dress from image 1."
    ],
)

for part in response.parts:
    if part.inline_data is not None:
        result = part.as_image()
        result.save("/data/images/fashion_shot.png")
```

---

## Nano Banana 2 - Advanced Features

### High Resolution Output (up to 4K)

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-3-pro-image-preview",
    contents=["Da Vinci style anatomical sketch of a Monarch butterfly on parchment"],
    config=types.GenerateContentConfig(
        response_modalities=['TEXT', 'IMAGE'],
        image_config=types.ImageConfig(
            aspect_ratio="1:1",
            image_size="4K"  # "1K", "2K", or "4K"
        ),
    )
)

for part in response.parts:
    if part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/butterfly_4k.png")
```

### Google Search Grounding

Generate images based on real-time information:

```python
from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-3-pro-image-preview",
    contents=["Visualize the current weather forecast for San Francisco as a modern chart"],
    config=types.GenerateContentConfig(
        response_modalities=['TEXT', 'IMAGE'],
        image_config=types.ImageConfig(aspect_ratio="16:9"),
        tools=[{"google_search": {}}]
    )
)

for part in response.parts:
    if part.text is not None:
        print(part.text)
    elif part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/weather.png")
```

### Multi-Turn Conversational Editing

```python
from google import genai
from google.genai import types

client = genai.Client()

chat = client.chats.create(
    model="gemini-3-pro-image-preview",
    config=types.GenerateContentConfig(
        response_modalities=['TEXT', 'IMAGE'],
        tools=[{"google_search": {}}]
    )
)

# First turn: Generate initial image
response = chat.send_message(
    "Create a vibrant infographic explaining photosynthesis like a recipe."
)

for part in response.parts:
    if part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/photosynthesis_en.png")

# Second turn: Edit the image
response = chat.send_message(
    "Update this infographic to be in Spanish. Keep everything else the same.",
    config=types.GenerateContentConfig(
        image_config=types.ImageConfig(
            aspect_ratio="16:9",
            image_size="2K"
        ),
    )
)

for part in response.parts:
    if part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/photosynthesis_es.png")
```

### Up to 14 Reference Images

```python
from google import genai
from google.genai import types
from PIL import Image

client = genai.Client()

# Load up to 5 person images for character consistency
persons = [Image.open(f"/data/images/person{i}.png") for i in range(1, 6)]

response = client.models.generate_content(
    model="gemini-3-pro-image-preview",
    contents=[
        "An office group photo of these people making funny faces.",
        *persons
    ],
    config=types.GenerateContentConfig(
        response_modalities=['TEXT', 'IMAGE'],
        image_config=types.ImageConfig(
            aspect_ratio="5:4",
            image_size="2K"
        ),
    )
)

for part in response.parts:
    if part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/group_photo.png")
```

### Thinking Process

Nano Banana 2 uses a reasoning ("Thinking") process for complex prompts. It generates up to 2 interim "thought images" before the final output. You can inspect the thoughts:

```python
for part in response.parts:
    if part.thought:
        if part.text:
            print(f"Thought: {part.text}")
        elif part.inline_data:
            # Interim thought image (not charged)
            thought_img = part.as_image()
            thought_img.show()
```

---

## Configuration Options

### GenerateContentConfig

```python
config = types.GenerateContentConfig(
    response_modalities=['TEXT', 'IMAGE'],  # or ['IMAGE'] for image only
    image_config=types.ImageConfig(
        aspect_ratio="16:9",  # See table below
        image_size="2K",      # "1K", "2K", "4K" (Pro only)
    ),
    tools=[{"google_search": {}}],  # Enable search grounding (Pro only)
)
```

### Aspect Ratios & Resolutions

**Nano Banana 1 (`gemini-2.5-flash-image`):**

| Aspect Ratio | Resolution | Tokens |
|--------------|------------|--------|
| 1:1 | 1024×1024 | 1,290 |
| 2:3 | 832×1248 | 1,290 |
| 3:2 | 1248×832 | 1,290 |
| 3:4 | 864×1184 | 1,290 |
| 4:3 | 1184×864 | 1,290 |
| 4:5 | 896×1152 | 1,290 |
| 5:4 | 1152×896 | 1,290 |
| 9:16 | 768×1344 | 1,290 |
| 16:9 | 1344×768 | 1,290 |
| 21:9 | 1536×672 | 1,290 |

**Nano Banana 2 (`gemini-3-pro-image-preview`):**

| Aspect Ratio | 1K | 2K | 4K |
|--------------|-----|-----|-----|
| 1:1 | 1024×1024 | 2048×2048 | 4096×4096 |
| 16:9 | 1376×768 | 2752×1536 | 5504×3072 |
| 9:16 | 768×1376 | 1536×2752 | 3072×5504 |

---

## Prompt Writing Guide

### Basic Structure

> **Describe the scene, don't just list keywords.**

A narrative, descriptive paragraph produces better results than disconnected words.

### Photorealistic Images

Use photography terms: camera angles, lens types, lighting, textures.

```
Template:
A photorealistic [shot type] of [subject], [action/expression], set in [environment].
Illuminated by [lighting], creating a [mood] atmosphere.
Captured with [camera/lens], emphasizing [textures]. [Aspect ratio].

Example:
"A photorealistic close-up portrait of an elderly Japanese ceramicist with 
deep wrinkles and a warm smile, inspecting a tea bowl. Soft, golden hour 
light from a window. 85mm portrait lens with soft bokeh. Vertical."
```

### Stylized Illustrations & Stickers

Be explicit about style and request transparent/white background.

```
Template:
A [style] sticker of a [subject], featuring [characteristics] and [color palette].
The design has [line style] and [shading]. Background must be [color/transparent].

Example:
"A kawaii-style sticker of a happy red panda wearing a bamboo hat, 
munching a leaf. Bold outlines, cel-shading, vibrant colors. White background."
```

### Accurate Text in Images

Be clear about the text, font style, and overall design. Use Pro for best results.

```
Template:
Create a [image type] for [brand/concept] with the text "[exact text]" in a 
[font style]. The design should be [style], with [color scheme].

Example:
"Create a minimalist logo for 'The Daily Grind' coffee shop. Clean, bold, 
sans-serif font. Black and white. Circle shape. Incorporate a coffee bean."
```

### Product Mockups

Perfect for e-commerce and advertising.

```
Template:
A high-resolution product photograph of [product] on [surface]. 
[Lighting setup] to create [effect]. Camera angle: [angle]. 
Sharp focus on [detail]. [Aspect ratio].

Example:
"A studio-lit product photo of a matte black ceramic mug on polished concrete.
Three-point softbox lighting, soft highlights. 45-degree elevated angle.
Sharp focus on rising steam. Square."
```

---

## Editing Techniques

### 1. Adding/Removing Elements

```python
prompt = """Using the provided image of my cat, add a small knitted wizard hat 
on its head. Make it look comfortable and match the soft lighting."""

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[prompt, cat_image],
)
```

### 2. Semantic Inpainting (No Mask Required)

```python
prompt = """Change only the blue sofa to a vintage brown leather chesterfield.
Keep everything else exactly the same."""

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[living_room_image, prompt],
)
```

### 3. Style Transfer

```python
prompt = """Transform this photograph of a city street at night into 
Vincent van Gogh's 'Starry Night' style. Preserve composition but render 
with swirling brushstrokes and deep blues/bright yellows."""

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[city_image, prompt],
)
```

### 4. Character Consistency (360° View)

```python
# Generate different angles of the same character
prompt = "A studio portrait of this man against white, in profile looking right"

response = client.models.generate_content(
    model="gemini-3-pro-image-preview",
    contents=[prompt, reference_image],
)
```

### 5. Sketch to Photo

```python
prompt = """Turn this rough pencil sketch of a car into a polished photo 
of the finished concept car in a showroom. Keep the sleek lines but add 
metallic blue paint and neon rim lighting."""

response = client.models.generate_content(
    model="gemini-3-pro-image-preview",
    contents=[sketch_image, prompt],
)
```

---

## Response Handling

```python
from google import genai
from PIL import Image

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=["Your prompt here"],
)

image_saved = False
for part in response.parts:
    if part.text is not None:
        print(f"Model response: {part.text}")
    elif part.inline_data is not None:
        image = part.as_image()
        image.save("/data/images/output.png")
        image_saved = True
        print("Image saved successfully!")

if not image_saved:
    print("No image was generated.")
```

---

## Model Selection Guide

| Use Case | Recommended Model |
|----------|-------------------|
| High-volume, low-latency tasks | Nano Banana 1 |
| Simple text-to-image | Nano Banana 1 |
| Basic image editing | Nano Banana 1 |
| Professional asset production | Nano Banana 2 |
| Complex multi-turn editing | Nano Banana 2 |
| Real-time data visualization | Nano Banana 2 (with Search) |
| High-resolution output (2K-4K) | Nano Banana 2 |
| Many reference images (6-14) | Nano Banana 2 |

---

## Error Handling

### Common Errors

The API may return `None` or empty `response.parts` when content is blocked:

```python
from google import genai

client = genai.Client()

response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=["Generate an image of a cat"],
)

# Always check for None before iterating
if response is None:
    print("Request failed - no response")
elif response.parts is None:
    # Check finish_reason for details
    if response.candidates:
        finish_reason = response.candidates[0].finish_reason
        print(f"Generation blocked: {finish_reason}")
    else:
        print("No image generated - content may be blocked")
else:
    for part in response.parts:
        if part.inline_data:
            image = part.as_image()
            image.save("output.png")
```

### Finish Reasons

| Finish Reason | Meaning |
|---------------|---------|
| `STOP` | Normal completion |
| `SAFETY` | Blocked by safety filters |
| `IMAGE_OTHER` | Image generation refused (policy violation) |
| `RECITATION` | Blocked due to copyright concerns |

### Content Restrictions

The following will cause `response.parts` to be `None`:

| Restriction | Examples |
|-------------|----------|
| **Real people** | Celebrities, public figures, "blackpink", "Trump" |
| **Human faces in input** | Uploaded photos with faces |
| **Copyrighted characters** | Disney, Marvel, anime characters |
| **Brand logos** | Apple, Nike, Google logos |
| **Sensitive content** | Violence, explicit material |

### Robust Error Handling Pattern

```python
def generate_image_safe(prompt: str, input_images: list = None) -> dict:
    """Generate image with proper error handling.
    
    Returns:
        dict with 'success', 'images', 'texts', 'error' keys
    """
    from google import genai
    from PIL import Image
    
    client = genai.Client()
    
    contents = [prompt]
    if input_images:
        for img_path in input_images:
            contents.append(Image.open(img_path))
    
    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash-image",
            contents=contents,
        )
    except Exception as e:
        return {"success": False, "error": str(e), "images": [], "texts": []}
    
    # Check for blocked content
    if response is None or response.parts is None:
        error_msg = "Content blocked"
        if response and response.candidates:
            finish_reason = response.candidates[0].finish_reason
            error_msg = f"Blocked: {finish_reason}"
        return {"success": False, "error": error_msg, "images": [], "texts": []}
    
    # Extract results
    images = []
    texts = []
    for part in response.parts:
        if getattr(part, "inline_data", None):
            images.append(part.as_image())
        elif getattr(part, "text", None):
            texts.append(part.text)
    
    return {"success": True, "images": images, "texts": texts, "error": None}
```

---

## Limitations

- **Languages**: Best performance with EN, ar-EG, de-DE, es-MX, fr-FR, hi-IN, id-ID, it-IT, ja-JP, ko-KR, pt-BR, ru-RU, ua-UA, vi-VN, zh-CN
- **No audio/video input**: Image generation only accepts text and image inputs
- **Image count**: Model may not always match requested number of outputs
- **Input limits**: 
  - Nano Banana 1: up to 3 images (high fidelity)
  - Nano Banana 2: up to 14 images (5 high fidelity)
- **Text generation tip**: Generate text first, then ask for image with that text
- **SynthID**: All generated images include watermark
- **No real people**: Cannot generate images of real individuals

---

## Common Use Cases

1. **Marketing Assets** - Promotional images, thumbnails, social media graphics
2. **Infographics** - Data visualizations with accurate text
3. **Style Transfer** - Apply artistic styles to photos
4. **Product Mockups** - Show products in different contexts
5. **Logo Design** - Create logos with accurate text rendering
6. **Concept Art** - Bring sketches to life
7. **Character Design** - Maintain consistency across poses
8. **Real-time Visuals** - Weather charts, sports scores (Pro with Search)

