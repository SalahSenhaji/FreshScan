from fastapi import APIRouter, File, HTTPException, UploadFile, Query
from storage import upload_image, get_image_url

router = APIRouter(prefix="/api/images", tags=["Images"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024


@router.post("/upload")
async def upload_image_endpoint(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Only JPG, PNG and WEBP images are supported.")
    file_data = await file.read()
    if not file_data:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(file_data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 10 MB or smaller.")
    try:
        stored = upload_image(file.filename or "inspection.jpg", file_data, file.content_type)
        return {
            "message": "Image uploaded successfully",
            "blob_name": stored["blob_name"],
            "image_url": stored["image_url"],
        }
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Image upload failed.") from exc


@router.get("/access")
def get_image_access_url(blob_name: str = Query(min_length=1)):
    try:
        url = get_image_url(blob_name)
        if not url:
            raise HTTPException(status_code=404, detail="Image not found")
        return {"image_url": url, "expires_in_minutes": 60}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=404, detail="Image not found") from exc
