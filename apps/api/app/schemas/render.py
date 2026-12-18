from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional
from app.models.render_job import RenderStatus


class RenderJobCreate(BaseModel):
    project_id: str


class RenderJobResponse(BaseModel):
    id: str
    project_id: str
    status: RenderStatus
    progress: int
    output_filename: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)