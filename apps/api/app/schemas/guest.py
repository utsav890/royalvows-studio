from pydantic import BaseModel, ConfigDict, field_validator
from datetime import datetime
from typing import Optional, List, Dict, Any
import re
import html

from app.models.guest import GuestCategory, InvitationStatus, RSVPStatus


def sanitize_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = re.sub(r"<[^>]*>", "", value).strip()
    return html.unescape(cleaned)


def normalize_phone(phone: str) -> str:
    digits = re.sub(r"[^\d]", "", phone or "")
    if len(digits) < 8 or len(digits) > 15:
        raise ValueError("Phone number must contain 8 to 15 digits including country code (e.g. +919876543210)")
    return f"+{digits}"


class GuestBase(BaseModel):
    name: str
    phone_number: str
    category: GuestCategory = GuestCategory.FAMILY
    group_name: Optional[str] = None
    personalized_greeting: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = sanitize_text(v) or ""
        if len(cleaned) < 1:
            raise ValueError("Guest name is required")
        return cleaned[:255]

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return normalize_phone(v)

    @field_validator("group_name", "personalized_greeting")
    @classmethod
    def validate_optional_text(cls, v: Optional[str]) -> Optional[str]:
        return sanitize_text(v)


class GuestCreate(GuestBase):
    invitation_status: InvitationStatus = InvitationStatus.NOT_PREPARED


class GuestUpdate(BaseModel):
    name: Optional[str] = None
    phone_number: Optional[str] = None
    category: Optional[GuestCategory] = None
    group_name: Optional[str] = None
    personalized_greeting: Optional[str] = None
    invitation_status: Optional[InvitationStatus] = None
    rsvp_status: Optional[RSVPStatus] = None

    @field_validator("name", "group_name", "personalized_greeting")
    @classmethod
    def clean_opt(cls, v: Optional[str]) -> Optional[str]:
        return sanitize_text(v)

    @field_validator("phone_number")
    @classmethod
    def clean_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return normalize_phone(v)


class GuestResponse(BaseModel):
    id: str
    project_id: str
    name: str
    phone_number: str
    category: GuestCategory
    group_name: Optional[str] = None
    personalized_greeting: Optional[str] = None
    invitation_status: InvitationStatus
    rsvp_status: RSVPStatus
    rsvp_token: str
    sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class GuestBatchImportRequest(BaseModel):
    guests: List[GuestCreate]


class InvitationStatusUpdate(BaseModel):
    invitation_status: InvitationStatus


class PrepareInvitationsRequest(BaseModel):
    guest_ids: List[str]
    base_url: Optional[str] = None


class PrepareInvitationsResult(BaseModel):
    prepared_ids: List[str]
    failed: List[Dict[str, str]]


class MessageTemplateCreate(BaseModel):
    name: str = "Custom Message"
    language: str = "english"
    message_body: str
    is_default: bool = False


class MessageTemplateResponse(BaseModel):
    id: str
    project_id: str
    name: str
    language: str
    message_body: str
    is_default: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MessagePreviewRequest(BaseModel):
    guest_id: Optional[str] = None
    message_body: str
    base_url: Optional[str] = None


class MessagePreviewResponse(BaseModel):
    rendered_message: str
    whatsapp_url: Optional[str] = None
    invitation_link: str


class RSVPStats(BaseModel):
    total_invited: int
    confirmed_guests: int
    declined_guests: int
    pending_responses: int
    total_expected_attendees: int


class GuestListWithStatsResponse(BaseModel):
    items: List[GuestResponse]
    stats: RSVPStats


class CSVImportResponse(BaseModel):
    imported: int
    skipped_duplicates: int
    errors: List[str]


class PublishRequest(BaseModel):
    public_base_url: Optional[str] = None

    @field_validator("public_base_url")
    @classmethod
    def clean_base_url(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        trimmed = v.strip().rstrip("/")
        if trimmed and not re.match(r"^https?://", trimmed, re.IGNORECASE):
            raise ValueError("Public hosting URL must start with http:// or https://")
        return trimmed


class PublishResponse(BaseModel):
    project_id: str
    publish_slug: str
    is_published: bool
    public_base_url: Optional[str] = None
    public_url: Optional[str] = None
    local_preview_path: str
    hosting_configured: bool


class RSVPSubmit(BaseModel):
    guest_name: str
    response: str  # "yes" | "no"
    attendee_count: int = 1
    message: Optional[str] = None
    token: Optional[str] = None

    @field_validator("guest_name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = sanitize_text(v) or ""
        if len(cleaned) < 2:
            raise ValueError("Please enter your full name")
        return cleaned[:255]

    @field_validator("response")
    @classmethod
    def clean_resp(cls, v: str) -> str:
        val = (v or "").strip().lower()
        if val not in ("yes", "no"):
            raise ValueError("Response must be 'yes' or 'no'")
        return val

    @field_validator("attendee_count")
    @classmethod
    def clean_count(cls, v: int) -> int:
        if v < 1 or v > 20:
            raise ValueError("Attendee count must be between 1 and 20")
        return v

    @field_validator("message")
    @classmethod
    def clean_msg(cls, v: Optional[str]) -> Optional[str]:
        cleaned = sanitize_text(v)
        return cleaned[:1000] if cleaned else None


class RSVPResponse(BaseModel):
    id: str
    project_id: str
    guest_id: Optional[str] = None
    guest_name: str
    response: str
    attendee_count: int
    message: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RSVPListResponse(BaseModel):
    items: List[RSVPResponse]
    stats: RSVPStats


class PublicInviteResponse(BaseModel):
    project: Dict[str, Any]
    events: List[Dict[str, Any]]
    guest_name: Optional[str] = None
    personalized_greeting: Optional[str] = None
    rsvp_status: Optional[str] = None
