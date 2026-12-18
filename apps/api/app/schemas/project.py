from pydantic import BaseModel, ConfigDict, field_validator
from datetime import datetime
from typing import Optional, Dict, Any
import json
from app.models.project import ProjectStatus, ProjectType


class ProjectBase(BaseModel):
    title: str
    template_id: str = "royal-burgundy"
    language: str = "bilingual"
    project_type: ProjectType = ProjectType.WEBSITE


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    template_id: Optional[str] = None
    language: Optional[str] = None
    project_type: Optional[ProjectType] = None
    bride_name: Optional[str] = None
    groom_name: Optional[str] = None
    wedding_date: Optional[str] = None
    wedding_time: Optional[str] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    invitation_message: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = None
    content_config: Optional[Dict[str, Any]] = None
    public_base_url: Optional[str] = None
    status: Optional[ProjectStatus] = None


class ProjectResponse(ProjectBase):
    id: str
    bride_name: Optional[str] = None
    groom_name: Optional[str] = None
    wedding_date: Optional[str] = None
    wedding_time: Optional[str] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    invitation_message: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = None
    content_config: Optional[Dict[str, Any]] = None
    publish_slug: Optional[str] = None
    is_published: bool = False
    public_base_url: Optional[str] = None
    publishing_status: str = "draft"
    published_version: int = 0
    published_at: Optional[datetime] = None
    last_published_update_at: Optional[datetime] = None
    hosting_provider: str = "manual_export"
    deployment_id: Optional[str] = None
    noindex: bool = False
    og_image_url: Optional[str] = None
    use_root_url: bool = True
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_validator("theme_config", "content_config", mode="before")
    @classmethod
    def parse_json_field(cls, value: Any) -> Optional[Dict[str, Any]]:
        if value is None or isinstance(value, dict):
            return value
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                return parsed if isinstance(parsed, dict) else None
            except Exception:
                return None
        return None


class ProjectListResponse(BaseModel):
    items: list[ProjectResponse]
    total: int
    page: int
    page_size: int