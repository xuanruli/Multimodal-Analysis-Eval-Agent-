from pathlib import Path

import modal

# Path to the local assets directory
ASSETS_DIR = Path(__file__).parent.parent / "assets"

from ..core.config import (
    COLOR,
    REMOTE_DOCS_PATH,
    REMOTE_IMAGES_PATH,
    REMOTE_VIDEOS_PATH,
    SANDBOX_TIMEOUT,
    sandbox_image,
)

SANDBOX_SECRETS = [
    modal.Secret.from_name("gemini-secret", required_keys=["GOOGLE_API_KEY"]),
    modal.Secret.from_name("openai-secret", required_keys=["OPENAI_API_KEY"]),
    modal.Secret.from_name("kling-secret", required_keys=["KLING_ACCESS_KEY", "KLING_SECRET_KEY"]),
    modal.Secret.from_name("ark-secret", required_keys=["ARK_API_KEY"]),
]


def get_or_create_sandbox(app: modal.App, thread_id: str) -> modal.Sandbox:
    """Get existing sandbox or create a new one for the thread."""
    try:
        sandbox = modal.Sandbox.from_name(
            app_name="model-eval-agent",
            name=thread_id,
        )
        print(f"{COLOR['GREEN']}  Reusing existing sandbox: {thread_id}{COLOR['ENDC']}")

        # Ensure file server is running for existing sandboxes too
        try:
            print(f"{COLOR['BLUE']}  Starting internal file server...{COLOR['ENDC']}")
            sandbox.exec("python", "/assets/fast_file_server.py")
        except Exception as e:
            print(
                f"{COLOR['YELLOW']}  Failed to start file server on existing sandbox: {e}{COLOR['ENDC']}"
            )

        return sandbox
    except modal.exception.NotFoundError:
        pass

    print(f"{COLOR['YELLOW']}  Creating new sandbox: {thread_id}{COLOR['ENDC']}")

    with modal.Volume.ephemeral() as vol:
        with vol.batch_upload() as batch:
            batch.put_directory(REMOTE_DOCS_PATH, "docs")
            batch.put_directory(REMOTE_IMAGES_PATH, "images")
            batch.put_directory(REMOTE_VIDEOS_PATH, "videos")

        sb = modal.Sandbox.create(
            app=app,
            name=thread_id,
            image=sandbox_image,
            timeout=SANDBOX_TIMEOUT,
            volumes={"/data": vol},
            secrets=SANDBOX_SECRETS,
        )

    try:
        print(f"{COLOR['BLUE']}  Starting internal file server...{COLOR['ENDC']}")
        sb.exec("python", "/assets/fast_file_server.py")
    except Exception as e:
        print(f"{COLOR['YELLOW']}  Failed to start file server: {e}{COLOR['ENDC']}")

    return sb


# def get_or_create_sandbox(app: modal.App, thread_id: str) -> modal.Sandbox:
#     """Get existing sandbox or create a new one for the thread."""
#     try:
#         sandbox = modal.Sandbox.from_name(
#             app_name="model-eval-agent",
#             name=thread_id,
#         )
#         print(f"{COLOR['GREEN']}  Reusing existing sandbox: {thread_id}{COLOR['ENDC']}")
#         return sandbox
#     except modal.exception.NotFoundError:
#         pass

#     print(f"{COLOR['YELLOW']}  Creating new sandbox: {thread_id}{COLOR['ENDC']}")

#     with modal.Volume.ephemeral() as vol:
#         with vol.batch_upload() as batch:
#             batch.put_directory(REMOTE_DOCS_PATH, "docs")
#             batch.put_directory(REMOTE_IMAGES_PATH, "images")
#             batch.put_directory(REMOTE_VIDEOS_PATH, "videos")

#         return modal.Sandbox.create(
#             app=app,
#             name=thread_id,
#             image=sandbox_image,
#             timeout=SANDBOX_TIMEOUT,
#             volumes={"/data": vol},
#             secrets=SANDBOX_SECRETS,
#         )
