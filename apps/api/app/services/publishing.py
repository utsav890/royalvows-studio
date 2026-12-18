from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
import base64
import html
import io
import json
import re
import zipfile

import qrcode
import qrcode.image.svg
from PIL import Image, ImageDraw
from sqlalchemy.orm import Session

from app.models.event import Event
from app.models.project import Project
from app.models.slug_redirect import SlugRedirect

RESERVED_SLUGS = {
    "admin", "api", "app", "assets", "dashboard", "edit", "export",
    "guests", "health", "invite", "login", "logout", "preview",
    "published", "qr-code", "render", "send", "settings", "static",
    "studio", "templates", "www",
}

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class SlugService:
    """Generates, validates, and manages unique readable invitation slugs and redirects."""

    @staticmethod
    def slugify(text: str) -> str:
        cleaned = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
        return cleaned[:80] or "wedding-invitation"

    @staticmethod
    def validate_slug(slug: str) -> str:
        s = (slug or "").strip().lower()
        if len(s) < 3 or len(s) > 80:
            raise ValueError("Slug must be between 3 and 80 characters.")
        if not SLUG_PATTERN.match(s):
            raise ValueError("Slug may only contain lowercase letters, numbers, and single hyphens.")
        if s in RESERVED_SLUGS:
            raise ValueError(f"Slug '{s}' is reserved and cannot be used.")
        return s

    @classmethod
    def ensure_unique_slug(
        cls,
        db: Session,
        project: Project,
        requested_slug: Optional[str] = None,
    ) -> str:
        if requested_slug:
            base = cls.validate_slug(requested_slug)
        else:
            base = cls.slugify(f"{project.bride_name or 'bride'}-{project.groom_name or 'groom'}")
            if base in RESERVED_SLUGS:
                base = f"{base}-wedding"

        candidate = base
        counter = 2
        while True:
            conflict_proj = (
                db.query(Project)
                .filter(Project.publish_slug == candidate, Project.id != project.id)
                .first()
            )
            conflict_redir = (
                db.query(SlugRedirect)
                .filter(SlugRedirect.old_slug == candidate, SlugRedirect.project_id != project.id)
                .first()
            )
            if not conflict_proj and not conflict_redir:
                break
            candidate = f"{base}-{counter}"
            counter += 1

        # Record redirect if slug changed on an already-published project
        if project.publish_slug and project.publish_slug != candidate:
            existing_redir = (
                db.query(SlugRedirect)
                .filter(SlugRedirect.old_slug == project.publish_slug)
                .first()
            )
            if existing_redir:
                existing_redir.new_slug = candidate
            else:
                db.add(
                    SlugRedirect(
                        project_id=project.id,
                        old_slug=project.publish_slug,
                        new_slug=candidate,
                    )
                )
            # Also update any earlier redirects pointing to the old slug
            db.query(SlugRedirect).filter(
                SlugRedirect.project_id == project.id,
                SlugRedirect.new_slug == project.publish_slug,
            ).update({"new_slug": candidate})

        return candidate


