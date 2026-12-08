"""Azure Blob Storage helpers. Clients are created lazily so the API can start
when local development has no Azure storage configuration."""
import os
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from azure.storage.blob import (
    BlobServiceClient,
    BlobSasPermissions,
    ContentSettings,
    generate_blob_sas,
)

CONTAINER_NAME = os.getenv("AZURE_STORAGE_CONTAINER", "freshscan-images")


def _storage_config():
    connection_string = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
    if not connection_string:
        raise RuntimeError("AZURE_STORAGE_CONNECTION_STRING is not configured in App Service.")
    values = dict(
        part.split("=", 1)
        for part in connection_string.split(";")
        if "=" in part
    )
    account_name = values.get("AccountName")
    account_key = values.get("AccountKey")
    if not account_name or not account_key:
        raise RuntimeError(
            "Blob access requires an Azure Storage connection string containing AccountName and AccountKey."
        )
    return connection_string, account_name, account_key


def _clients():
    connection_string, account_name, account_key = _storage_config()
    service = BlobServiceClient.from_connection_string(connection_string)
    container = service.get_container_client(CONTAINER_NAME)
    return service, container, account_name, account_key


def _signed_read_url(blob_name: str, minutes: int = 60) -> str:
    _, container, account_name, account_key = _clients()
    sas = generate_blob_sas(
        account_name=account_name,
        container_name=CONTAINER_NAME,
        blob_name=blob_name,
        account_key=account_key,
        permission=BlobSasPermissions(read=True),
        expiry=datetime.now(timezone.utc) + timedelta(minutes=minutes),
    )
    return f"{container.get_blob_client(blob_name).url}?{sas}"


def upload_image(file_name: str, file_data: bytes, content_type: str | None = None):
    _, container, _, _ = _clients()
    extension = os.path.splitext(file_name or "")[1].lower()
    if extension not in {".jpg", ".jpeg", ".png", ".webp"}:
        extension = ".jpg"
    blob_name = f"inspections/{uuid.uuid4().hex}{extension}"
    blob = container.get_blob_client(blob_name)
    settings = ContentSettings(
        content_type=content_type or "application/octet-stream"
    )
    blob.upload_blob(file_data, overwrite=False, content_settings=settings)
    return {
        "blob_name": blob_name,
        "image_url": _signed_read_url(blob_name),
    }


def get_image_url(blob_name: str, minutes: int = 60) -> str | None:
    if not blob_name:
        return None
    return _signed_read_url(blob_name, minutes)
