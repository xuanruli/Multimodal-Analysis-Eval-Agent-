import json
import os
import re
from datetime import UTC, datetime
from pathlib import Path

from google.cloud import storage
from google.oauth2 import service_account

from ..core.config import GCS_BUCKET_NAME, GCS_CONTENT_TYPES, GCS_PREFIX


def get_gcs_client() -> storage.Client:
    """Get authenticated GCS client using service account."""
    service_account_info = json.loads(os.environ.get("SERVICE_ACCOUNT_JSON", "{}"))
    credentials = service_account.Credentials.from_service_account_info(service_account_info)
    return storage.Client(credentials=credentials, project=service_account_info.get("project_id"))


def _get_gcs_public_url(blob_path: str) -> str:
    """Convert GCS blob path to direct public storage URL."""
    return f"https://storage.cloud.google.com/{GCS_BUCKET_NAME}/{blob_path}"


def _upload_blob(bucket, blob_path: str, data: bytes | str, content_type: str) -> str:
    """Upload blob to GCS and return public URL."""
    blob = bucket.blob(blob_path)
    blob.upload_from_string(data, content_type=content_type)
    return _get_gcs_public_url(blob_path)


def upload_html_to_gcs(html: str, report_id: str, title: str | None = None) -> str:
    """Upload HTML report to GCS and return public URL."""
    client = get_gcs_client()
    bucket = client.bucket(GCS_BUCKET_NAME)

    timestamp = datetime.now(UTC).strftime("%Y%m%d_%H%M%S")
    blob_path = f"{GCS_PREFIX}/reports/{report_id}_{timestamp}.html"

    blob = bucket.blob(blob_path)
    blob.metadata = {
        "report_id": report_id,
        "title": title or "Untitled Report",
        "generated_at": datetime.now(UTC).isoformat(),
    }

    return _upload_blob(bucket, blob_path, html, "text/html; charset=utf-8")


async def export_html_with_media(
    html: str,
    report_id: str,
    title: str,
    sandbox,
) -> str:
    """Export HTML with embedded media to GCS, returns public URL."""
    client = get_gcs_client()
    bucket = client.bucket(GCS_BUCKET_NAME)

    pattern = r'src=["\'](/api/(?:images/)?[^"\'?]+)(?:\?[^"\']*)?["\']'
    paths = list(set(re.findall(pattern, html)))

    uploaded_count = 0
    failed_count = 0

    for api_path in paths:
        if not sandbox:
            continue

        sandbox_path = api_path.replace("/api/images/", "/data/images/").replace("/api/", "/data/")

        try:
            async with sandbox.open(sandbox_path, "rb") as f:
                data = await f.read.aio()

            suffix = Path(api_path).suffix.lower()
            content_type = GCS_CONTENT_TYPES.get(suffix, "application/octet-stream")

            # Preserve full relative path after /api/ to avoid filename collisions
            relative_path = api_path.removeprefix("/api/")
            blob_path = f"{GCS_PREFIX}/exports/{report_id}/{relative_path}"

            cdn_url = _upload_blob(bucket, blob_path, data, content_type)

            html = re.sub(
                rf'src=["\']({re.escape(api_path)})(?:\?[^"\']*)?["\']',
                f'src="{cdn_url}"',
                html,
            )
            uploaded_count += 1
        except Exception as e:
            failed_count += 1
            print(f"  [EXPORT] Failed to upload {api_path}: {e}")

    print(f"  [EXPORT] Uploaded {uploaded_count} media files, {failed_count} failed")
    return upload_html_to_gcs(html, report_id, title)