class MetadataService:
    """Builds SEO, Open Graph, Twitter Card, and indexing metadata for published invitations."""

    @staticmethod
    def build_head_meta(
        project: Project,
        content: Dict[str, Any],
        theme: Dict[str, Any],
        public_url: Optional[str] = None,
    ) -> str:
        bride = project.bride_name or "Bride"
        groom = project.groom_name or "Groom"
        title = f"{bride} & {groom} — Wedding Invitation"
        announcement = content.get("announcement") or "Together with their families, joyfully invite you"
        desc = f"{announcement} · {project.wedding_date or ''} · {project.venue_name or ''}".strip(" ·")
        og_image = project.og_image_url or content.get("couplePhotoUrl") or ""
        primary = theme.get("primaryColor") or "#0F4C5C"

        robots_tag = (
            '<meta name="robots" content="noindex, nofollow" />'
            if project.noindex
            else '<meta name="robots" content="index, follow" />'
        )
        favicon = (
            "data:image/svg+xml,"
            + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
            + f"%3Crect width='64' height='64' rx='14' fill='{primary.replace('#', '%23')}'/%3E"
            + "%3Ctext x='50%25' y='56%25' text-anchor='middle' fill='%23C5A059' font-size='32' font-family='Georgia,serif'%3E%E2%9C%A6%3C/text%3E%3C/svg%3E"
        )

        lines = [
            f'<title>{html.escape(title)}</title>',
            f'<meta name="description" content="{html.escape(desc)}" />',
            robots_tag,
            f'<meta name="theme-color" content="{html.escape(primary)}" />',
            f'<link rel="icon" type="image/svg+xml" href="{favicon}" />',
            '<meta property="og:type" content="website" />',
            f'<meta property="og:title" content="{html.escape(title)}" />',
            f'<meta property="og:description" content="{html.escape(desc)}" />',
            '<meta name="twitter:card" content="summary_large_image" />',
            f'<meta name="twitter:title" content="{html.escape(title)}" />',
            f'<meta name="twitter:description" content="{html.escape(desc)}" />',
        ]
        if public_url:
            lines.append(f'<meta property="og:url" content="{html.escape(public_url)}" />')
        if og_image and not og_image.startswith("data:"):
            lines.append(f'<meta property="og:image" content="{html.escape(og_image)}" />')
            lines.append(f'<meta name="twitter:image" content="{html.escape(og_image)}" />')
        return "\n  ".join(lines)


