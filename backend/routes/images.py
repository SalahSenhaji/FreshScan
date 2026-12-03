from fastapi import APIRouter, UploadFile, File, HTTPException
from storage import upload_image

router = APIRouter(
    prefix="/api/images",
    tags=["Images"]
)


# Checks and uploads an image.
@router.post("/upload")
async def upload_image_endpoint(file: UploadFile = File(...)):
    try:
        file_data = await file.read()

        if not file_data:
            raise HTTPException(
                status_code=400,
                detail="Empty file"
            )

        image_url = upload_image(
            file.filename,
            file_data
        )

        return {
           "message": "Image uploaded successfully",
    "image_url": image_url,
    "classification": "Good",
    "confidence": 0.92
}
        

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail= str(exc)
        ) 
