# Gemini Skyhawk Model Testing Instructions

This document outlines how to test the new Gemini Skyhawk (Gemini 2.5 Flash checkpoint) model.

## 1. Testing Protocol

All tests performed using direct HTTP requests (e.g., `curl` or `requests` in Python) to the REST API. Do not use the high-level Google GenAI SDKs yet, as they may not fully support the new parameters. Sandbox has the ability to do this.

### Base Endpoint
`https://generativelanguage.googleapis.com/v1beta/models/skyhawk:generateContent`

### Authentication
Use your API key in the `x-goog-api-key` header or as a query parameter `?key=YOUR_KEY`.

## 2. Key Features to Test

Please test the following use cases as requested:
*   **Agentic SWE / Coding**: Code generation, debugging, refactoring.
*   **Tool Use**: Function calling (if applicable).
*   **Complex Reasoning**: Math, logic puzzles.
*   **Multi-modal**: Image understanding (passing images via `inline_data`).
*   **General Chat**: Conversational flow.

## 3. New Parameters

### Thinking Level (`thinking_level`)
Control the reasoning depth.
*   **Values**: `low`, `high` (default), `minimal`.
*   **Usage**:
    ```json
    "generationConfig": {
      "thinkingConfig": {
        "thinkingLevel": "high"
      }
    }
    ```

### Thought Signatures
The model response now includes a `thoughtSignature` field in the candidate part. This opaque string represents the model's internal reasoning state and must be preserved/handled if maintaining a chain of thought.

**Response Structure:**
```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "Response text...",
            "thoughtSignature": "opaque_string_here..." 
          }
        ]
      }
    }
  ]
}
```

## 4. Test Objective

We need to evaluate:
1.  **Suitability**: Is this model good enough to be the main driver for an agent?
2.  **Comparison**: How does it compare to Sonnet 3.5, GPT-4o, or Gemini 1.5 Pro?
3.  **Failure Modes**: Identify 3-5 specific examples where the model fails.

## 5. Example Payload (Python)

```python
import requests
import base64

# ... (setup headers and api_key) ...

data = {
    "contents": [{
        "parts": [
            {"text": "Analyze this code for race conditions."},
            # Optional: Image part
            # {"inline_data": {"mime_type": "image/png", "data": "base64_string"}}
        ]
    }],
    "generationConfig": {
        "thinkingConfig": {
            "thinkingLevel": "high"
        }
    }
}

response = requests.post(url, headers=headers, json=data)
print(response.json())
```

## 6. Reference Implementation Pattern

Below is a robust class structure (based on `requests`) that an agent should implement to interact with the Skyhawk model. This pattern handles authentication, image encoding, thinking configuration, and response parsing.

```python
import base64
import mimetypes
import os
import requests

class SkyhawkClient:
    def __init__(self, api_key=None):
        self.api_key = api_key or os.environ.get("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("API Key not found.")
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models/skyhawk:generateContent"

    def _encode_image(self, image_path: str) -> str:
        with open(image_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")

    def generate_content(self, prompt: str, image_path: str = None, thinking_level: str = "high") -> dict:
        headers = {
            "x-goog-api-key": self.api_key,
            "Content-Type": "application/json"
        }
        
        # Build text part
        parts = [{"text": prompt}]

        # Build image part if provided
        if image_path:
            mime_type, _ = mimetypes.guess_type(image_path)
            image_data = self._encode_image(image_path)
            parts.append({
                "inline_data": {
                    "mime_type": mime_type or "image/jpeg",
                    "data": image_data
                }
            })

        payload = {
            "contents": [{"parts": parts}],
            "generationConfig": {
                "thinkingConfig": {
                    "thinkingLevel": thinking_level
                }
            }
        }

        try:
            response = requests.post(self.base_url, headers=headers, json=payload)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error: {e}")
            if hasattr(e, 'response'):
                print(e.response.text)
            raise

    def parse_response(self, response: dict):
        """Extracts text and thought signature from the response."""
        try:
            candidate = response["candidates"][0]
            part = candidate["content"]["parts"][0]
            
            text = part.get("text", "")
            signature = part.get("thoughtSignature")
            
            print("Response:", text)
            if signature:
                print(f"[Thought Signature Found]: {len(signature)} chars")
                
        except (KeyError, IndexError):
            print("Full Response:", response)
```
