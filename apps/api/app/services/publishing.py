from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
import base64
import html
import io
import json
import os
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

        if theme.get("layoutVariant") == "udaipur-blue-city" or project.template_id == "udaipur-blue-city":
            return cls._build_udaipur_assets(project, events, theme, content, public_url, inline_assets)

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
        anim = content.get("animations") or {}
        hero_entrance = str(anim.get("heroEntrance") or "majestic-bloom")
        card_reveal = str(anim.get("cardRevealStyle") or "fade-reveal")
        scroll_entrance = str(anim.get("scrollEntrance") or "fade-up")
        card_accent = str(anim.get("cardAccentEffect") or "none")
        countdown_tick = str(anim.get("countdownTick") or "static")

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
html {{ scroll-behavior: smooth; overflow-x: clip; }}
body {{ font-family: var(--font-body); background: var(--bg); color: var(--text); line-height: 1.65; overflow-x: clip; }}
.rv-container {{ width: min(980px, 92%); margin: 0 auto; text-align: center; }}
.rv-section {{ padding: 68px 0; }}
.rv-eyebrow {{ display: block; font-size: 0.78rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--primary); font-weight: 600; margin-bottom: 6px; }}
.rv-heading {{ font-family: var(--font-head); font-size: clamp(1.75rem, 5vw, 3rem); color: var(--primary); font-weight: 600; overflow-wrap: anywhere; }}
.rv-hindi {{ font-family: var(--font-blessing); font-size: clamp(1.6rem, 5vw, 2.5rem); color: var(--primary); margin-bottom: 8px; }}
.rv-divider {{ display: flex; align-items: center; gap: 12px; width: min(200px, 60%); margin: 16px auto; }}
.rv-divider span {{ flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--secondary), transparent); }}
.rv-hero {{ min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 16px calc(48px + env(safe-area-inset-bottom)); background: radial-gradient(circle at 50% 32%, rgba(232,207,160,0.22) 0%, transparent 56%), radial-gradient(circle at top, var(--primary), #072730); color: var(--accent); text-align: center; position: relative; overflow: hidden; }}
.rv-arch {{ width: 100%; max-width: 560px; padding: clamp(36px, 8vw, 54px) clamp(18px, 5vw, 32px) clamp(28px, 6vw, 40px); border: 1.5px solid var(--secondary); border-radius: 260px 260px 20px 20px; background: rgba(7,39,48,0.48); box-shadow: 0 24px 60px rgba(0,0,0,0.45), inset 0 0 0 6px rgba(7,39,48,0.4), inset 0 0 0 7px var(--secondary); }}
.rv-couple {{ font-family: var(--font-head); font-size: clamp(2.15rem, 8.5vw, 4.5rem); color: #FBF7F0; line-height: 1.1; overflow-wrap: anywhere; }}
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
.rv-btn {{ display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 16px; padding: 12px 28px; border-radius: 999px; background: var(--primary); color: #FBF7F0; text-decoration: none; font-weight: 600; font-size: 0.9rem; touch-action: manipulation; }}
.rv-countdown {{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; max-width: 520px; margin: 24px auto 0; }}
.rv-countdown div {{ min-width: 0; background: var(--primary); color: var(--accent); padding: 18px 8px; border-radius: 14px; border: 1px solid var(--secondary); }}
.rv-countdown span {{ display: block; font-family: var(--font-head); font-size: clamp(1.4rem, 5.5vw, 2.1rem); font-weight: 700; color: var(--secondary); line-height: 1; }}
.rv-countdown small {{ display: block; margin-top: 6px; font-size: clamp(0.56rem, 2.1vw, 0.7rem); text-transform: uppercase; letter-spacing: 0.08em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }}
@media (max-width: 640px) {{ .rv-btn {{ width: 100%; }} .rv-countdown {{ gap: 6px; }} .rv-countdown div {{ padding: 12px 4px; border-radius: 10px; }} }}
.rv-footer {{ background: var(--primary); color: #FBF7F0; padding: 48px 0 calc(64px + env(safe-area-inset-bottom)); border-top: 2px solid var(--secondary); }}
.rv-reveal {{ opacity: 0; transform: translateY(22px); transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1); }}
[data-rv-scroll="none"] .rv-reveal {{ opacity: 1 !important; transform: none !important; transition: none !important; }}
[data-rv-scroll="zoom-soft"] .rv-reveal {{ transform: scale(0.94); }}
[data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(odd) {{ transform: translateX(-28px); }}
[data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(even) {{ transform: translateX(28px); }}
.rv-reveal.is-visible {{ opacity: 1; transform: translate3d(0,0,0) scale(1) !important; }}
[data-rv-accent="gold-shimmer"] .rv-event-card {{ position: relative; overflow: hidden; }}
[data-rv-accent="gold-shimmer"] .rv-event-card::after {{ content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(120deg, transparent 22%, rgba(212,175,55,0.28) 50%, transparent 78%); transform: translateX(-120%); transition: transform 0.9s ease; }}
[data-rv-accent="gold-shimmer"] .rv-event-card:hover::after {{ transform: translateX(120%); }}
[data-rv-accent="lift-glow"] .rv-event-card {{ transition: transform 0.35s ease, box-shadow 0.35s ease; }}
[data-rv-accent="lift-glow"] .rv-event-card:hover {{ transform: translateY(-6px); box-shadow: 0 18px 36px -10px rgba(212,175,55,0.42); }}
@keyframes rvFlipDigit {{ 0% {{ transform: perspective(360px) rotateX(-75deg); opacity: 0.45; }} 100% {{ transform: perspective(360px) rotateX(0deg); opacity: 1; }} }}
[data-rv-countdown="flip-digit"] .rv-cd-flip {{ display: inline-block; animation: rvFlipDigit 0.42s cubic-bezier(0.22, 1, 0.36, 1); }}
@media (prefers-reduced-motion: reduce) {{ .rv-reveal {{ transition: none !important; opacity: 1 !important; transform: none !important; }} [data-rv-countdown="flip-digit"] .rv-cd-flip {{ animation: none !important; }} }}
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
<body data-rv-hero="{html.escape(hero_entrance)}" data-rv-card-reveal="{html.escape(card_reveal)}" data-rv-scroll="{html.escape(scroll_entrance)}" data-rv-accent="{html.escape(card_accent)}" data-rv-countdown="{html.escape(countdown_tick)}">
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
    def _build_udaipur_assets(
        cls,
        project: Project,
        events: List[Event],
        theme: Dict[str, Any],
        content: Dict[str, Any],
        public_url: Optional[str] = None,
        inline_assets: bool = False,
    ) -> Tuple[str, str, str, Dict[str, bytes]]:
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

        bride = project.bride_name or "Ananya"
        groom = project.groom_name or "Aarav"
        bride_img = _extract_image("bride", content.get("bridePhotoUrl"))
        groom_img = _extract_image("groom", content.get("groomPhotoUrl"))
        anim = content.get("animations") or {}
        hero_entrance = str(anim.get("heroEntrance") or "majestic-bloom")
        card_reveal = str(anim.get("cardRevealStyle") or "3d-flip")
        scroll_entrance = str(anim.get("scrollEntrance") or "fade-up")
        card_accent = str(anim.get("cardAccentEffect") or "gold-shimmer")
        countdown_tick = str(anim.get("countdownTick") or "flip-digit")

        raw_moments = content.get("moments") or [
            {"imageUrl": "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=700&q=80", "caption": "The First Yes"},
            {"imageUrl": "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=80", "caption": "Golden Hour"},
            {"imageUrl": "https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=700&q=80", "caption": "Forever Together"},
            {"imageUrl": "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=80", "caption": "Beautiful Beginnings"},
        ]
        moments = [
            {
                "imageUrl": _extract_image(f"moment-{idx}", m.get("imageUrl")),
                "caption": m.get("caption") or "Forever Together",
            }
            for idx, m in enumerate(raw_moments)
        ]
        moments_json = json.dumps(moments).replace("<", "\\u003c")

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
        primary_ev = ev_list[0] if ev_list else {
            "name": "Royal Wedding & Pheras",
            "date": project.wedding_date or "February 14, 2027",
            "time": project.wedding_time or "18:30",
            "venue": project.venue_name or "Taj Lake Palace, Udaipur",
            "description": "Join us under the starlit Udaipur sky as we exchange our sacred vows.",
        }
        primary_ev_img = _extract_image("event-0", primary_ev.get("imageUrl"))

        def _load_template_img(filename: str) -> str:
            path = os.path.abspath(
                os.path.join(
                    os.path.dirname(__file__),
                    "..", "..", "..", "web", "public", "assets", "templates", filename
                )
            )
            if not os.path.exists(path):
                return ""
            with open(path, "rb") as f:
                raw_bytes = f.read()
            if inline_assets:
                return f"data:image/jpeg;base64,{base64.b64encode(raw_bytes).decode('ascii')}"
            rel = f"assets/{filename}"
            binary_assets[rel] = raw_bytes
            return rel

        if not groom_img:
            groom_img = _load_template_img("udaipur-groom-portrait.jpg")
        if not bride_img:
            bride_img = _load_template_img("udaipur-bride-portrait.jpg")
        if not primary_ev_img:
            primary_ev_img = _load_template_img("udaipur-mandap-bg.jpg")

        courtyard_bg_css = "linear-gradient(180deg, #b8cef5 0%, #9bb7e8 55%, #84a6e0 100%)"
        courtyard_ref = _extract_image("heroBg", content.get("heroBgUrl")) or _load_template_img("udaipur-courtyard-bg.jpg")
        if courtyard_ref:
            courtyard_bg_css = (
                f"linear-gradient(180deg, rgba(184,206,245,0.34) 0%, rgba(155,183,232,0.16) 52%, rgba(15,28,48,0.28) 100%), "
                f"url('{courtyard_ref}') center/cover no-repeat"
            )

        css = """
:root { --periwinkle: #9bb7e8; --royal-blue: #286fd1; --cream: #faf6ef; --gold: #d4af37; --navy: #0f1c30; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; overflow-x: clip; }
body { font-family: 'DM Sans', system-ui, sans-serif; background: var(--cream); color: var(--navy); line-height: 1.6; overflow-x: clip; }
.ud-hero { min-height: max(100svh, 740px); background: """ + courtyard_bg_css + """; padding: 48px 16px 72px; text-align: center; position: relative; display: flex; flex-direction: column; justify-content: center; }
.ud-hindi { font-family: 'Tiro Devanagari Hindi', 'Rozha One', serif; font-size: clamp(1.25rem, 3vw, 1.65rem); }
.ud-eyebrow { font-size: 0.7rem; letter-spacing: 0.25em; text-transform: uppercase; font-weight: 600; opacity: 0.75; margin: 4px 0 8px; }
.ud-garland { width: min(640px, 100%); margin: 0 auto; display: block; }
.ud-arches { position: relative; max-width: 720px; margin: 6px auto 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: end; }
@keyframes udArchReveal { from { opacity: 0; transform: translateY(20px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
.ud-arch-wrap { display: flex; flex-direction: column; align-items: center; opacity: 0; animation: udArchReveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards; animation-delay: var(--ud-delay, 0ms); }
.ud-arch-frame { position: relative; width: min(230px, 100%); aspect-ratio: 3 / 4; display: flex; align-items: center; justify-content: center; }
.ud-arch-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ud-arch-inner { position: relative; z-index: 2; width: 78%; height: 84%; margin-top: 14px; border-radius: 110px 110px 10px 10px; overflow: hidden; background: linear-gradient(180deg, #e8effa 0%, #d4e2f7 100%); display: flex; align-items: center; justify-content: center; }
.ud-arch-img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.ud-arch-mono { width: 68px; height: 68px; border-radius: 50%; border: 2px solid var(--gold); background: radial-gradient(circle at 30% 30%, #286fd1, #0f1c30); color: var(--cream); display: flex; align-items: center; justify-content: center; font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-style: italic; font-weight: 600; }
.ud-nameplate { position: relative; z-index: 3; margin-top: -12px; padding: 6px 20px; border-radius: 999px; background: linear-gradient(135deg, #f3d879 0%, #d4af37 55%, #b89122 100%); border: 1.5px solid var(--cream); font-family: 'Cormorant Garamond', serif; font-style: italic; font-weight: 600; }
.ud-lotus-crest { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 10; width: 58px; height: 58px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #f7e49c, #d4af37 65%, #9c7a1c 100%); border: 2px solid var(--cream); display: flex; align-items: center; justify-content: center; }
.ud-intro { padding: 76px 20px; text-align: center; background: var(--cream); border-top: 4px double var(--gold); border-bottom: 4px double var(--gold); }
.ud-names { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: clamp(2.4rem, 6vw, 3.6rem); font-weight: 600; margin: 10px 0 8px; }
.ud-names span { color: var(--gold); }
.ud-pill-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-width: 360px; margin: 26px auto; }
.ud-pill { display: inline-flex; align-items: center; justify-content: center; padding: 11px 16px; border-radius: 999px; font-size: 0.85rem; font-weight: 600; text-decoration: none; cursor: pointer; }
.ud-pill--fill { background: var(--royal-blue); color: #fff; border: 2px solid var(--royal-blue); }
.ud-pill--outline { background: #fff; color: var(--royal-blue); border: 2px solid var(--royal-blue); }
.ud-split { display: grid; grid-template-columns: 2fr 1fr; border-top: 1px solid var(--gold); border-bottom: 1px solid var(--gold); }
@media (max-width: 768px) { .ud-split { grid-template-columns: 1fr; } }
.ud-mandap-art { position: relative; min-height: 320px; background: linear-gradient(180deg, #1a3561 0%, #286fd1 46%, #9bb7e8 82%, #faf6ef 100%); display: flex; align-items: flex-end; overflow: hidden; }
.ud-event-panel { padding: 40px 32px; display: flex; flex-direction: column; justify-content: center; background: var(--cream); }
.ud-moments { background: var(--navy); color: var(--cream); padding: 88px 16px; text-align: center; overflow-x: clip; }
.ud-stage { position: relative; max-width: 780px; margin: 28px auto 0; min-height: 360px; display: flex; align-items: center; justify-content: center; }
.ud-polaroid { width: 270px; background: #fff; padding: 14px 14px 22px; border-radius: 3px; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45); position: relative; z-index: 5; }
.ud-polaroid img { width: 100%; aspect-ratio: 4 / 4.2; object-fit: cover; display: block; }
.ud-polaroid-cap { font-family: 'Great Vibes', 'Dancing Script', cursive; font-size: 1.85rem; color: var(--navy); margin-top: 14px; }
.ud-peek { position: absolute; width: 190px; background: #fff; padding: 10px 10px 30px; opacity: 0.42; cursor: pointer; border: none; }
.ud-peek img { width: 100%; height: 170px; object-fit: cover; display: block; }
.ud-peek--left { left: 24px; transform: scale(0.9) rotate(-6deg); }
.ud-peek--right { right: 24px; transform: scale(0.9) rotate(6deg); }
@media (max-width: 640px) { .ud-peek { display: none; } }
.ud-nav-btn { position: absolute; z-index: 10; width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(212, 175, 55, 0.6); background: rgba(250, 246, 239, 0.16); color: var(--cream); cursor: pointer; }
.ud-nav-btn--prev { left: 10px; }
.ud-nav-btn--next { right: 10px; }
.ud-counter { margin-top: 22px; font-size: 0.78rem; letter-spacing: 0.22em; color: var(--gold); font-weight: 600; }
.ud-rsvp { background: var(--navy); color: var(--cream); padding: 56px 20px calc(84px + env(safe-area-inset-bottom)); text-align: center; }
.ud-float-left { position: fixed; bottom: max(20px, env(safe-area-inset-bottom)); left: 20px; z-index: 60; width: 46px; height: 46px; border-radius: 50%; background: var(--navy); color: var(--cream); border: 2px solid var(--gold); cursor: pointer; }
.ud-float-rsvp { position: fixed; bottom: max(20px, env(safe-area-inset-bottom)); right: 20px; z-index: 60; min-height: 44px; display: inline-flex; align-items: center; padding: 11px 22px; border-radius: 999px; background: var(--royal-blue); color: #fff; border: 1.5px solid var(--gold); text-decoration: none; font-size: 0.85rem; font-weight: 600; transition: opacity 0.25s ease, transform 0.25s ease; }
.ud-float-rsvp.is-hidden { opacity: 0; pointer-events: none; transform: translateY(8px); }
.rv-reveal { opacity: 0; transform: translateY(22px); transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1); }
.rv-reveal.is-visible { opacity: 1; transform: translateY(0); }
@media (prefers-reduced-motion: reduce) { .ud-arch-wrap { animation: none !important; opacity: 1 !important; transform: none !important; } .rv-reveal { transition: none !important; opacity: 1 !important; transform: none !important; } }
""".strip()

        js = f"""
(function(){{
  var moments = {moments_json};
  var idx = 0;
  var mainImg = document.getElementById('ud-main-img');
  var mainCap = document.getElementById('ud-main-cap');
  var prevImg = document.getElementById('ud-peek-prev-img');
  var nextImg = document.getElementById('ud-peek-next-img');
  var counter = document.getElementById('ud-counter');
  function renderSlide(){{
    var m = moments[idx];
    var p = moments[(idx - 1 + moments.length) % moments.length];
    var n = moments[(idx + 1) % moments.length];
    if (mainImg) {{ mainImg.src = m.imageUrl; mainImg.alt = m.caption; }}
    if (mainCap) mainCap.textContent = m.caption;
    if (prevImg) prevImg.src = p.imageUrl;
    if (nextImg) nextImg.src = n.imageUrl;
    if (counter) counter.textContent = (idx + 1) + '/' + moments.length;
  }}
  function prev(){{ idx = (idx - 1 + moments.length) % moments.length; renderSlide(); }}
  function next(){{ idx = (idx + 1) % moments.length; renderSlide(); }}
  renderSlide();
  var pBtn = document.getElementById('ud-prev'); if (pBtn) pBtn.addEventListener('click', prev);
  var nBtn = document.getElementById('ud-next'); if (nBtn) nBtn.addEventListener('click', next);
  var pp = document.getElementById('ud-peek-prev'); if (pp) pp.addEventListener('click', prev);
  var pn = document.getElementById('ud-peek-next'); if (pn) pn.addEventListener('click', next);
}})();
(function(){{
  var btn = document.getElementById('ud-play-btn');
  var audio = document.getElementById('ud-audio');
  if (!btn) return;
  var scrolling = false, rafId = 0, lastT = 0, carry = 0;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function updateBtn(){{ btn.innerHTML = scrolling ? '&#10074;&#10074;' : '&#9654;'; }}
  function stopScroll(){{
    if (!scrolling) return;
    scrolling = false; cancelAnimationFrame(rafId);
    if (audio) audio.pause();
    updateBtn();
  }}
  function step(now){{
    if (!scrolling) return;
    var dt = Math.min(100, now - lastT); lastT = now;
    carry += (52 * dt) / 1000;
    var d = Math.floor(carry);
    if (d >= 1) {{
      carry -= d; window.scrollBy(0, d);
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {{ stopScroll(); return; }}
    }}
    rafId = requestAnimationFrame(step);
  }}
  btn.addEventListener('click', function(){{
    if (scrolling) {{ stopScroll(); return; }}
    if (audio) {{ audio.play().catch(function(){{}}); }}
    if (reduceMotion) return;
    scrolling = true; lastT = performance.now(); carry = 0;
    updateBtn(); rafId = requestAnimationFrame(step);
  }});
  window.addEventListener('wheel', stopScroll, {{ passive: true }});
  window.addEventListener('touchstart', stopScroll, {{ passive: true }});
}})();
(function(){{
  var els = document.querySelectorAll('.rv-reveal');
  if ('IntersectionObserver' in window) {{
    var io = new IntersectionObserver(function(entries){{
      entries.forEach(function(e){{ if (e.isIntersecting) {{ e.target.classList.add('is-visible'); io.unobserve(e.target); }} }});
    }}, {{ threshold: 0.14 }});
    els.forEach(function(el){{ io.observe(el); }});
  }} else {{ els.forEach(function(el){{ el.classList.add('is-visible'); }}); }}
}})();
""".strip()

        def _arch(name: str, img: str, delay: int, gid: str) -> str:
            inner = (
                f'<img src="{html.escape(img)}" alt="{html.escape(name)}" class="ud-arch-img" />'
                if img
                else f'<div class="ud-arch-mono">{html.escape(name[:1].upper() or "A")}</div>'
            )
            return f"""
            <div class="ud-arch-wrap" style="--ud-delay:{delay}ms">
              <div class="ud-arch-frame">
                <svg viewBox="0 0 240 320" class="ud-arch-svg" aria-hidden="true">
                  <path d="M16,308 L16,132 Q16,98 34,82 Q44,62 64,54 Q76,34 98,28 Q112,14 120,10 Q128,14 142,28 Q164,34 176,54 Q196,62 206,82 Q224,98 224,132 L224,308 Z" fill="#faf6ef" stroke="#d4af37" stroke-width="6" />
                </svg>
                <div class="ud-arch-inner">{inner}</div>
              </div>
              <div class="ud-nameplate">{html.escape(name)}</div>
            </div>"""

        head_meta = MetadataService.build_head_meta(project, content, theme, public_url)
        style_link = f"<style>{css}</style>" if inline_assets else '<link rel="stylesheet" href="styles.css" />'
        script_tag = f"<script>{js}</script>" if inline_assets else '<script src="app.js"></script>'
        map_href = html.escape(str(content.get("mapUrl") or "#rv-sec-venue"))
        music_url = content.get("musicUrl")

        html_doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  {head_meta}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=DM+Sans:wght@400;500;600&family=Dancing+Script:wght@600&family=Great+Vibes&family=Rozha+One&family=Tiro+Devanagari+Hindi&display=swap" rel="stylesheet" />
  {style_link}
</head>
<body data-rv-hero="{html.escape(hero_entrance)}" data-rv-card-reveal="{html.escape(card_reveal)}" data-rv-scroll="{html.escape(scroll_entrance)}" data-rv-accent="{html.escape(card_accent)}" data-rv-countdown="{html.escape(countdown_tick)}">
  {f'<audio id="ud-audio" src="{html.escape(str(music_url))}" loop preload="none"></audio>' if music_url else ''}
  <section class="ud-hero" id="rv-sec-hero">
    <p class="ud-hindi">{html.escape(content.get('hindiBlessing') or 'ॐ श्री गणेशाय नमः')}</p>
    <p class="ud-eyebrow">{html.escape(content.get('heroLocationLabel') or 'Udaipur · City of Lakes')}</p>
    <div class="ud-arches">
      {_arch(groom, groom_img, 0, 'g')}
      <div class="ud-lotus-crest" aria-hidden="true">✦</div>
      {_arch(bride, bride_img, 600, 'b')}
    </div>
  </section>
  <section class="ud-intro rv-reveal" id="rv-sec-couple">
    <p class="ud-eyebrow" style="color:var(--royal-blue)">{html.escape(content.get('announcement') or 'Together with their families')}</p>
    <h1 class="ud-names">{html.escape(groom)} <span>&amp;</span> {html.escape(bride)}</h1>
    <div class="ud-pill-grid">
      <a href="#rv-sec-events" class="ud-pill ud-pill--fill">View Events</a>
      <a href="{map_href}" class="ud-pill ud-pill--outline">Venue Map</a>
      <a href="#rv-sec-moments" class="ud-pill ud-pill--outline">Our Story</a>
      <a href="#udaipur-rsvp" class="ud-pill ud-pill--fill">RSVP</a>
    </div>
  </section>
  <section class="ud-split rv-reveal" id="rv-sec-events">
    <div class="ud-mandap-art">
      {f'<img src="{html.escape(primary_ev_img)}" alt="{html.escape(str(primary_ev.get("name", "")))}" style="width:100%;height:100%;object-fit:cover" />' if primary_ev_img else f'<div style="padding:20px;color:#faf6ef;font-weight:600">{html.escape(str(primary_ev.get("venue", "")))}</div>'}
    </div>
    <div class="ud-event-panel">
      <span class="ud-eyebrow" style="color:var(--royal-blue);margin:0 0 6px">Wedding Ceremony</span>
      <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2rem;margin-bottom:12px">{html.escape(str(primary_ev.get('name', '')))}</h2>
      <p>{html.escape(str(primary_ev.get('date', '')))} · {html.escape(str(primary_ev.get('time', '')))}</p>
      <p style="margin-top:6px;opacity:0.8">{html.escape(str(primary_ev.get('venue', '')))}</p>
    </div>
  </section>
  <section class="ud-moments rv-reveal" id="rv-sec-moments">
    <p class="ud-eyebrow" style="color:var(--periwinkle)">{html.escape(content.get('momentsSubtitle') or 'Captured Forever')}</p>
    <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2.4rem">{html.escape(content.get('momentsTitle') or 'Our Moments')}</h2>
    <div class="ud-stage">
      <button type="button" class="ud-peek ud-peek--left" id="ud-peek-prev"><img id="ud-peek-prev-img" src="" alt="" /></button>
      <div class="ud-polaroid">
        <img id="ud-main-img" src="{html.escape(moments[0]['imageUrl'])}" alt="{html.escape(moments[0]['caption'])}" />
        <p class="ud-polaroid-cap" id="ud-main-cap">{html.escape(moments[0]['caption'])}</p>
      </div>
      <button type="button" class="ud-peek ud-peek--right" id="ud-peek-next"><img id="ud-peek-next-img" src="" alt="" /></button>
      <button type="button" class="ud-nav-btn ud-nav-btn--prev" id="ud-prev">&#8249;</button>
      <button type="button" class="ud-nav-btn ud-nav-btn--next" id="ud-next">&#8250;</button>
    </div>
    <p class="ud-counter" id="ud-counter">1/{len(moments)}</p>
  </section>
  <footer class="ud-rsvp rv-reveal" id="udaipur-rsvp">
    <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2.1rem;color:var(--gold)">{html.escape(content.get('rsvpHeading') or 'Kindly RSVP')}</h2>
    <p style="margin-top:8px;color:var(--periwinkle)">{html.escape(groom)} &amp; {html.escape(bride)} · {html.escape(project.venue_name or '')}</p>
  </footer>
  <button type="button" class="ud-float-left" id="ud-play-btn" aria-label="Play auto-scroll and music">&#9654;</button>
  <a href="#udaipur-rsvp" class="ud-float-rsvp">RSVP</a>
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
        use_root_url: Optional[bool] = None,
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
        if use_root_url is not None:
            project.use_root_url = use_root_url
        elif project.use_root_url is None:
            project.use_root_url = False

        host_res = self.provider.publish(project, slug, project.public_base_url, bool(project.use_root_url))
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