class StaticExportService:
    """Generates standalone HTML, CSS, JS, and deployment-ready ZIP packages (no creator UI, no RSVP)."""

    @staticmethod
    def _parse_json(raw: Optional[str]) -> Dict[str, Any]:
        if not raw:
            return {}
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else {}
        except Exception:
            return {}

    @classmethod
    def build_assets(
        cls,
        project: Project,
        events: List[Event],
        public_url: Optional[str] = None,
        inline_assets: bool = False,
    ) -> Tuple[str, str, str, Dict[str, bytes]]:
        theme = cls._parse_json(project.theme_config)
        content = cls._parse_json(project.content_config)

        primary = theme.get("primaryColor") or "#0F4C5C"
        secondary = theme.get("secondaryColor") or "#C5A059"
        bg = theme.get("backgroundColor") or "#FBF7F0"
        accent = theme.get("accentColor") or "#E6F0F2"
        text_color = theme.get("textColor") or "#291711"
        head_font = theme.get("headingFont") or "Cormorant Garamond"
        body_font = theme.get("bodyFont") or "DM Sans"
        blessing_font = theme.get("blessingFont") or "Tiro Devanagari Hindi"

        binary_assets: Dict[str, bytes] = {}

        def _extract_image(key: str, val: Optional[str]) -> str:
            if not val:
                return ""
            if inline_assets or not val.startswith("data:image/"):
                return val
            match = re.match(r"^data:image/([a-zA-Z0-9+]+);base64,(.+)$", val)
            if not match:
                return val
            ext = "jpg" if match.group(1) == "jpeg" else match.group(1)
            rel_path = f"assets/{key}.{ext}"
            binary_assets[rel_path] = base64.b64decode(match.group(2))
            return rel_path

        bride = project.bride_name or "Bride"
        groom = project.groom_name or "Groom"
        bride_img = _extract_image("bride", content.get("bridePhotoUrl"))
        groom_img = _extract_image("groom", content.get("groomPhotoUrl"))
        blessing_img = _extract_image("blessing", content.get("blessingImageUrl"))

        ev_list = content.get("events") or [
            {
                "name": e.name,
                "date": e.event_date,
                "time": e.event_time,
                "venue": e.venue,
                "description": e.description or "",
            }
            for e in events
        ]

        css = f"""
:root {{
  --primary: {primary};
  --secondary: {secondary};
  --bg: {bg};
  --accent: {accent};
  --text: {text_color};
  --font-head: '{head_font}', Georgia, serif;
  --font-body: '{body_font}', system-ui, sans-serif;
  --font-blessing: '{blessing_font}', 'Tiro Devanagari Hindi', serif;
}}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html {{ scroll-behavior: smooth; }}
body {{ font-family: var(--font-body); background: var(--bg); color: var(--text); line-height: 1.65; }}
.rv-container {{ width: min(980px, 90%); margin: 0 auto; text-align: center; }}
.rv-section {{ padding: 68px 0; }}
.rv-eyebrow {{ display: block; font-size: 0.78rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--primary); font-weight: 600; margin-bottom: 6px; }}
.rv-heading {{ font-family: var(--font-head); font-size: clamp(2rem, 4vw, 3rem); color: var(--primary); font-weight: 600; }}
.rv-hindi {{ font-family: var(--font-blessing); font-size: clamp(1.8rem, 4vw, 2.5rem); color: var(--primary); margin-bottom: 8px; }}
.rv-divider {{ display: flex; align-items: center; gap: 12px; width: 200px; margin: 16px auto; }}
.rv-divider span {{ flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--secondary), transparent); }}
.rv-hero {{ min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 20px; background: radial-gradient(circle at top, var(--primary), #0A3540); color: var(--accent); text-align: center; }}
.rv-arch {{ max-width: 560px; padding: 54px 32px 40px; border: 1.5px solid var(--secondary); border-radius: 260px 260px 20px 20px; background: rgba(0,0,0,0.22); }}
.rv-couple {{ font-family: var(--font-head); font-size: clamp(2.8rem, 7vw, 4.5rem); color: #FBF7F0; line-height: 1.1; }}
.rv-couple span {{ color: var(--secondary); }}
.rv-couple-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; margin-top: 28px; }}
.rv-person {{ background: #fff; padding: 28px 20px; border-radius: 20px; border: 1px solid var(--secondary); }}
.rv-portrait {{ width: 130px; height: 130px; border-radius: 50%; object-fit: cover; margin: 0 auto 14px; border: 3px solid var(--secondary); display: flex; align-items: center; justify-content: center; font-family: var(--font-head); font-size: 2.4rem; background: var(--primary); color: #FBF7F0; }}
.rv-events-grid {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; margin-top: 28px; }}
@media (max-width: 640px) {{ .rv-events-grid {{ grid-template-columns: 1fr; }} }}
.rv-event-card {{ background: #fff; padding: 28px 22px; border-radius: 18px; border: 1px solid var(--secondary); box-shadow: 0 8px 24px rgba(0,0,0,0.05); }}
.rv-event-card--center {{ grid-column: 1 / -1; max-width: 440px; width: 100%; margin: 0 auto; }}
.rv-pill {{ display: inline-block; padding: 5px 14px; border-radius: 999px; background: var(--bg); border: 1px solid var(--secondary); font-size: 0.8rem; font-weight: 600; color: var(--primary); margin: 8px 0; }}
.rv-card-box {{ background: #fff; padding: 38px 24px; border-radius: 22px; border: 1.5px solid var(--secondary); max-width: 660px; margin: 0 auto; }}
.rv-btn {{ display: inline-block; margin-top: 16px; padding: 12px 28px; border-radius: 999px; background: var(--primary); color: #FBF7F0; text-decoration: none; font-weight: 600; font-size: 0.9rem; }}
.rv-countdown {{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; max-width: 520px; margin: 24px auto 0; }}
.rv-countdown div {{ background: var(--primary); color: var(--accent); padding: 18px 8px; border-radius: 14px; border: 1px solid var(--secondary); }}
.rv-countdown span {{ display: block; font-family: var(--font-head); font-size: 2.1rem; font-weight: 700; color: var(--secondary); line-height: 1; }}
.rv-countdown small {{ display: block; margin-top: 6px; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.14em; }}
.rv-footer {{ background: var(--primary); color: #FBF7F0; padding: 48px 0; border-top: 2px solid var(--secondary); }}
""".strip()

        iso_target = (
            f"{project.wedding_date}T{project.wedding_time or '18:30'}:00"
            if project.wedding_date
            else "2027-02-14T18:30:00"
        )
        js = f"""
(function(){{
  var el = document.querySelector('.rv-countdown');
  if (!el) return;
  var target = new Date('{html.escape(iso_target)}').getTime();
  var pad = function(n){{ return String(Math.max(0, n)).padStart(2, '0'); }};
  function tick(){{
    var diff = Math.max(0, (isNaN(target) ? Date.now() : target) - Date.now());
    document.getElementById('rv-d').textContent = pad(Math.floor(diff / 86400000));
    document.getElementById('rv-h').textContent = pad(Math.floor((diff / 3600000) % 24));
    document.getElementById('rv-m').textContent = pad(Math.floor((diff / 60000) % 60));
    document.getElementById('rv-s').textContent = pad(Math.floor((diff / 1000) % 60));
  }}
  tick();
  setInterval(tick, 1000);
}})();
""".strip()

        events_html = "\n".join(
            f"""
            <article class="rv-event-card {'rv-event-card--center' if len(ev_list) % 2 == 1 and idx == len(ev_list) - 1 else ''}">
              {f'<img src="{html.escape(str(ev.get("imageUrl")))}" alt="{html.escape(str(ev.get("name", "")))}" style="width:88px;height:88px;border-radius:12px;object-fit:cover;border:1px solid #C5A059;margin:0 auto 14px;display:block" />' if ev.get('imageUrl') else ''}
              <h3 style="font-family:var(--font-head);font-size:1.5rem;color:var(--primary)">{html.escape(str(ev.get('name', '')))}</h3>
              <span class="rv-pill">{html.escape(str(ev.get('date', '')))} · {html.escape(str(ev.get('time', '')))}</span>
              <p style="font-size:0.9rem;font-weight:500">{html.escape(str(ev.get('venue', '')))}</p>
              {f'<p style="font-size:0.84rem;font-style:italic;opacity:0.8;margin-top:8px">{html.escape(str(ev.get("description", "")))}</p>' if ev.get('description') else ''}
            </article>
            """
            for idx, ev in enumerate(ev_list)
        )

        head_meta = MetadataService.build_head_meta(project, content, theme, public_url)
        style_link = f"<style>{css}</style>" if inline_assets else '<link rel="stylesheet" href="styles.css" />'
        script_tag = f"<script>{js}</script>" if inline_assets else '<script src="app.js"></script>'

        html_doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  {head_meta}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=DM+Sans:wght@400;500;600&family=Noto+Sans+Gurmukhi:wght@400;600&family=Noto+Serif+Bengali:wght@400;600&family=Noto+Serif+Tamil:wght@400;600&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Poppins:wght@400;500;600&family=Tiro+Devanagari+Hindi&display=swap" rel="stylesheet" />
  {style_link}
