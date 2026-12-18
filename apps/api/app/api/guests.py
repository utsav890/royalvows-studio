from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, Dict, List
from datetime import datetime, timezone
from urllib.parse import quote
import csv
import io
import json
import re
import time
import uuid

from app.core.database import get_db
from app.models.project import Project
from app.models.event import Event
from app.models.guest import Guest, GuestCategory, InvitationStatus, RSVPStatus
from app.models.rsvp import RSVP
from app.models.message_template import MessageTemplate
from app.models.slug_redirect import SlugRedirect
from app.schemas.guest import (
    GuestCreate,
    GuestUpdate,
    GuestResponse,
    GuestListWithStatsResponse,
    GuestBatchImportRequest,
    InvitationStatusUpdate,
    PrepareInvitationsRequest,
    PrepareInvitationsResult,
    MessageTemplateCreate,
    MessageTemplateResponse,
    MessagePreviewRequest,
    MessagePreviewResponse,
    CSVImportResponse,
    PublishRequest,
    PublishResponse,
    RSVPSubmit,
    RSVPResponse,
    RSVPListResponse,
    RSVPStats,
    PublicInviteResponse,
    normalize_phone,
    sanitize_text,
)

router = APIRouter()

# Lightweight in-memory rate limiter for public RSVP endpoint (IP -> timestamps)
_rsvp_rate_limit: Dict[str, List[float]] = {}
RSVP_WINDOW_SECONDS = 60
RSVP_MAX_REQUESTS = 10


def _check_rate_limit(client_ip: str):
    now = time.monotonic()
    stamps = [t for t in _rsvp_rate_limit.get(client_ip, []) if now - t < RSVP_WINDOW_SECONDS]
    if len(stamps) >= RSVP_MAX_REQUESTS:
        raise HTTPException(status_code=429, detail="Too many RSVP attempts. Please wait a minute and try again.")
    stamps.append(now)
    _rsvp_rate_limit[client_ip] = stamps


