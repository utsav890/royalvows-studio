from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class EventBase(BaseModel):
    name: str
    event_date: str
    event_time: str
    venue: str
    sort_order: int = 0


class EventCreate(EventBase):
    project_id: str


class EventUpdate(BaseModel):
    name: Optional[str] = None
    event_date: Optional[str] = None
    event_time: Optional[str] = None
    venue: Optional[str] = None
    sort_order: Optional[int] = None
    media_id: Optional[str] = None


class EventResponse(EventBase):
    id: str
    project_id: str
    media_id: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)