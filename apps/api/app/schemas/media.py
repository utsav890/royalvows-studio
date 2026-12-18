from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from app.models.media import MediaType


class MediaBase(BaseModel):
    media_type: MediaType


class MediaCreate(MediaBase):
    project_id: str
    stored_filename: str
    original_filename: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None


class MediaResponse(MediaBase):
    id: str
    project_id: str
    stored_filename: str
    original_filename: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    url: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @property
    def url(self) -> str:
        return f"/storage/uploads/{self.stored_filename}"