</head>
<body>
  <section class="rv-hero">
    <div class="rv-arch">
      <p style="font-size:0.85rem;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:12px">{html.escape(content.get('announcement') or 'Together with their families')}</p>
      <h1 class="rv-couple">{html.escape(bride)} <span>&amp;</span> {html.escape(groom)}</h1>
      <div class="rv-divider"><span></span><i>✦</i><span></span></div>
      <p style="font-family:var(--font-head);font-size:1.3rem;color:var(--secondary)">{html.escape(project.wedding_date or 'Date TBD')} {html.escape(project.wedding_time or '')}</p>
      <p style="font-size:0.95rem;opacity:0.9;margin-top:4px">{html.escape(project.venue_name or '')}</p>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      {f'<img src="{html.escape(blessing_img)}" alt="Blessings" style="width:92px;height:92px;border-radius:50%;object-fit:cover;border:2px solid var(--secondary);margin-bottom:14px" />' if blessing_img else ''}
      <h2 class="rv-hindi">{html.escape(content.get('hindiBlessing') or 'श्री गणेशाय नमः')}</h2>
      <p style="opacity:0.8">{html.escape(content.get('blessingSubtitle') or 'With the divine blessings of Lord Ganesha and our elders')}</p>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      <span class="rv-eyebrow">The Couple</span>
      <h2 class="rv-heading">{html.escape(bride)} &amp; {html.escape(groom)}</h2>
      <div class="rv-couple-grid">
        <div class="rv-person">
          {f'<img src="{html.escape(bride_img)}" alt="{html.escape(bride)}" class="rv-portrait" />' if bride_img else f'<div class="rv-portrait">{html.escape(bride[0])}</div>'}
          <h3 style="font-family:var(--font-head);font-size:1.6rem;color:var(--primary)">{html.escape(bride)}</h3>
          <p style="font-size:0.9rem;opacity:0.8">{html.escape(content.get('brideIntro') or '')}</p>
        </div>
        <div class="rv-person">
          {f'<img src="{html.escape(groom_img)}" alt="{html.escape(groom)}" class="rv-portrait" />' if groom_img else f'<div class="rv-portrait">{html.escape(groom[0])}</div>'}
          <h3 style="font-family:var(--font-head);font-size:1.6rem;color:var(--primary)">{html.escape(groom)}</h3>
          <p style="font-size:0.9rem;opacity:0.8">{html.escape(content.get('groomIntro') or '')}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      <span class="rv-eyebrow">Wedding Festivities</span>
      <h2 class="rv-heading">Celebration Schedule</h2>
      <div class="rv-events-grid">{events_html}</div>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      <div class="rv-card-box">
        <span class="rv-eyebrow">Venue &amp; Location</span>
        <h2 class="rv-heading">{html.escape(project.venue_name or 'Wedding Venue')}</h2>
        <p style="opacity:0.8;margin-top:8px">{html.escape(project.venue_address or '')}</p>
        {f'<a class="rv-btn" href="{html.escape(str(content.get("mapUrl")))}" target="_blank" rel="noopener noreferrer">Get Directions</a>' if content.get('mapUrl') else ''}
      </div>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      <span class="rv-eyebrow">Counting Down</span>
      <h2 class="rv-heading">Until We Say I Do</h2>
      <div class="rv-countdown">
        <div><span id="rv-d">00</span><small>Days</small></div>
        <div><span id="rv-h">00</span><small>Hours</small></div>
        <div><span id="rv-m">00</span><small>Minutes</small></div>
        <div><span id="rv-s">00</span><small>Seconds</small></div>
      </div>
    </div>
  </section>

  <section class="rv-section">
    <div class="rv-container">
      <div class="rv-card-box">
        <span class="rv-eyebrow">With Warmth</span>
        <h2 class="rv-heading">Family Invitation</h2>
        <p style="margin-top:12px">{html.escape(project.invitation_message or content.get('closingBlessing') or '')}</p>
        <p style="font-family:var(--font-head);font-size:1.35rem;color:var(--primary);font-weight:600;margin-top:10px">{html.escape(content.get('brideFamily') or '')} &amp; {html.escape(content.get('groomFamily') or '')}</p>
      </div>
    </div>
  </section>

  <footer class="rv-footer">
    <div class="rv-container">
      <h2 style="font-family:var(--font-head);font-size:2.2rem;color:var(--secondary)">{html.escape(bride)} &amp; {html.escape(groom)}</h2>
      <p>{html.escape(project.wedding_date or '')}</p>
      <p style="opacity:0.8;font-size:0.88rem;margin-top:6px">{html.escape(content.get('thankYouMessage') or 'Thank you for being part of our story.')}</p>
    </div>
  </footer>
  {script_tag}
