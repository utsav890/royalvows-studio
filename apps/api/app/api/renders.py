from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import subprocess
import shutil
import os
import json
import re
import time

from app.core.database import get_db
from app.core.config import settings
from app.models.project import Project
from app.models.media import Media, MediaType
from app.models.event import Event
from app.models.render_job import RenderJob, RenderStatus
from app.schemas.render import RenderJobCreate, RenderJobResponse

router = APIRouter()


def get_project_or_404(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def get_render_job_or_404(db: Session, job_id: str) -> RenderJob:
    job = db.query(RenderJob).filter(RenderJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Render job not found")
    return job


def prepare_render_input(project: Project, db: Session) -> dict:
    """Prepare the input data for Remotion rendering."""
    # Get media
    media_list = db.query(Media).filter(Media.project_id == project.id).all()
    media_map = {m.media_type.value: m for m in media_list}
    
    # Get events
    events = db.query(Event).filter(Event.project_id == project.id).order_by(Event.sort_order).all()
    
    couple_media = media_map.get("couple")
    bride_media = media_map.get("bride")
    groom_media = media_map.get("groom")
    music_media = media_map.get("music")
    base_upload_url = "http://127.0.0.1:13801/storage/uploads"
    base_music_url = "http://127.0.0.1:13801/storage/music"

    return {
        "weddingData": {
            "project": {
                "id": project.id,
                "title": project.title,
                "template_id": project.template_id,
                "language": project.language,
                "bride_name": project.bride_name or "Bride",
                "groom_name": project.groom_name or "Groom",
                "wedding_date": project.wedding_date or "2026-12-25",
                "wedding_time": project.wedding_time or "18:30",
                "venue_name": project.venue_name or "The Grand Palace",
                "venue_address": project.venue_address or "",
                "invitation_message": project.invitation_message or "We warmly invite you to celebrate with us.",
            },
            "media": {
                "couple": f"{base_upload_url}/{couple_media.stored_filename}" if couple_media else None,
                "bride": f"{base_upload_url}/{bride_media.stored_filename}" if bride_media else None,
                "groom": f"{base_upload_url}/{groom_media.stored_filename}" if groom_media else None,
                "music": f"{base_music_url}/{music_media.stored_filename}" if music_media else None,
            },
            "events": [
                {
                    "name": e.name,
                    "event_date": e.event_date,
                    "event_time": e.event_time,
                    "venue": e.venue,
                }
                for e in events
            ],
            "config": {
                "width": settings.VIDEO_WIDTH,
                "height": settings.VIDEO_HEIGHT,
                "fps": settings.VIDEO_FPS,
                "duration_frames": settings.VIDEO_DURATION_FRAMES,
            },
        }
    }


def render_video_background(job_id: str, project_id: str, prev_status: str = "draft"):
    """Background task to render video using Remotion CLI."""
    from app.core.database import SessionLocal
    db = SessionLocal()
    job = None
    project = None
    
    try:
        job = db.query(RenderJob).filter(RenderJob.id == job_id).first()
        if not job:
            return
        
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            job.status = RenderStatus.FAILED
            job.error_message = "Project not found"
            db.commit()
            return
        
        # Update status to preparing
        job.status = RenderStatus.PREPARING
        job.progress = 10
        db.commit()
        
        # Prepare render input
        render_input = prepare_render_input(project, db)
        
        # Write input to temp file (absolute paths because cwd is video-engine)
        os.makedirs(settings.STORAGE_TEMP_DIR, exist_ok=True)
        os.makedirs(settings.STORAGE_RENDERS_DIR, exist_ok=True)
        input_file = os.path.abspath(os.path.join(settings.STORAGE_TEMP_DIR, f"render-input-{job_id}.json"))
        with open(input_file, "w", encoding="utf-8") as f:
            json.dump(render_input, f)
        
        job.status = RenderStatus.RENDERING
        job.progress = 30
        db.commit()
        
        # Output file
        output_filename = f"render-{job_id}.mp4"
        output_path = os.path.abspath(os.path.join(settings.STORAGE_RENDERS_DIR, output_filename))
        
        # Run Remotion render command
        bundle_path = os.path.abspath(settings.REMOTION_BUNDLE_PATH)
        video_engine_dir = os.path.abspath(os.path.join(os.path.dirname(bundle_path)))
        
        if not os.path.exists(bundle_path):
            job.status = RenderStatus.FAILED
            job.error_message = f"Remotion bundle not found at {bundle_path}. Run 'npm run build:video-engine' first."
            project.status = prev_status
            db.commit()
            return
        
        npx_bin = shutil.which("npx.cmd") or shutil.which("npx")
        if not npx_bin:
            job.status = RenderStatus.FAILED
            job.error_message = "npx executable not found in PATH"
            project.status = prev_status
            db.commit()
            return
        
        job.progress = 25
        db.commit()
        
        # Run remotion render on non-colliding port 13901 and stream progress
        cmd = [
            npx_bin, "remotion", "render",
            bundle_path,
            settings.REMOTION_COMPOSITION_ID,
            output_path,
            "--props", input_file,
            "--concurrency", "4",
            "--port", "13901",
        ]
        
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            cwd=video_engine_dir,
        )
        
        output_lines: List[str] = []
        last_progress = 25
        last_commit = time.monotonic()
        start_time = time.monotonic()
        rendered_re = re.compile(r"Rendered\s+(\d+)/(\d+)")
        stitched_re = re.compile(r"Stitched\s+(\d+)/(\d+)")
        
        assert proc.stdout is not None
        for line in proc.stdout:
            output_lines.append(line)
            if time.monotonic() - start_time > 600:
                proc.kill()
                raise subprocess.TimeoutExpired(cmd, 600)
            
            new_progress = None
            new_status = None
            m_render = rendered_re.search(line)
            m_stitch = stitched_re.search(line)
            if m_render:
                cur, total = int(m_render.group(1)), max(1, int(m_render.group(2)))
                new_progress = 25 + int((cur / total) * 60)  # 25% -> 85%
                new_status = RenderStatus.RENDERING
            elif m_stitch:
                cur, total = int(m_stitch.group(1)), max(1, int(m_stitch.group(2)))
                new_progress = 85 + int((cur / total) * 13)  # 85% -> 98%
                new_status = RenderStatus.ENCODING
            
            if new_progress is not None and (new_progress - last_progress >= 2 or new_status != job.status or time.monotonic() - last_commit >= 2.0):
                job.status = new_status
                job.progress = min(98, max(last_progress, new_progress))
                last_progress = job.progress
                last_commit = time.monotonic()
                db.commit()
        
        returncode = proc.wait(timeout=30)
        
        if returncode != 0:
            job.status = RenderStatus.FAILED
            tail = "".join(output_lines[-20:])
            job.error_message = f"Render failed: {tail}"
            project.status = prev_status
            db.commit()
            return
        
        job.status = RenderStatus.ENCODING
        job.progress = 90
        db.commit()
        
        # Verify output exists
        if not os.path.exists(output_path):
            job.status = RenderStatus.FAILED
            job.error_message = "Render completed but output file not found"
            project.status = prev_status
            db.commit()
            return
        
        # Success
        job.status = RenderStatus.COMPLETED
        job.progress = 100
        job.output_filename = output_filename
        job.completed_at = datetime.utcnow()
        project.status = "completed"
        db.commit()
        
        # Cleanup temp file
        if os.path.exists(input_file):
            os.remove(input_file)
        
    except subprocess.TimeoutExpired:
        if job:
            job.status = RenderStatus.FAILED
            job.error_message = "Render timed out (10 minutes)"
        if project:
            project.status = prev_status
        db.commit()
    except Exception as e:
        if job:
            job.status = RenderStatus.FAILED
            job.error_message = f"Render error: {str(e)}"
        if project:
            project.status = prev_status
        db.commit()
    finally:
        db.close()


@router.post("/renders", response_model=RenderJobResponse, status_code=201)
def start_render(
    render_data: RenderJobCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    project = get_project_or_404(db, render_data.project_id)
    
    # Validate project status (allow draft, ready, or completed)
    current_status = str(project.status.value if hasattr(project.status, "value") else project.status).lower()
    if current_status not in ("ready", "draft", "completed"):
        raise HTTPException(status_code=400, detail="Project cannot be rendered in its current state")
    
    # Check for existing active render
    active_job = db.query(RenderJob).filter(
        RenderJob.project_id == project.id,
        RenderJob.status.in_([RenderStatus.QUEUED, RenderStatus.PREPARING, RenderStatus.RENDERING, RenderStatus.ENCODING])
    ).first()
    
    if active_job:
        raise HTTPException(status_code=400, detail="A render job is already in progress for this project")
    
    # Create render job
    job = RenderJob(
        project_id=project.id,
        status=RenderStatus.QUEUED,
        progress=0,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    
    # Update project status
    prev_status = current_status
    project.status = "rendering"
    db.commit()
    
    # Start background render
    background_tasks.add_task(render_video_background, job.id, project.id, prev_status)
    
    return RenderJobResponse.model_validate(job)


@router.get("/renders/{job_id}", response_model=RenderJobResponse)
def get_render_job(job_id: str, db: Session = Depends(get_db)):
    job = get_render_job_or_404(db, job_id)
    return RenderJobResponse.model_validate(job)


@router.get("/projects/{project_id}/renders", response_model=List[RenderJobResponse])
def get_project_renders(project_id: str, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    jobs = db.query(RenderJob).filter(RenderJob.project_id == project_id).order_by(RenderJob.created_at.desc()).all()
    return [RenderJobResponse.model_validate(j) for j in jobs]


@router.get("/renders/{job_id}/download")
def download_render(job_id: str, db: Session = Depends(get_db)):
    from fastapi.responses import FileResponse
    job = get_render_job_or_404(db, job_id)
    
    if job.status != RenderStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Render not completed")
    
    if not job.output_filename:
        raise HTTPException(status_code=404, detail="Output file not found")
    
    file_path = os.path.join(settings.STORAGE_RENDERS_DIR, job.output_filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Rendered file not found on disk")
    
    return FileResponse(
        file_path,
        media_type="video/mp4",
        filename=job.output_filename,
    )