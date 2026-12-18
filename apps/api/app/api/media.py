from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
import os
import uuid
import shutil
from datetime import datetime

from app.core.database import get_db
from app.core.config import settings
from app.models.project import Project
from app.models.media import Media, MediaType
from app.schemas.media import MediaResponse

router = APIRouter()


def get_project_or_404(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def validate_image_file(file: UploadFile) -> None:
    if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid image type. Allowed: {settings.ALLOWED_IMAGE_TYPES}")
    # Note: file size validation would need to read the file


def validate_audio_file(file: UploadFile) -> None:
    if file.content_type not in settings.ALLOWED_AUDIO_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid audio type. Allowed: {settings.ALLOWED_AUDIO_TYPES}")


def generate_safe_filename(original_filename: str) -> str:
    ext = os.path.splitext(original_filename)[1].lower()
    safe_name = f"{uuid.uuid4().hex}{ext}"
    return safe_name


@router.post("/projects/{project_id}/media", response_model=MediaResponse)
async def upload_media(
    project_id: str,
    file: UploadFile = File(...),
    media_type: str = Form(...),
    db: Session = Depends(get_db),
):
    project = get_project_or_404(db, project_id)
    
    try:
        media_type_enum = MediaType(media_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid media type: {media_type}")
    
    # Validate file type
    if media_type_enum == MediaType.MUSIC:
        validate_audio_file(file)
    else:
        validate_image_file(file)
    
    # Generate safe filename
    stored_filename = generate_safe_filename(file.filename or "unknown")
    
    # Determine storage directory
    if media_type_enum == MediaType.MUSIC:
        storage_dir = settings.STORAGE_MUSIC_DIR
    else:
        storage_dir = os.path.join(settings.STORAGE_UPLOADS_DIR, project_id)
    
    os.makedirs(storage_dir, exist_ok=True)
    file_path = os.path.join(storage_dir, stored_filename)
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Get file size
    file_size = os.path.getsize(file_path)
    
    # Create media record
    media = Media(
        project_id=project_id,
        media_type=media_type_enum,
        stored_filename=stored_filename,
        original_filename=file.filename or "unknown",
        file_size=str(file_size),
        mime_type=file.content_type,
    )
    db.add(media)
    db.commit()
    db.refresh(media)
    
    return MediaResponse.model_validate(media)


@router.get("/projects/{project_id}/media", response_model=List[MediaResponse])
def get_project_media(project_id: str, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    media_list = db.query(Media).filter(Media.project_id == project_id).all()
    return [MediaResponse.model_validate(m) for m in media_list]


@router.delete("/projects/{project_id}/media/{media_id}", status_code=204)
def delete_media(project_id: str, media_id: str, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    media = db.query(Media).filter(Media.id == media_id, Media.project_id == project_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    
    # Delete file
    if media.media_type == MediaType.MUSIC:
        file_path = os.path.join(settings.STORAGE_MUSIC_DIR, media.stored_filename)
    else:
        file_path = os.path.join(settings.STORAGE_UPLOADS_DIR, project_id, media.stored_filename)
    
    if os.path.exists(file_path):
        os.remove(file_path)
    
    db.delete(media)
    db.commit()