</body>
</html>"""
        return html_doc, css, js, binary_assets

    @classmethod
    def build_zip_bytes(
        cls,
        project: Project,
        events: List[Event],
        public_url: Optional[str] = None,
    ) -> bytes:
        html_doc, css, js, binary_assets = cls.build_assets(
            project, events, public_url=public_url, inline_assets=False
        )
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("index.html", html_doc.encode("utf-8"))
            zf.writestr("styles.css", css.encode("utf-8"))
            zf.writestr("app.js", js.encode("utf-8"))
            for path, raw in binary_assets.items():
                zf.writestr(path, raw)
            # Add vercel.json for SPA routing on Vercel
            zf.writestr(
                "vercel.json",
                json.dumps({"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]}, indent=2).encode("utf-8")
            )
            # Add _redirects for Netlify SPA routing
            zf.writestr("_redirects", "/*    /index.html   200\n".encode("utf-8"))
        buf.seek(0)
        return buf.getvalue()


class QRCodeService:
    """Generates scannable PNG and SVG QR codes for verified public URLs only."""

    @staticmethod
    def validate_public_url(url: Optional[str]) -> str:
        if not url:
            raise ValueError("A verified public URL is required before generating a QR code.")
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Public URL must be a valid http(s) URL.")
        host = (parsed.hostname or "").lower()
        if host in ("localhost", "127.0.0.1", "0.0.0.0") or host.endswith(".local"):
            raise ValueError("QR codes cannot be generated for unverified local URLs. Deploy or configure a public domain first.")
        return url

    @classmethod
    def generate_svg(cls, url: str, fg: str = "#0F4C5C", bg: str = "#FFFFFF", frame: bool = False) -> str:
        cls.validate_public_url(url)
        qr = qrcode.QRCode(border=2, box_size=10)
        qr.add_data(url)
        qr.make(fit=True)
        img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
        raw_svg = img.to_string().decode("utf-8")
        # Apply custom colors
        raw_svg = raw_svg.replace('fill="#000000"', f'fill="{html.escape(fg)}"')
        if not frame:
            return f'<div style="background:{html.escape(bg)};display:inline-block;padding:8px">{raw_svg}</div>' if bg != "#FFFFFF" else raw_svg
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 400" width="360" height="400">'
            f'<rect width="360" height="400" rx="24" fill="{html.escape(bg)}" stroke="#C5A059" stroke-width="4"/>'
            f'<g transform="translate(30,24) scale(1.0)">{raw_svg}</g>'
            f'<text x="180" y="374" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="{html.escape(fg)}">Scan for Wedding Invitation</text>'
            f"</svg>"
        )

    @classmethod
    def generate_png(
        cls,
        url: str,
        fg: str = "#0F4C5C",
        bg: str = "#FFFFFF",
        size: int = 600,
        frame: bool = False,
    ) -> bytes:
        cls.validate_public_url(url)
        qr = qrcode.QRCode(border=3, box_size=12, error_correction=qrcode.constants.ERROR_CORRECT_M)
        qr.add_data(url)
        qr.make(fit=True)
        img = qr.make_image(fill_color=fg, back_color=bg).convert("RGB")
        target_size = max(256, min(2400, size))
        img = img.resize((target_size, target_size), Image.Resampling.NEAREST)
        if frame:
            pad = int(target_size * 0.1)
            canvas = Image.new("RGB", (target_size + pad * 2, target_size + pad * 2), bg)
            canvas.paste(img, (pad, pad))
            draw = ImageDraw.Draw(canvas)
            draw.rectangle(
                [pad // 3, pad // 3, canvas.width - pad // 3, canvas.height - pad // 3],
                outline="#C5A059",
                width=max(3, target_size // 120),
            )
            img = canvas
        out = io.BytesIO()
        img.save(out, format="PNG")
        return out.getvalue()


class HostingProviderInterface(ABC):
    @abstractmethod
    def publish(self, project: Project, slug: str, public_base_url: Optional[str], use_root_url: bool = False) -> Dict[str, Any]:
        pass


class ManualExportHostingProvider(HostingProviderInterface):
    """Provider-independent static export & optional user-hosted URL verification."""

    def publish(self, project: Project, slug: str, public_base_url: Optional[str], use_root_url: bool = False) -> Dict[str, Any]:
        cleaned_base = (public_base_url or "").strip().rstrip("/") or None
        local_preview_path = f"/invite/{slug}"
        if not cleaned_base:
            return {
                "hosting_provider": "manual_export",
                "deployment_id": None,
                "public_url": None,
                "local_preview_path": local_preview_path,
                "verified_public": False,
            }
        parsed = urlparse(cleaned_base)
        host = (parsed.hostname or "").lower()
        is_public = parsed.scheme in ("http", "https") and host not in ("localhost", "127.0.0.1", "0.0.0.0")
        # If use_root_url is True, the public URL is just the base (for static exports at root)
        public_url = cleaned_base if use_root_url else f"{cleaned_base}{local_preview_path}"
        return {
            "hosting_provider": "custom_static",
            "deployment_id": f"dep-{slug}",
            "public_url": public_url,
            "local_preview_path": local_preview_path,
            "verified_public": is_public,
        }


class PublishingService:
    """Coordinates validation, slugging, static asset generation, hosting, and status tracking."""

    def __init__(self, provider: Optional[HostingProviderInterface] = None):
        self.provider = provider or ManualExportHostingProvider()

    @staticmethod
    def validate_project(project: Project) -> List[str]:
        errors: List[str] = []
        if not (project.bride_name or "").strip():
            errors.append("Bride name is required before publishing.")
        if not (project.groom_name or "").strip():
            errors.append("Groom name is required before publishing.")
        if not (project.venue_name or "").strip():
            errors.append("Venue name is required before publishing.")
        return errors

    def publish(
        self,
        db: Session,
        project: Project,
        requested_slug: Optional[str] = None,
        public_base_url: Optional[str] = None,
        use_root_url: bool = False,
        noindex: Optional[bool] = None,
        og_image_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        errors = self.validate_project(project)
        if errors:
            project.publishing_status = "failed"
            db.commit()
            raise ValueError(" ".join(errors))

        project.publishing_status = "publishing"
        slug = SlugService.ensure_unique_slug(db, project, requested_slug)
        project.publish_slug = slug
        if public_base_url is not None:
            project.public_base_url = public_base_url.strip().rstrip("/") or None
        if noindex is not None:
            project.noindex = noindex
        if og_image_url is not None:
            project.og_image_url = og_image_url.strip() or None
        project.use_root_url = use_root_url

        host_res = self.provider.publish(project, slug, project.public_base_url, use_root_url)
        now = datetime.now(timezone.utc)
        project.is_published = True
        project.publishing_status = "published"
        project.published_version = (project.published_version or 0) + 1
        if not project.published_at:
            project.published_at = now
        project.last_published_update_at = now
        project.hosting_provider = host_res["hosting_provider"]
        project.deployment_id = host_res["deployment_id"]
        db.commit()
        db.refresh(project)

        return {
            "project_id": project.id,
            "publish_slug": project.publish_slug,
            "is_published": project.is_published,
            "publishing_status": project.publishing_status,
            "published_version": project.published_version,
            "published_at": project.published_at,
            "last_published_update_at": project.last_published_update_at,
            "hosting_provider": project.hosting_provider,
            "public_base_url": project.public_base_url,
            "public_url": host_res["public_url"],
            "local_preview_path": host_res["local_preview_path"],
            "hosting_configured": host_res["verified_public"],
            "noindex": project.noindex,
            "og_image_url": project.og_image_url,
        }
