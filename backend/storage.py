import os
from azure.storage.blob import BlobServiceClient

connection_string = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
container_name = "freshscan-images"

blob_service_client = BlobServiceClient.from_connection_string(
    connection_string
)

container_client = blob_service_client.get_container_client(
    container_name
)
# Uploads an image to Azure and returns its address.
def upload_image(file_name: str, file_data: bytes):
    blob_client = container_client.get_blob_client(file_name)

    blob_client.upload_blob(
        file_data,
        overwrite=True
    )

    return blob_client.url
