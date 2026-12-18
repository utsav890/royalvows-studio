from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, List
from datetime import datetime
import io
import re

from app.core.database import get_db
from app.models.project import Project
from app.models.event import Event
from app.services.publishing import (
    PublishingService,
    StaticExportService,
    QRCodeService,
)

router = APIRouter()
publishing_service = PublishingService()


class PublishPayload(BaseModel):
    slug: Optional[str] = None
    public_base_url: Optional[str] = None
    use_root_url: Optional[bool] = None
    noindex: Optional[bool] = None
    og_image_url: Optional[str] = None

    @field_validator("public_base_url")
    @classmethod
    def check_base_url(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        trimmed = v.strip().rstrip("/")
        if trimmed and not re.match(r"^https?://", trimmed, re.IGNORECASE):
            raise ValueError("Public hosting URL must start with http:// or https://")
        return trimmed


class PublishStatusResponse(BaseModel):
    project_id: str
    title: str
    template_id: str
    publish_slug: Optional[str] = None
    is_published: bool
    publishing_status: str
    published_version: int
    published_at: Optional[datetime] = None
    last_published_update_at: Optional[datetime] = None
    hosting_provider: str
    public_base_url: Optional[str] = None
    public_url: Optional[str] = None
    local_preview_path: Optional[str] = None
    hosting_configured: bool
    noindex: bool
    og_image_url: Optional[str] = None
    use_root_url: bool


def _get_project_or_404(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def _to_status_response(project: Project) -> PublishStatusResponse:
    local_path = f"/invite/{project.publish_slug}" if project.publish_slug else None
    public_url = (
        f"{project.public_base_url}{local_path}"
        if (project.public_base_url and local_path)
        else None
    )
    # Use use_root_url to determine the actual public URL
    actual_public_url = project.public_base_url if project.use_root_url else public_url
    return PublishStatusResponse(
        project_id=project.id,
        title=project.title,
        template_id=project.template_id,
        publish_slug=project.publish_slug,
        is_published=bool(project.is_published),
        publishing_status=project.publishing_status or "draft",
        published_version=project.published_version or 0,
        published_at=project.published_at,
        last_published_update_at=project.last_published_update_at,
        hosting_provider=project.hosting_provider or "manual_export",
        public_base_url=project.public_base_url,
        public_url=actual_public_url,
        local_preview_path=local_path,
        hosting_configured=bool(actual_public_url),
        noindex=bool(project.noindex),
        og_image_url=project.og_image_url,
        use_root_url=True if project.use_root_url is None else bool(project.use_root_url),
    )


@router.get("/published", response_model=List[PublishStatusResponse])
def list_published_invitations(db: Session = Depends(get_db)):
    projects = (
        db.query(Project)
        .filter(Project.publish_slug.isnot(None))
        .order_by(desc(Project.last_published_update_at), desc(Project.updated_at))
        .all()
    )
    return [_to_status_response(p) for p in projects]


@router.post("/projects/{project_id}/publish")
@router.put("/projects/{project_id}/publish")
def publish_or_update_invitation(
    project_id: str,
    payload: PublishPayload,
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    try:
        res = publishing_service.publish(
            db,
            project,
            requested_slug=payload.slug,
            public_base_url=payload.public_base_url,
            use_root_url=payload.use_root_url,
            noindex=payload.noindex,
            og_image_url=payload.og_image_url,
        )
        if "public_base_url" in payload.model_fields_set and payload.public_base_url is None:
            project.public_base_url = None
            project.hosting_provider = "manual_export"
            project.deployment_id = None
            db.commit()
            db.refresh(project)
            status = _to_status_response(project)
            res["public_base_url"] = status.public_base_url
            res["public_url"] = status.public_url
            res["hosting_provider"] = status.hosting_provider
            res["hosting_configured"] = status.hosting_configured
        return res
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/projects/{project_id}/publish-status", response_model=PublishStatusResponse)
def get_publish_status(project_id: str, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    return _to_status_response(project)


@router.post("/projects/{project_id}/unpublish", response_model=PublishStatusResponse)
def unpublish_invitation(project_id: str, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    project.is_published = False
    project.publishing_status = "unpublished"
    db.commit()
    db.refresh(project)
    return _to_status_response(project)


@router.get("/projects/{project_id}/public-url")
def get_public_url(project_id: str, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    status = _to_status_response(project)
    return {
        "publish_slug": status.publish_slug,
        "public_url": status.public_url,
        "local_preview_path": status.local_preview_path,
        "hosting_configured": status.hosting_configured,
    }


@router.delete("/projects/{project_id}/public-url", response_model=PublishStatusResponse)
def remove_public_url(project_id: str, db: Session = Depends(get_db)):
    project = _get_project_or_404(db, project_id)
    project.public_base_url = None
    project.hosting_provider = "manual_export"
    project.deployment_id = None
    db.commit()
    db.refresh(project)
    return _to_status_response(project)


@router.get("/projects/{project_id}/export")
def export_invitation(
    project_id: str,
    format: str = Query("zip", pattern="^(zip|html)$"),
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    events = (
        db.query(Event)
        .filter(Event.project_id == project.id)
        .order_by(Event.sort_order)
        .all()
    )
    status = _to_status_response(project)
    if format == "html":
        html_doc, _, _, _ = StaticExportService.build_assets(
            project, events, public_url=status.public_url, inline_assets=True
        )
        return Response(
            content=html_doc,
            media_type="text/html; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="index.html"'},
        )

    zip_bytes = StaticExportService.build_zip_bytes(project, events, public_url=status.public_url)
    slug = project.publish_slug or f"invitation-{project.id[:8]}"
    return StreamingResponse(
        io.BytesIO(zip_bytes),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="royalvows-{slug}.zip"'},
    )


@router.get("/projects/{project_id}/qr-code")
def get_qr_code(
    project_id: str,
    format: str = Query("png", pattern="^(png|svg)$"),
    fg: str = Query("#0F4C5C"),
    bg: str = Query("#FFFFFF"),
    size: int = Query(600, ge=256, le=2400),
    frame: bool = Query(False),
    db: Session = Depends(get_db),
):
    project = _get_project_or_404(db, project_id)
    status = _to_status_response(project)
    try:
        target_url = QRCodeService.validate_public_url(status.public_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if format == "svg":
        svg = QRCodeService.generate_svg(target_url, fg=fg, bg=bg, frame=frame)
        return Response(
            content=svg,
            media_type="image/svg+xml",
            headers={"Content-Disposition": f'attachment; filename="qr-{project.publish_slug}.svg"'},
        )

    png_bytes = QRCodeService.generate_png(target_url, fg=fg, bg=bg, size=size, frame=frame)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="qr-{project.publish_slug}.png"'},
    )