def _get_project_or_404(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def compute_rsvp_stats(db: Session, project_id: str) -> RSVPStats:
    guests = db.query(Guest).filter(Guest.project_id == project_id).all()
    rsvps = db.query(RSVP).filter(RSVP.project_id == project_id).all()

    total_invited = len(guests)
    confirmed_guests = sum(1 for g in guests if g.rsvp_status == RSVPStatus.CONFIRMED)
    declined_guests = sum(1 for g in guests if g.rsvp_status == RSVPStatus.DECLINED)
    pending_responses = sum(1 for g in guests if g.rsvp_status == RSVPStatus.PENDING)

    # Latest RSVP attendee_count per guest, plus any open RSVPs without guest_id
    latest_by_guest: Dict[str, RSVP] = {}
    open_rsvps: List[RSVP] = []
    for r in sorted(rsvps, key=lambda x: x.created_at or 0):
        if r.guest_id:
            latest_by_guest[r.guest_id] = r
        else:
            open_rsvps.append(r)

    expected_from_guests = sum(
        r.attendee_count for r in latest_by_guest.values() if r.response == "yes"
    )
    # Count confirmed guests who haven't an RSVP record as 1 attendee
    confirmed_without_rsvp = sum(
        1
        for g in guests
        if g.rsvp_status == RSVPStatus.CONFIRMED and g.id not in latest_by_guest
    )
    expected_from_open = sum(r.attendee_count for r in open_rsvps if r.response == "yes")

    return RSVPStats(
        total_invited=total_invited,
        confirmed_guests=confirmed_guests,
        declined_guests=declined_guests,
        pending_responses=pending_responses,
        total_expected_attendees=expected_from_guests + confirmed_without_rsvp + expected_from_open,
    )


# ---------------------------------------------------------------------------
# Guest Management Endpoints
# ---------------------------------------------------------------------------

@router.get("/projects/{project_id}/guests", response_model=GuestListWithStatsResponse)
def list_guests(
    project_id: str,
    search: Optional[str] = Query(None),
    category: Optional[GuestCategory] = Query(None),
    group_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    _get_project_or_404(db, project_id)
    query = db.query(Guest).filter(Guest.project_id == project_id)

    if category:
        query = query.filter(Guest.category == category)
    if group_name:
        query = query.filter(Guest.group_name == group_name)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter((Guest.name.ilike(term)) | (Guest.phone_number.ilike(term)))

    guests = query.order_by(desc(Guest.created_at)).all()
    stats = compute_rsvp_stats(db, project_id)
    return GuestListWithStatsResponse(
        items=[GuestResponse.model_validate(g) for g in guests],
        stats=stats,
    )


@router.post("/projects/{project_id}/guests", response_model=GuestResponse, status_code=201)
def create_guest(project_id: str, payload: GuestCreate, db: Session = Depends(get_db)):
    _get_project_or_404(db, project_id)

    existing = (
        db.query(Guest)
        .filter(Guest.project_id == project_id, Guest.phone_number == payload.phone_number)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"A guest with phone number +{payload.phone_number} already exists in this project.",
        )

    guest = Guest(
        project_id=project_id,
        name=payload.name,
        phone_number=payload.phone_number,
        category=payload.category,
        group_name=payload.group_name,
        personalized_greeting=payload.personalized_greeting,
        invitation_status=payload.invitation_status,
    )
    db.add(guest)
    db.commit()
    db.refresh(guest)
    return GuestResponse.model_validate(guest)


@router.get("/projects/{project_id}/guests/export")
def export_guests_csv(project_id: str, db: Session = Depends(get_db)):
    _get_project_or_404(db, project_id)
    guests = db.query(Guest).filter(Guest.project_id == project_id).order_by(Guest.name).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["name", "phone_number", "category", "group_name", "personalized_greeting", "invitation_status", "rsvp_status"])
    for g in guests:
        writer.writerow([
            g.name,
            g.phone_number,
            g.category.value,
            g.group_name or "",
            g.personalized_greeting or "",
            g.invitation_status.value,
            g.rsvp_status.value,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="guests-{project_id[:8]}.csv"'},
    )


@router.post("/projects/{project_id}/guests/import", response_model=CSVImportResponse)
def import_guests_batch(
    project_id: str,
    payload: GuestBatchImportRequest,
    db: Session = Depends(get_db),
):
    _get_project_or_404(db, project_id)
    existing_phones = {
        row[0]
        for row in db.query(Guest.phone_number).filter(Guest.project_id == project_id).all()
    }
    imported = 0
    skipped = 0
    for item in payload.guests:
        if item.phone_number in existing_phones:
            skipped += 1
            continue
        db.add(
            Guest(
                project_id=project_id,
                name=item.name,
                phone_number=item.phone_number,
                category=item.category,
                group_name=item.group_name,
                personalized_greeting=item.personalized_greeting,
                invitation_status=InvitationStatus.READY_TO_SEND,
            )
        )
        existing_phones.add(item.phone_number)
        imported += 1
    db.commit()
    return CSVImportResponse(imported=imported, skipped_duplicates=skipped, errors=[])


@router.get("/projects/{project_id}/guests/{guest_id}", response_model=GuestResponse)
def get_guest(project_id: str, guest_id: str, db: Session = Depends(get_db)):
    guest = (
        db.query(Guest)
        .filter(Guest.id == guest_id, Guest.project_id == project_id)
        .first()
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    return GuestResponse.model_validate(guest)


@router.post("/projects/{project_id}/guests/{guest_id}/revoke-token", response_model=GuestResponse)
def revoke_guest_token(project_id: str, guest_id: str, db: Session = Depends(get_db)):
    guest = (
        db.query(Guest)
        .filter(Guest.id == guest_id, Guest.project_id == project_id)
        .first()
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    guest.rsvp_token = uuid.uuid4().hex
    db.commit()
    db.refresh(guest)
    return GuestResponse.model_validate(guest)


@router.put("/projects/{project_id}/guests/{guest_id}/invitation-status", response_model=GuestResponse)
def update_guest_invitation_status(
    project_id: str,
    guest_id: str,
    payload: InvitationStatusUpdate,
    db: Session = Depends(get_db),
):
    guest = (
        db.query(Guest)
        .filter(Guest.id == guest_id, Guest.project_id == project_id)
        .first()
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    guest.invitation_status = payload.invitation_status
    if payload.invitation_status == InvitationStatus.MARKED_SENT:
        guest.sent_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(guest)
    return GuestResponse.model_validate(guest)


@router.put("/projects/{project_id}/guests/{guest_id}", response_model=GuestResponse)
def update_guest(
    project_id: str,
    guest_id: str,
    payload: GuestUpdate,
    db: Session = Depends(get_db),
):
    guest = (
        db.query(Guest)
        .filter(Guest.id == guest_id, Guest.project_id == project_id)
        .first()
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "phone_number" in update_data and update_data["phone_number"] != guest.phone_number:
        dup = (
            db.query(Guest)
            .filter(
                Guest.project_id == project_id,
                Guest.phone_number == update_data["phone_number"],
                Guest.id != guest_id,
            )
            .first()
        )
        if dup:
            raise HTTPException(
                status_code=409,
                detail=f"Another guest already uses phone number +{update_data['phone_number']}.",
            )

    for k, v in update_data.items():
        setattr(guest, k, v)

    db.commit()
    db.refresh(guest)
    return GuestResponse.model_validate(guest)


@router.delete("/projects/{project_id}/guests/{guest_id}", status_code=204)
def delete_guest(project_id: str, guest_id: str, db: Session = Depends(get_db)):
    guest = (
        db.query(Guest)
        .filter(Guest.id == guest_id, Guest.project_id == project_id)
        .first()
    )
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    db.delete(guest)
    db.commit()


@router.post("/projects/{project_id}/guests/import-csv", response_model=CSVImportResponse)
async def import_guests_csv(
    project_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    _get_project_or_404(db, project_id)

    raw_bytes = await file.read()
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw_bytes.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV file is empty or missing headers")

    existing_phones = {
        row[0]
        for row in db.query(Guest.phone_number).filter(Guest.project_id == project_id).all()
    }

    imported = 0
    skipped = 0
    errors: List[str] = []

    category_map = {c.value.lower(): c for c in GuestCategory}

    for row_idx, row in enumerate(reader, start=2):
        normalized_row = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        name = sanitize_text(normalized_row.get("name") or normalized_row.get("guest_name")) or ""
        raw_phone = normalized_row.get("phone_number") or normalized_row.get("phone") or normalized_row.get("whatsapp") or ""

        if not name or not raw_phone:
            errors.append(f"Row {row_idx}: missing name or phone_number")
            continue

        try:
            phone = normalize_phone(raw_phone)
        except ValueError as exc:
            errors.append(f"Row {row_idx} ({name}): {exc}")
            continue

        if phone in existing_phones:
            skipped += 1
            continue

        raw_cat = (normalized_row.get("category") or "family").lower()
        category = category_map.get(raw_cat, GuestCategory.OTHER)
        group_name = sanitize_text(normalized_row.get("group_name") or normalized_row.get("group"))
        greeting = sanitize_text(normalized_row.get("personalized_greeting") or normalized_row.get("greeting"))

        guest = Guest(
            project_id=project_id,
            name=name[:255],
            phone_number=phone,
            category=category,
            group_name=group_name,
            personalized_greeting=greeting,
            invitation_status=InvitationStatus.READY_TO_SEND,
        )
        db.add(guest)
        existing_phones.add(phone)
        imported += 1

    db.commit()
    return CSVImportResponse(imported=imported, skipped_duplicates=skipped, errors=errors[:20])


# ---------------------------------------------------------------------------
# Message Studio & Invitation Preparation
# ---------------------------------------------------------------------------

def _render_invitation_link(project: Project, guest: Optional[Guest], base_url: Optional[str] = None) -> str:
    slug = project.publish_slug or "preview"
    path = f"/invite/{slug}"
    root = (base_url or project.public_base_url or "").strip().rstrip("/")
    full = f"{root}{path}" if root else path
    if guest and guest.rsvp_token:
        return f"{full}?t={guest.rsvp_token}"
    return full


def _render_message_text(project: Project, guest: Optional[Guest], template_body: str, link: str) -> str:
    greeting = f"{guest.personalized_greeting}\n\n" if (guest and guest.personalized_greeting) else ""
    family = f"{project.bride_name or 'Bride'} & {project.groom_name or 'Groom'}'s Families"
    rendered = (
        template_body.replace("{{guest_name}}", guest.name if guest else "Guest")
        .replace("{guest_name}", guest.name if guest else "Guest")
        .replace("{{bride_name}}", project.bride_name or "Bride")
        .replace("{bride_name}", project.bride_name or "Bride")
        .replace("{{groom_name}}", project.groom_name or "Groom")
        .replace("{groom_name}", project.groom_name or "Groom")
        .replace("{{wedding_date}}", project.wedding_date or "Date TBD")
        .replace("{wedding_date}", project.wedding_date or "Date TBD")
        .replace("{{venue}}", project.venue_name or "Venue TBD")
        .replace("{venue}", project.venue_name or "Venue TBD")
        .replace("{{family_name}}", family)
        .replace("{{invitation_link}}", link)
        .replace("{invite_url}", link)
    )
    return greeting + rendered


@router.get("/projects/{project_id}/messages", response_model=List[MessageTemplateResponse])
def list_message_templates(project_id: str, db: Session = Depends(get_db)):
    _get_project_or_404(db, project_id)
    items = (
        db.query(MessageTemplate)
        .filter(MessageTemplate.project_id == project_id)
        .order_by(desc(MessageTemplate.created_at))
        .all()
    )
    return [MessageTemplateResponse.model_validate(m) for m in items]


@router.post("/projects/{project_id}/messages", response_model=MessageTemplateResponse, status_code=201)
def save_message_template(
    project_id: str,
    payload: MessageTemplateCreate,
    db: Session = Depends(get_db),
):
    _get_project_or_404(db, project_id)
    if payload.is_default:
        db.query(MessageTemplate).filter(MessageTemplate.project_id == project_id).update({"is_default": False})
    tpl = MessageTemplate(
        project_id=project_id,
        name=payload.name,
        language=payload.language,
        message_body=payload.message_body,
        is_default=payload.is_default,
    )
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return MessageTemplateResponse.model_validate(tpl)


@router.post("/projects/{project_id}/messages/preview", response_model=MessagePreviewResponse)
def preview_message(
    project_id: str,
    payload: MessagePreviewRequest,
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    guest = None
    if payload.guest_id:
        guest = (
            db.query(Guest)
            .filter(Guest.id == payload.guest_id, Guest.project_id == project_id)
            .first()
        )
    link = _render_invitation_link(project, guest, payload.base_url)
    rendered = _render_message_text(project, guest, payload.message_body, link)
    wa_url = None
    if guest:
        digits = re.sub(r"[^\d]", "", guest.phone_number)
        wa_url = f"https://wa.me/{digits}?text={quote(rendered)}"
    return MessagePreviewResponse(rendered_message=rendered, whatsapp_url=wa_url, invitation_link=link)


@router.post("/projects/{project_id}/invitations/prepare", response_model=PrepareInvitationsResult)
def prepare_invitations(
    project_id: str,
    payload: PrepareInvitationsRequest,
    db: Session = Depends(get_db),
):
    _get_project_or_404(db, project_id)
    prepared_ids: List[str] = []
    failed: List[Dict[str, str]] = []
    for gid in payload.guest_ids:
        guest = db.query(Guest).filter(Guest.id == gid, Guest.project_id == project_id).first()
        if not guest:
            failed.append({"id": gid, "reason": "Guest not found"})
            continue
        try:
            normalize_phone(guest.phone_number)
            guest.invitation_status = InvitationStatus.READY_TO_SEND
            prepared_ids.append(guest.id)
        except ValueError as exc:
            guest.invitation_status = InvitationStatus.FAILED_TO_PREPARE
            failed.append({"id": guest.id, "reason": str(exc)})
    db.commit()
    return PrepareInvitationsResult(prepared_ids=prepared_ids, failed=failed)


# ---------------------------------------------------------------------------
# RSVP Dashboard & Public Guest Endpoints
# ---------------------------------------------------------------------------

@router.get("/projects/{project_id}/rsvps", response_model=RSVPListResponse)
def list_rsvps(project_id: str, db: Session = Depends(get_db)):
    _get_project_or_404(db, project_id)
    rsvps = (
        db.query(RSVP)
        .filter(RSVP.project_id == project_id)
        .order_by(desc(RSVP.created_at))
        .all()
    )
    stats = compute_rsvp_stats(db, project_id)
    return RSVPListResponse(
        items=[RSVPResponse.model_validate(r) for r in rsvps],
        stats=stats,
    )


@router.get("/public/invites/{slug}", response_model=PublicInviteResponse)
def get_public_invite(
    slug: str,
    t: Optional[str] = Query(None, description="Optional guest RSVP token"),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.publish_slug == slug, Project.is_published.is_(True))
        .first()
    )
    if not project:
        redir = db.query(SlugRedirect).filter(SlugRedirect.old_slug == slug).first()
        if redir:
            project = (
                db.query(Project)
                .filter(Project.publish_slug == redir.new_slug, Project.is_published.is_(True))
                .first()
            )
    if not project:
        raise HTTPException(status_code=404, detail="Published wedding invitation not found")

    events = (
        db.query(Event)
        .filter(Event.project_id == project.id)
        .order_by(Event.sort_order)
        .all()
    )

    guest = None
    if t:
        guest = (
            db.query(Guest)
            .filter(Guest.project_id == project.id, Guest.rsvp_token == t)
            .first()
        )

    def _parse_json(raw: Optional[str]):
        if not raw:
            return None
        try:
            return json.loads(raw)
        except Exception:
            return None

    return PublicInviteResponse(
        project={
            "id": project.id,
            "title": project.title,
            "template_id": project.template_id,
            "language": project.language,
            "bride_name": project.bride_name,
            "groom_name": project.groom_name,
            "wedding_date": project.wedding_date,
            "wedding_time": project.wedding_time,
            "venue_name": project.venue_name,
            "venue_address": project.venue_address,
            "invitation_message": project.invitation_message,
            "theme_config": _parse_json(project.theme_config),
            "content_config": _parse_json(project.content_config),
            "publish_slug": project.publish_slug,
        },
        events=[
            {
                "id": e.id,
                "name": e.name,
                "event_date": e.event_date,
                "event_time": e.event_time,
                "venue": e.venue,
                "description": e.description,
                "sort_order": e.sort_order,
            }
            for e in events
        ],
        guest_name=guest.name if guest else None,
        personalized_greeting=guest.personalized_greeting if guest else None,
        rsvp_status=guest.rsvp_status.value if guest else None,
    )


@router.post("/public/invites/{slug}/rsvp", response_model=RSVPResponse, status_code=201)
def submit_public_rsvp(
    slug: str,
    payload: RSVPSubmit,
    request: Request,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)

    project = (
        db.query(Project)
        .filter(Project.publish_slug == slug, Project.is_published.is_(True))
        .first()
    )
    if not project:
        redir = db.query(SlugRedirect).filter(SlugRedirect.old_slug == slug).first()
        if redir:
            project = (
                db.query(Project)
                .filter(Project.publish_slug == redir.new_slug, Project.is_published.is_(True))
                .first()
            )
    if not project:
        raise HTTPException(status_code=404, detail="Published wedding invitation not found")

    guest = None
    if payload.token:
        guest = (
            db.query(Guest)
            .filter(Guest.project_id == project.id, Guest.rsvp_token == payload.token)
            .first()
        )

    if guest:
        guest.rsvp_status = (
            RSVPStatus.CONFIRMED if payload.response == "yes" else RSVPStatus.DECLINED
        )

    rsvp = RSVP(
        project_id=project.id,
        guest_id=guest.id if guest else None,
        guest_name=payload.guest_name,
        response=payload.response,
        attendee_count=payload.attendee_count if payload.response == "yes" else 0,
        message=payload.message,
    )
    db.add(rsvp)
    db.commit()
    db.refresh(rsvp)
    return RSVPResponse.model_validate(rsvp)
