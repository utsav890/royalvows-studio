import type { Project, WebsiteThemeConfig, WebsiteContentConfig } from '@/types';
import { generateUdaipurStandaloneHtml } from './udaipurExporter';
import { generateAnimationStylesheet } from './animationEngine';
import { DEFAULT_ANIMATIONS } from './defaults';
import { sanitizeCustomHtml, scopeSectionCss } from './CinematicElements';
import { generateMobileOverridesCss } from './designDocument';

/** Map of known Google Fonts to their available weights for optimal loading */
const GOOGLE_FONT_WEIGHTS: Record<string, string> = {
  'Cinzel': '500;600;700',
  'Cormorant Garamond': 'ital,wght@0,500;0,600;0,700;1,500',
  'DM Sans': '400;500;600',
  'Great Vibes': '',
  'Playfair Display': 'ital,wght@0,500;0,600;0,700;1,500',
  'Poppins': '400;500;600',
  'Tiro Devanagari Hindi': '',
  'Noto Sans Gurmukhi': '400;600',
  'Noto Serif Bengali': '400;600',
  'Noto Serif Tamil': '400;600',
  'Dancing Script': '600',
  'Rozha One': '',
  'Inter': '400;500;600;700',
  'Montserrat': '400;500;600;700',
  'Lora': '400;500;600;700',
  'Merriweather': '400;700;900',
  'Libre Baskerville': '400;700',
  'Josefin Sans': '400;600;700',
  'Quicksand': '400;500;600;700',
  'Nunito': '400;600;700',
  'Raleway': '400;500;600;700',
};

/** Build Google Fonts <link> href from a set of font families */
function buildGoogleFontsHref(fontFamilies: Set<string>): string {
  const families = Array.from(fontFamilies)
    .filter((f) => f && f !== 'Georgia' && f !== 'serif' && f !== 'sans-serif' && f !== 'system-ui')
    .map((f) => {
      const weights = GOOGLE_FONT_WEIGHTS[f] || '400;500;600;700';
      return weights ? `${f.replace(/\s+/g, '+')}:${weights}` : f.replace(/\s+/g, '+');
    })
    .join('&family=');
  return families ? `https://fonts.googleapis.com/css2?family=${families}&display=swap` : '';
}

/** Collect all font families used in theme, content, and section meta */
function collectFontFamilies(theme: WebsiteThemeConfig, content: WebsiteContentConfig): Set<string> {
  const fonts = new Set<string>();
  if (theme.headingFont) fonts.add(theme.headingFont);
  if (theme.bodyFont) fonts.add(theme.bodyFont);
  if (theme.blessingFont) fonts.add(theme.blessingFont);
  // Countdown fonts from section meta
  content.sections.forEach((s) => {
    if (s.countdownNumberFont) fonts.add(s.countdownNumberFont);
    if (s.countdownLabelFont) fonts.add(s.countdownLabelFont);
  });
  // Fonts from element styles
  Object.values(content.elementStyles || {}).forEach((st) => {
    if (st.fontFamily) fonts.add(st.fontFamily);
    if (st.tablet?.fontFamily) fonts.add(st.tablet.fontFamily);
    if (st.mobile?.fontFamily) fonts.add(st.mobile.fontFamily);
  });
  return fonts;
}



// Global calendar functions (defined in exported HTML vanilla JS)
declare global {
  interface Window {
    buildGoogleCalendarUrlVanilla: (event: any, coupleNames: string) => string;
    downloadEventIcsVanilla: (event: any, coupleNames: string) => void;
  }
}

export interface ExportValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateProjectForExport(
  project: Project,
  content: WebsiteContentConfig
): ExportValidationResult {
  const errors: string[] = [];
  if (!project.bride_name?.trim()) errors.push('Bride name is required.');
  if (!project.groom_name?.trim()) errors.push('Groom name is required.');
  if (!project.venue_name?.trim()) errors.push('Venue name is required.');
  if (!content.events || content.events.length === 0) {
    errors.push('Add at least one wedding event.');
  }
  return { valid: errors.length === 0, errors };
}

function escapeHtml(str: string | undefined | null): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Builds a complete, standalone guest-ready `index.html` from saved project data.
 * Zero dashboard controls, zero backend dependency, full SEO & Open Graph tags.
 */
export function generateStandaloneHtml(
  project: Project,
  theme: WebsiteThemeConfig,
  content: WebsiteContentConfig,
  assetOverrides: Record<string, string> = {}
): string {
  if (theme.layoutVariant === 'udaipur-blue-city' || theme.templateId === 'udaipur-blue-city') {
    return generateUdaipurStandaloneHtml(project, theme, content, assetOverrides);
  }
  const bride = project.bride_name || 'Bride';
  const groom = project.groom_name || 'Groom';
  const title = `${bride} & ${groom} — Wedding Invitation`;
  const desc = `${content.announcement} · ${project.wedding_date || ''} · ${project.venue_name || ''}`;
  const ogImg =
    assetOverrides.couple ||
    content.couplePhotoUrl ||
    content.moments[0]?.imageUrl ||
    '';

  const spacingPad =
    theme.sectionSpacing === 'compact'
      ? '48px'
      : theme.sectionSpacing === 'spacious'
        ? '96px'
        : '72px';

  const resolveAsset = (key: string, original?: string) =>
    assetOverrides[key] || original || '';

  const isoTarget = project.wedding_date
    ? `${project.wedding_date}T${project.wedding_time || '18:30'}:00`
    : '2027-02-14T18:30:00';

  const coupleNames = `${bride} & ${groom}`;

  const buildGcalHref = (ev: any) => {
    try {
      const d = new Date(`${ev.date}T${ev.time || '00:00'}:00`);
      if (isNaN(d.getTime())) return '';
      const start = d.toISOString().replace(/[-:]/g, '').split('.')[0];
      const end = new Date(d.getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').split('.')[0];
      return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.name + ' \u2013 ' + coupleNames) + '&dates=' + start + '/' + end + '&location=' + encodeURIComponent(ev.venue || '') + '&details=' + encodeURIComponent([ev.description, ev.venue ? 'Venue: ' + ev.venue : '', ev.date ? 'Date: ' + ev.date + ' at ' + (ev.time || 'TBD') : ''].filter(Boolean).join('\n'));
    } catch { return ''; }
  };

  const buildIcsOnClick = (ev: any) => "downloadEventIcsVanilla(" + JSON.stringify(ev).replace(/"/g, '&quot;') + ", '" + coupleNames + "')";

  const initials = `${bride.charAt(0).toUpperCase()} &amp; ${groom.charAt(0).toUpperCase()}`;
  const anim = {
    openingGate: content.animations?.openingGate || (content.enableVeilIntro === false ? 'skip' : 'royal-doors'),
    heroEntrance: content.animations?.heroEntrance || 'majestic-bloom',
    cardRevealStyle: content.animations?.cardRevealStyle || 'fade-reveal',
    scrollEntrance: content.animations?.scrollEntrance || 'fade-up',
    cardAccentEffect: content.animations?.cardAccentEffect || 'none',
    ambientParticles:
      content.animations?.ambientParticles ||
      (content.enableFloatingPetals === false ? 'off' : 'gold-sparkles'),
    backgroundAmbience: content.animations?.backgroundAmbience || 'subtle-glow',
    sectionTransition: content.animations?.sectionTransition || 'royal-curtain',
    countdownTick: content.animations?.countdownTick || 'static',
  };
  const particleColors =
    anim.ambientParticles === 'marigold-petals'
      ? ['#f58220', '#fbbf24', '#ea580c']
      : anim.ambientParticles === 'rose-petals'
        ? ['#e11d48', '#fb7185', '#fda4af']
        : anim.ambientParticles === 'jasmine-blossoms'
          ? ['#FAF6EE', '#FEF3C7', '#E2E8F0']
          : anim.ambientParticles === 'royal-confetti'
            ? ['#286fd1', '#f58220', '#d4af37']
            : ['#C5A059', '#E8CFA0', '#D4AF37'];
  const particleShape =
    anim.ambientParticles === 'gold-sparkles'
      ? 'width:8px;height:8px;border-radius:9999px;box-shadow:0 0 8px currentColor'
      : anim.ambientParticles === 'royal-confetti'
        ? 'width:8px;height:12px;border-radius:2px'
        : 'width:10px;height:14px;border-radius:60% 40% 70% 30%';
  const petalsHtml =
    content.enableFloatingPetals !== false && anim.ambientParticles !== 'off'
      ? `<div class="rv-petals" aria-hidden="true">
          <span class="rv-petal" style="left:8%;--pd:6.8s;--pdelay:0s;background:${particleColors[0]};color:${particleColors[0]};${particleShape}"></span>
          <span class="rv-petal" style="left:24%;--pd:8.2s;--pdelay:1.4s;background:${particleColors[1]};color:${particleColors[1]};${particleShape}"></span>
          <span class="rv-petal" style="left:48%;--pd:7.4s;--pdelay:0.6s;background:${particleColors[2]};color:${particleColors[2]};${particleShape}"></span>
          <span class="rv-petal" style="left:72%;--pd:8.6s;--pdelay:2.1s;background:${particleColors[0]};color:${particleColors[0]};${particleShape}"></span>
          <span class="rv-petal" style="left:89%;--pd:7.0s;--pdelay:1.0s;background:${particleColors[1]};color:${particleColors[1]};${particleShape}"></span>
        </div>`
      : '';

  const ribbonDividerHtml = `
    <div class="rv-ribbon-divider" aria-hidden="true">
      <div class="rv-ribbon-tab"></div>
      <div class="rv-ribbon-seal">✦</div>
      <div class="rv-ribbon-line"></div>
      <div class="rv-ribbon-pearl"></div>
    </div>`;

  // Save the Date Calendar computation
  const rawDate = project.wedding_date || '2027-02-14';
  const parsedDate = new Date(`${rawDate}T00:00:00`);
  const validDate = Number.isNaN(parsedDate.getTime()) ? new Date(2027, 1, 14) : parsedDate;
  const calYear = validDate.getFullYear();
  const calMonth = validDate.getMonth();
  const calDay = validDate.getDate();
  const calMonthName = validDate.toLocaleString('en-US', { month: 'long' });
  const calFirstDay = new Date(calYear, calMonth, 1).getDay();
  const calDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calCellsHtml = [
    ...Array.from({ length: calFirstDay }, () => '<div></div>'),
    ...Array.from({ length: calDaysInMonth }, (_, i) => {
      const d = i + 1;
      return d === calDay
        ? `<div class="rv-cal-day rv-cal-day--wed"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27s-10-6.2-10-13.2C6 9.8 9.2 7 12.4 7c2 0 3.1 1 3.6 2 .5-1 1.6-2 3.6-2C22.8 7 26 9.8 26 13.8 26 20.8 16 27 16 27z" fill="rgba(197,160,89,0.22)" stroke="#0F4C5C" stroke-width="1.6"/></svg><span>${d}</span></div>`
        : `<div class="rv-cal-day"><span>${d}</span></div>`;
    }),
  ].join('');

  const sectionHtmlMap: Record<string, string> = {
    hero: `
      <section class="rv-hero" id="rv-sec-hero">
        <div class="rv-hero-grain" aria-hidden="true"></div>
        <svg viewBox="0 0 240 240" class="rv-hero-mandala" aria-hidden="true">
          <circle cx="120" cy="120" r="110" fill="none" stroke="#E8CFA0" stroke-width="1" stroke-dasharray="4 4"/>
          <circle cx="120" cy="120" r="84" fill="none" stroke="#C5A059" stroke-width="1.2"/>
          <circle cx="120" cy="120" r="56" fill="none" stroke="#E8CFA0" stroke-width="0.9"/>
        </svg>
        ${petalsHtml}
        <div class="rv-particles" aria-hidden="true"></div>
        <div class="rv-arch rv-arch-shimmer" style="position:relative;z-index:2">
          <div class="rv-arch-crest">ॐ</div>
          <p class="rv-kicker" data-rv-drag="hero-announcement">${escapeHtml(content.announcement)}</p>
          <h1 class="rv-couple" data-rv-drag="hero-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h1>
          <div class="rv-divider"><span></span><i>✦</i><span></span></div>
          <p class="rv-date" data-rv-drag="hero-date">${escapeHtml(project.wedding_date || 'Date TBD')}${project.wedding_time ? ` · ${escapeHtml(project.wedding_time)}` : ''}</p>
          <p class="rv-venue" data-rv-drag="hero-venue">${escapeHtml(project.venue_name || '')}</p>
        </div>
        <a href="#sec-next" class="rv-scroll" style="z-index:2">Scroll ↓</a>
      </section>
      <div id="sec-next"></div>
    `,
    blessings: `
      <section class="rv-section rv-blessings rv-reveal" id="rv-sec-blessings">
        <div class="rv-container">
          ${resolveAsset('blessing', content.blessingImageUrl)
        ? `<img src="${escapeHtml(resolveAsset('blessing', content.blessingImageUrl))}" alt="Blessings" class="rv-blessing-img" />`
        : `<div class="rv-crest">ॐ</div>`
      }
          <h2 class="rv-hindi">${escapeHtml(content.hindiBlessing)}</h2>
          <p class="rv-muted">${escapeHtml(content.blessingSubtitle)}</p>
        </div>
      </section>
    `,
    couple: `
      <section class="rv-section rv-couple-intro rv-reveal" id="rv-sec-couple">
        <div class="rv-container">
          <span class="rv-eyebrow">The Couple</span>
          <h2 class="rv-heading">${escapeHtml(bride)} &amp; ${escapeHtml(groom)}</h2>
          <div class="rv-divider"><span></span><i>❖</i><span></span></div>
          <div class="rv-couple-grid">
            <div class="rv-person-card">
              ${resolveAsset('bride', content.bridePhotoUrl)
        ? `<img src="${escapeHtml(resolveAsset('bride', content.bridePhotoUrl))}" alt="${escapeHtml(bride)}" class="rv-portrait" />`
        : `<div class="rv-portrait rv-portrait--placeholder">${escapeHtml(bride[0] || 'B')}</div>`
      }
              <h3>${escapeHtml(bride)}</h3>
              <p>${escapeHtml(content.brideIntro)}</p>
            </div>
            <div class="rv-person-card">
              ${resolveAsset('groom', content.groomPhotoUrl)
        ? `<img src="${escapeHtml(resolveAsset('groom', content.groomPhotoUrl))}" alt="${escapeHtml(groom)}" class="rv-portrait" />`
        : `<div class="rv-portrait rv-portrait--placeholder">${escapeHtml(groom[0] || 'G')}</div>`
      }
              <h3>${escapeHtml(groom)}</h3>
              <p>${escapeHtml(content.groomIntro)}</p>
            </div>
          </div>
        </div>
      </section>
    `,
    events: `
      <section class="rv-section rv-events" id="rv-sec-events" style="position:relative;overflow:hidden">
        ${petalsHtml}
        <div class="rv-container" style="position:relative;z-index:2">
          <span class="rv-eyebrow">Wedding Festivities</span>
          <h2 class="rv-heading">Celebration Schedule</h2>
          <div class="rv-divider"><span></span><i>❖</i><span></span></div>
          <div class="rv-events-grid">
            ${content.events
          .map(
            (ev, idx) => `
              <article class="rv-event-card rv-reveal ${content.events.length % 2 === 1 && idx === content.events.length - 1 ? 'rv-event-card--center' : ''
            }" style="--rv-delay:${idx * 120}ms;${ev.background ? `background:${escapeHtml(ev.background)}` : ''}">
                ${content.enableCardVeil !== false
              ? `<div class="rv-card-veil" onclick="event.stopPropagation();this.classList.add('rv-card-veil--lifted')"><span>Tap to unveil</span></div>`
              : ''
            }
                ${ev.imageUrl
              ? `<img class="rv-event-img" src="${escapeHtml(resolveAsset('event-' + idx, ev.imageUrl))}" alt="${escapeHtml(ev.name)}" />`
              : `<div class="rv-event-badge">✦</div>`
            }
                <h3>${escapeHtml(ev.name)}</h3>
                <span class="rv-event-pill">${escapeHtml(ev.date)} \u00b7 ${escapeHtml(ev.time)}</span>
                <p class="rv-event-venue">📍 ${escapeHtml(ev.venue)}</p>
                ${ev.description ? `<p class="rv-event-desc">${escapeHtml(ev.description)}</p>` : ''}
                <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(197,160,89,0.3);display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
                  <a href="${buildGcalHref(ev)}" target="_blank" rel="noopener noreferrer" class="rv-btn" style="font-size:0.78rem;padding:8px 16px;display:inline-flex;align-items:center;gap:6px">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    Google Calendar
                  </a>
                  <button type="button" class="rv-btn" style="font-size:0.78rem;padding:8px 16px;display:inline-flex;align-items:center;gap:6px;background:var(--secondary);color:var(--primary);border:1px solid var(--secondary)" onclick="${buildIcsOnClick(ev)}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Add .ics
                  </button>
                </div>
              </article>
            `
          )
          .join('')}
          </div>
        </div>
      </section>
    `,
    venue: `
      <section class="rv-section rv-venue-sec rv-reveal" id="rv-sec-venue">
        <div class="rv-container">
          <div class="rv-card-box">
            <span class="rv-eyebrow">Venue &amp; Location</span>
            <h2 class="rv-heading">${escapeHtml(project.venue_name || 'Wedding Venue')}</h2>
            <p class="rv-muted">${escapeHtml(project.venue_address || '')}</p>
            ${content.mapUrl
        ? `<a class="rv-btn" href="${escapeHtml(content.mapUrl)}" target="_blank" rel="noopener noreferrer">Get Directions</a>`
        : ''
      }
          </div>
        </div>
      </section>
    `,
    countdown: `
      <section class="rv-section rv-countdown-sec rv-reveal" id="rv-sec-countdown">
        <div class="rv-container">
          <span class="rv-eyebrow">Counting Down</span>
          <h2 class="rv-heading">Until We Say I Do</h2>
          <div class="rv-countdown" data-target="${escapeHtml(isoTarget)}">
            <div><span id="rv-d">00</span><small>Days</small></div>
            <div><span id="rv-h">00</span><small>Hours</small></div>
            <div><span id="rv-m">00</span><small>Minutes</small></div>
            <div><span id="rv-s">00</span><small>Seconds</small></div>
          </div>
          <div class="rv-cal-card">
            <div class="rv-cal-seal">✦</div>
            <p class="rv-eyebrow" style="margin-bottom:2px">Save the Date</p>
            <h3 style="font-family:var(--font-head);font-size:1.35rem;color:var(--primary);margin-bottom:12px">${escapeHtml(calMonthName)} ${calYear}</h3>
            <div class="rv-cal-grid rv-cal-head"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
            <div class="rv-cal-grid">${calCellsHtml}</div>
            <button type="button" class="rv-btn" id="rv-ics-btn" style="font-size:0.78rem;padding:9px 20px;border:1px solid #C5A059;cursor:pointer">Add to calendar</button>
          </div>
        </div>
      </section>
    `,
    family: `
      <section class="rv-section rv-family rv-reveal" id="rv-sec-family">
        <div class="rv-container">
          <div class="rv-card-box">
            <span class="rv-eyebrow">With Warmth</span>
            <h2 class="rv-heading">Family Invitation</h2>
            <div class="rv-divider"><span></span><i>✦</i><span></span></div>
            <p class="rv-family-msg">${escapeHtml(project.invitation_message || content.closingBlessing)}</p>
            <p class="rv-family-names">${escapeHtml(content.brideFamily)} &amp; ${escapeHtml(content.groomFamily)}</p>
            <p class="rv-muted">${escapeHtml(content.closingBlessing)}</p>
          </div>
        </div>
      </section>
    `,
    footer: `
      <footer class="rv-footer" id="rv-sec-footer">
        <div class="rv-container">
          <h2 class="rv-couple-sm">${escapeHtml(bride)} &amp; ${escapeHtml(groom)}</h2>
          <p>${escapeHtml(project.wedding_date || '')}</p>
          <p class="rv-muted-light">${escapeHtml(content.thankYouMessage)}</p>
        </div>
      </footer>
    `,
  };

  const dividerAfter = new Set(['hero', 'couple', 'venue', 'family']);
  const enabledSections = content.sections.filter((s) => s.enabled && s.id !== 'moments');
  const renderedSections = enabledSections
    .map((s) => {
      if (sectionHtmlMap[s.id]) {
        return sectionHtmlMap[s.id] + (dividerAfter.has(s.id) ? ribbonDividerHtml : '');
      }
      if (String(s.id).startsWith('custom-')) {
        const img = resolveAsset(`custom-${s.id}`, s.imageUrl);
        const bgVal = s.background?.trim();
        const bgCss = bgVal
          ? bgVal.startsWith('url(')
            ? `background-image:${bgVal};background-size:cover;background-position:center;`
            : bgVal.startsWith('/') || bgVal.startsWith('http') || bgVal.startsWith('data:image')
              ? `background-image:url('${escapeHtml(bgVal)}');background-size:cover;background-position:center;`
              : `background:${escapeHtml(bgVal)};`
          : '';
        const textCss = s.textColor ? `color:${escapeHtml(s.textColor)};` : '';
        const isDark = s.textColor === '#faf6ef' || s.textColor === '#FAF6EF' || s.textColor === '#f7f4ec';
        return `
        <section class="rv-section rv-reveal" id="rv-sec-${escapeHtml(s.id)}" style="position:relative;${bgCss}${textCss}">
          ${(s.overlayOpacity ?? 0) > 0 ? `<div aria-hidden="true" style="position:absolute;inset:0;background:rgba(10,14,24,${s.overlayOpacity});pointer-events:none"></div>` : ''}
          <div class="rv-container" style="position:relative;z-index:1">
            <div class="rv-card-box" style="${isDark ? 'background:rgba(0,0,0,0.28);backdrop-filter:blur(6px);' : ''}">
              ${s.badgeText ? `<span data-rv-drag="${escapeHtml(s.id)}-badge" style="display:inline-block;margin-bottom:10px;padding:4px 12px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;background:rgba(212,175,55,0.2);color:inherit">${escapeHtml(s.badgeText)}</span>` : ''}
              ${s.subtitle ? `<span data-rv-drag="${escapeHtml(s.id)}-subtitle" class="rv-eyebrow">${escapeHtml(s.subtitle)}</span>` : ''}
              <h2 data-rv-drag="${escapeHtml(s.id)}-title" class="rv-heading">${escapeHtml(s.label)}</h2>
              <div class="rv-divider"><span></span><i>✦</i><span></span></div>
              ${img ? `<img data-rv-drag="${escapeHtml(s.id)}-image" src="${escapeHtml(img)}" alt="${escapeHtml(s.label)}" style="width:100%;max-width:420px;height:220px;object-fit:cover;border-radius:12px;border:1px solid var(--secondary);margin:0 auto 14px;display:block" />` : ''}
              ${s.body ? `<p data-rv-drag="${escapeHtml(s.id)}-body" class="rv-muted" style="${isDark ? 'color:inherit;opacity:0.9;' : ''}">${escapeHtml(s.body)}</p>` : ''}
              ${s.ctaLabel && s.ctaUrl ? `<a data-rv-drag="${escapeHtml(s.id)}-cta" class="rv-btn" href="${escapeHtml(s.ctaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.ctaLabel)}</a>` : ''}
            </div>
          </div>
        </section>`;
      }
      return '';
    })
    .join('\n');

  const skipIntroBtn = `<button type="button" onclick="event.stopPropagation();rvLiftVeil()" aria-label="Skip Intro" style="position:absolute;top:14px;right:14px;z-index:20;padding:7px 14px;border-radius:999px;background:rgba(0,0,0,0.48);color:#F8EBD5;border:1px solid rgba(200,164,93,0.75);font-size:10px;letter-spacing:0.16em;text-transform:uppercase;font-weight:600;cursor:pointer">Skip Intro</button>`;
  const veilIntroHtml =
    content.enableVeilIntro && anim.openingGate !== 'skip'
      ? anim.openingGate === 'royal-doors'
        ? `<div id="rv-veil-intro" class="rv-veil-intro" onclick="event.preventDefault();rvLiftVeil()">
            ${skipIntroBtn}
            <div class="rv-door-left"></div>
            <div class="rv-door-right"></div>
            <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px;max-width:360px">
              <p class="rv-veil-blessing">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
              <p class="rv-veil-kicker">${escapeHtml(groom)} &amp; ${escapeHtml(bride)} &mdash; Royal Wedding Invitation</p>
              <div class="rv-veil-seal" style="margin:14px auto">${initials}</div>
              <h2 class="rv-veil-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
              <button type="button" class="rv-veil-pull" style="margin-top:16px" onclick="event.stopPropagation();rvLiftVeil()">Open Palace Doors</button>
            </div>
          </div>`
        : anim.openingGate === 'golden-curtain'
          ? `<div id="rv-veil-intro" class="rv-veil-intro" onclick="event.preventDefault();rvLiftVeil()">
              ${skipIntroBtn}
              <div class="rv-door-left" style="background:repeating-linear-gradient(90deg,#520D20 0px,#6D142C 18px,#3B0917 36px,#7A1A34 52px);border-color:#E8CFA0"></div>
              <div class="rv-door-right" style="background:repeating-linear-gradient(90deg,#520D20 0px,#6D142C 18px,#3B0917 36px,#7A1A34 52px);border-color:#E8CFA0"></div>
              <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px;max-width:360px">
                <p class="rv-veil-blessing">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                <div class="rv-veil-seal" style="margin:14px auto">${initials}</div>
                <h2 class="rv-veil-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                <button type="button" class="rv-veil-pull" style="margin-top:16px" onclick="event.stopPropagation();rvLiftVeil()">Part the Curtains</button>
              </div>
            </div>`
          : anim.openingGate === 'peacock-feather'
            ? `<div id="rv-veil-intro" class="rv-veil-intro" style="background:radial-gradient(circle at 50% 45%,#0D4B5C 0%,#072936 65%,#03151C 100%)" onclick="event.preventDefault();rvLiftVeil()">
                ${skipIntroBtn}
                <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:28px;max-width:360px;border-radius:24px;background:rgba(7,41,54,0.82);border:1px solid rgba(200,164,93,0.7)">
                  <p class="rv-veil-blessing">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                  <p class="rv-veil-kicker">Peacock Feather Unfurl</p>
                  <h2 class="rv-veil-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                  <button type="button" class="rv-veil-pull" style="margin-top:16px" onclick="event.stopPropagation();rvLiftVeil()">Unfurl Invitation</button>
                </div>
              </div>`
            : anim.openingGate === 'floral-gate' || anim.openingGate === 'marigold-arch'
              ? `<div id="rv-veil-intro" class="rv-veil-intro" style="background:linear-gradient(180deg,#FDF6E9 0%,#F7E8CF 55%,#EED5AE 100%)" onclick="event.preventDefault();rvLiftVeil()">
                  ${skipIntroBtn}
                  <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px;max-width:360px">
                    <p class="rv-veil-blessing" style="color:#520D20">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                    <p class="rv-veil-kicker" style="color:#8A5A1E">Floral Garland Welcome</p>
                    <h2 class="rv-veil-names" style="color:#520D20">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                    <button type="button" class="rv-veil-pull" style="margin-top:16px;background:#520D20;color:#F8EBD5" onclick="event.stopPropagation();rvLiftVeil()">Enter the Celebration</button>
                  </div>
                </div>`
              : anim.openingGate === 'mandala-reveal' || anim.openingGate === 'lotus-bloom'
                ? `<div id="rv-veil-intro" class="rv-veil-intro" style="background:radial-gradient(circle at center,#3A101E 0%,#1E0810 75%)" onclick="event.preventDefault();rvLiftVeil()">
                    ${skipIntroBtn}
                    <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px;max-width:360px">
                      <p class="rv-veil-blessing">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                      <div class="rv-veil-seal" style="margin:14px auto">${initials}</div>
                      <h2 class="rv-veil-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                      <button type="button" class="rv-veil-pull" style="margin-top:16px" onclick="event.stopPropagation();rvLiftVeil()">Reveal Invitation</button>
                    </div>
                  </div>`
                : anim.openingGate === 'soft-fade'
                  ? `<div id="rv-veil-intro" class="rv-veil-intro" style="background:radial-gradient(circle at 50% 45%,#FBF7F0 0%,#EFE4CF 100%)" onclick="event.preventDefault();rvLiftVeil()">
                      ${skipIntroBtn}
                      <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px;max-width:360px">
                        <p class="rv-veil-blessing" style="color:#520D20">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                        <h2 class="rv-veil-names" style="color:#520D20">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                        <button type="button" class="rv-veil-pull" style="margin-top:16px;background:#520D20;color:#F8EBD5" onclick="event.stopPropagation();rvLiftVeil()">Open Invitation</button>
                      </div>
                    </div>`
                  : anim.openingGate === 'wax-envelope'
                    ? `<div id="rv-veil-intro" class="rv-veil-intro" onclick="event.preventDefault();rvLiftVeil()">
                        ${skipIntroBtn}
                        <div class="rv-env-top"></div>
                        <div class="rv-env-bottom"></div>
                        <div style="position:relative;z-index:2;margin:auto;text-align:center;padding:24px">
                          <p class="rv-veil-kicker" style="color:#0F4C5C">${escapeHtml(groom)} &amp; ${escapeHtml(bride)} &mdash; You Are Cordially Invited</p>
                          <button type="button" class="rv-veil-seal" style="margin:14px auto;background:radial-gradient(circle at 30% 30%,#B91C1C,#7F1D1D 70%,#450A0A);color:#FBF7F0;cursor:pointer" onclick="event.stopPropagation();rvLiftVeil()">${initials}</button>
                          <h2 class="rv-veil-names" style="color:#0F4C5C">${escapeHtml(bride)} &amp; ${escapeHtml(groom)}</h2>
                          <p style="font-size:0.72rem;letter-spacing:0.18em;text-transform:uppercase;color:#0F4C5C;margin-top:8px">Tap wax seal to open</p>
                        </div>
                      </div>`
                    : `<div id="rv-veil-intro" class="rv-veil-intro" onclick="event.preventDefault();rvLiftVeil()">
                        ${skipIntroBtn}
                        <div class="rv-veil-pleats"></div>
              <div class="rv-veil-frame">
                <div class="rv-veil-top">
                  <p class="rv-veil-blessing">${escapeHtml(content.hindiBlessing || 'श्री गणेशाय नमः')}</p>
                  <p class="rv-veil-kicker">${escapeHtml(groom)} &amp; ${escapeHtml(bride)} &mdash; Royal Wedding Invitation</p>
                  <h2 class="rv-veil-names">${escapeHtml(bride)} <span>&amp;</span> ${escapeHtml(groom)}</h2>
                  <p class="rv-veil-meta">${escapeHtml(project.wedding_date || 'Date TBD')} · ${escapeHtml(project.venue_name || 'Udaipur, Rajasthan')}</p>
                </div>
                <div class="rv-veil-center">
                  <div class="rv-veil-ribbon"><div class="rv-veil-seal">${initials}</div></div>
                  <svg viewBox="0 0 320 64" class="rv-veil-pearls" aria-hidden="true">
                    <path d="M20,6 Q90,52 160,18 Q230,52 300,6" fill="none" stroke="#FBF7F0" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>
                    <path d="M44,10 Q160,60 276,10" fill="none" stroke="#E8CFA0" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 10"/>
                  </svg>
                  <button type="button" class="rv-veil-pull" onclick="event.stopPropagation();rvLiftVeil()">Pull the pearls to open</button>
                </div>
                <div class="rv-veil-bottom">
                  <button type="button" class="rv-veil-skip" onclick="event.stopPropagation();rvLiftVeil()">Skip opening</button>
                </div>
              </div>
            </div>`
      : '';

  const menuItemsHtml = enabledSections
    .map((s) => `<a href="#rv-sec-${escapeHtml(s.id)}" onclick="rvToggleMenu(false)">${escapeHtml(s.label)}</a>`)
    .join('');

  // Collect all font families for dynamic Google Fonts loading
  const fontFamilies = collectFontFamilies(theme, content);
  const googleFontsHref = buildGoogleFontsHref(fontFamilies);

  // Countdown typography from section meta (venue/countdown sections)
  const countdownSection = content.sections.find((s) => s.id === 'countdown' || s.id === 'venue');
  const cdNumberFont = countdownSection?.countdownNumberFont || theme.headingFont;
  const cdNumberSize = countdownSection?.countdownNumberSize || 'clamp(1.4rem, 5.5vw, 2.2rem)';
  const cdNumberColor = countdownSection?.countdownNumberColor || 'var(--secondary)';
  const cdLabelFont = countdownSection?.countdownLabelFont || theme.bodyFont;
  const cdLabelSize = countdownSection?.countdownLabelSize || 'clamp(0.56rem, 2.1vw, 0.72rem)';
  const cdLabelColor = countdownSection?.countdownLabelColor || 'var(--secondary)';
  const cdLayout = countdownSection?.countdownLayout || 'inline';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  ${ogImg ? `<meta property="og:image" content="${escapeHtml(ogImg)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  ${googleFontsHref ? `<link href="${googleFontsHref}" rel="stylesheet" />` : ''}
  <style>
    :root {
      --primary: ${theme.primaryColor};
      --secondary: ${theme.secondaryColor};
      --bg: ${theme.backgroundColor};
      --accent: ${theme.accentColor};
      --text: ${theme.textColor || '#291711'};
      --font-head: '${theme.headingFont}', Georgia, serif;
      --font-body: '${theme.bodyFont}', sans-serif;
      --font-blessing: '${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif;
      --font-countdown-number: '${cdNumberFont}', Georgia, serif;
      --font-countdown-label: '${cdLabelFont}', sans-serif;
      --cd-number-size: ${cdNumberSize};
      --cd-label-size: ${cdLabelSize};
      --cd-number-color: ${cdNumberColor};
      --cd-label-color: ${cdLabelColor};
      --cd-layout: ${cdLayout};
      --pad: ${spacingPad};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: clip; }
    body { font-family: var(--font-body); background: var(--bg); color: var(--text); line-height: 1.65; overflow-x: clip; font-size: clamp(0.92rem, 2.5vw, 1rem); }
    .rv-container { width: min(1000px, 92%); margin: 0 auto; text-align: center; }
    .rv-section { padding: var(--pad) 0; }
    .rv-eyebrow { display: block; font-size: 0.78rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--primary); font-weight: 600; margin-bottom: 6px; }
    .rv-heading { font-family: var(--font-head); font-size: clamp(1.75rem, 5vw, 3rem); color: var(--primary); font-weight: 600; overflow-wrap: anywhere; }
    .rv-hindi { font-family: var(--font-blessing); font-size: clamp(1.6rem, 5vw, 2.6rem); color: var(--primary); margin-bottom: 8px; }
    .rv-muted { color: #664835; font-size: clamp(0.88rem, 2.4vw, 0.95rem); max-width: 560px; margin: 8px auto 0; }
    .rv-divider { display: flex; align-items: center; gap: 12px; width: min(220px, 60%); margin: 16px auto; }
    .rv-divider span { flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--secondary), transparent); }
    .rv-divider i { font-style: normal; color: var(--secondary); }
    .rv-hero { min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 16px calc(48px + env(safe-area-inset-bottom)); background: radial-gradient(circle at 50% 32%, rgba(232,207,160,0.22) 0%, transparent 56%), radial-gradient(circle at top, var(--primary), #072730); color: var(--accent); text-align: center; position: relative; overflow: hidden; }
    .rv-hero-grain { position: absolute; inset: 0; opacity: 0.06; pointer-events: none; background-image: repeating-linear-gradient(45deg, #E8CFA0 0px, #E8CFA0 1px, transparent 1px, transparent 18px); }
    .rv-hero-mandala { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); width: min(440px, 90vw); height: min(440px, 90vw); opacity: 0.09; pointer-events: none; }
    .rv-arch { width: 100%; max-width: 580px; padding: clamp(36px, 8vw, 56px) clamp(18px, 5vw, 32px) clamp(28px, 6vw, 42px); border: 1.5px solid var(--secondary); border-radius: 280px 280px 20px 20px; background: rgba(7,39,48,0.48); box-shadow: 0 24px 60px rgba(0,0,0,0.45), inset 0 0 0 6px rgba(7,39,48,0.4), inset 0 0 0 7px var(--secondary); overflow: hidden; }
    @keyframes rvArchShimmer { 0% { transform: translateX(-130%) skewX(-18deg); } 100% { transform: translateX(230%) skewX(-18deg); } }
    .rv-arch-shimmer::before { content: ''; position: absolute; inset: 0; width: 45%; background: linear-gradient(90deg, transparent, rgba(232,207,160,0.24), transparent); animation: rvArchShimmer 5.5s ease-in-out infinite; pointer-events: none; z-index: 1; }
    .rv-arch-crest { width: 40px; height: 40px; margin: 0 auto 12px; border-radius: 50%; border: 1px solid var(--secondary); background: rgba(197,160,89,0.16); color: var(--secondary); display: flex; align-items: center; justify-content: center; font-family: var(--font-blessing); font-size: 1rem; }
    .rv-door-left, .rv-door-right { position: absolute; top: 0; bottom: 0; width: 50%; background: linear-gradient(135deg, #0A3540 0%, #0F4C5C 65%, #146073 100%); transition: transform 1.05s cubic-bezier(0.22,1,0.36,1); }
    .rv-door-left { left: 0; border-right: 2px solid #C5A059; }
    .rv-door-right { right: 0; border-left: 2px solid #C5A059; }
    .rv-veil-intro--lifted .rv-door-left { transform: translateX(-104%); }
    .rv-veil-intro--lifted .rv-door-right { transform: translateX(104%); }
    .rv-env-top, .rv-env-bottom { position: absolute; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, #FBF7F0 0%, #EFE5D3 100%); transition: transform 0.95s cubic-bezier(0.22,1,0.36,1); }
    .rv-env-top { top: 0; border-bottom: 2px solid #C5A059; }
    .rv-env-bottom { bottom: 0; border-top: 2px solid #C5A059; }
    .rv-veil-intro--lifted .rv-env-top { transform: translateY(-106%); }
    .rv-veil-intro--lifted .rv-env-bottom { transform: translateY(106%); }
    .rv-kicker { font-size: clamp(0.75rem, 2.4vw, 0.9rem); letter-spacing: 0.08em; color: rgba(250, 245, 236, 0.95); margin-bottom: 12px; }
    .rv-couple { font-family: var(--font-head); font-size: clamp(2.15rem, 8.5vw, 4.6rem); color: #FAF5EC; line-height: 1.1; overflow-wrap: anywhere; }
    .rv-couple span { color: #E8C67A; }
    .rv-date { font-family: var(--font-head); font-size: 1.3rem; color: rgba(250, 245, 236, 0.9); margin-top: 8px; }
    .rv-venue { font-size: 0.95rem; color: rgba(250, 245, 236, 0.9); margin-top: 4px; }
    .rv-scroll { position: absolute; bottom: 24px; color: var(--secondary); text-decoration: none; font-size: 0.85rem; letter-spacing: 0.14em; text-transform: uppercase; }
    .rv-crest { width: 64px; height: 64px; margin: 0 auto 14px; border-radius: 50%; border: 2px solid var(--secondary); display: flex; align-items: center; justify-content: center; font-size: 1.6rem; color: var(--primary); }
    .rv-blessing-img { width: 96px; height: 96px; object-fit: cover; border-radius: 50%; border: 2px solid var(--secondary); margin-bottom: 14px; }
    .rv-couple-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 28px; margin-top: 28px; }
    .rv-person-card { background: #fff; padding: 28px 20px; border-radius: 20px; border: 1px solid var(--accent); }
    .rv-portrait { width: 140px; height: 140px; aspect-ratio: 1 / 1; border-radius: 50%; object-fit: cover; margin: 0 auto 14px; border: 3px solid var(--secondary); display: flex; align-items: center; justify-content: center; font-family: var(--font-head); font-size: 2.6rem; background: var(--primary); color: var(--accent); }
    .rv-person-card h3 { font-family: var(--font-head); font-size: 1.6rem; color: var(--primary); margin-bottom: 6px; }
    .rv-polaroids { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; max-width: 720px; margin: 28px auto 0; }
    @media (max-width: 640px) { .rv-polaroids { grid-template-columns: 1fr; } }
    .rv-polaroid { position: relative; background: #fff; padding: 12px 12px 18px; border-radius: 6px; border: 1px solid var(--accent); box-shadow: 0 12px 28px rgba(0,0,0,0.08); transform: rotate(var(--tilt)); transition: transform 0.3s ease; }
    .rv-polaroid:hover { transform: rotate(0deg) translateY(-6px); }
    .rv-clip { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); width: 14px; height: 24px; border-radius: 4px; background: var(--secondary); }
    .rv-polaroid img { width: 100%; aspect-ratio: 4/5; object-fit: cover; border-radius: 3px; }
    .rv-polaroid figcaption { font-family: var(--font-head); font-size: clamp(0.75rem, 1.05vw, 0.9rem); color: #1B3B66; margin-top: 10px; line-height: 1.2; text-align: center; white-space: normal; word-break: break-word; overflow: visible; text-overflow: unset; }
    .rv-events-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 28px; }
    @media (max-width: 640px) { .rv-events-grid { grid-template-columns: 1fr; } }
    .rv-event-card { background: #fff; padding: 24px 18px; border-radius: 18px; border: 1px solid #C5A059; box-shadow: 0 8px 24px rgba(0,0,0,0.05); display: flex; flex-direction: column; align-items: center; touch-action: manipulation; }
    .rv-event-card:active { transform: scale(0.99); }
    .rv-event-card--center { grid-column: 1 / -1; max-width: 440px; width: 100%; margin: 0 auto; }
    .rv-event-badge { width: 52px; height: 52px; border-radius: 14px; background: #FBF7F0; border: 1px solid #C5A059; color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 1.3rem; margin-bottom: 12px; }
    .rv-event-img { width: 88px; height: 88px; aspect-ratio: 1 / 1; border-radius: 12px; object-fit: cover; border: 1px solid #C5A059; margin: 0 auto 14px; display: block; }
    .rv-event-card h3 { font-family: var(--font-head); font-size: clamp(1.3rem, 4vw, 1.55rem); color: var(--primary); margin-bottom: 10px; }
    .rv-event-pill { display: inline-block; padding: 5px 14px; border-radius: 999px; background: #FBF7F0; border: 1px solid #C5A059; font-size: 0.8rem; font-weight: 600; color: var(--primary); margin-bottom: 10px; }
    .rv-event-venue { font-size: 0.9rem; font-weight: 500; }
    .rv-event-desc { font-size: 0.84rem; font-style: italic; color: #664835; margin-top: 8px; max-width: 300px; }
    .rv-card-box { background: #fff; padding: clamp(24px, 5vw, 40px) clamp(16px, 4vw, 24px); border-radius: 24px; border: 1.5px solid var(--secondary); max-width: 680px; margin: 0 auto; }
    .rv-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 18px; padding: 12px 28px; border-radius: 999px; background: var(--primary); color: #F8EBD5; text-decoration: none; font-weight: 600; font-size: 0.9rem; touch-action: manipulation; }
    .rv-btn:active { transform: scale(0.98); }
    .rv-countdown { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; max-width: 520px; margin: 24px auto 0; }
    .rv-countdown div { min-width: 0; background: var(--primary); color: var(--accent); padding: 18px 8px; border-radius: 14px; border: 1px solid var(--secondary); }
    .rv-countdown span { display: block; font-family: var(--font-countdown-number); font-size: var(--cd-number-size); font-weight: 700; color: var(--cd-number-color); line-height: 1; }
    .rv-countdown small { display: block; margin-top: 6px; font-family: var(--font-countdown-label); font-size: var(--cd-label-size); color: var(--cd-label-color); text-transform: uppercase; letter-spacing: 0.08em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 640px) {
      .rv-btn { width: 100%; }
      .rv-countdown { gap: 6px; }
      .rv-countdown div { padding: 12px 4px; border-radius: 10px; }
    }
    .rv-family-msg { font-size: 1.05rem; margin: 12px 0; }
    .rv-family-names { font-family: var(--font-head); font-size: 1.4rem; color: var(--primary); font-weight: 600; }
    .rv-footer { background: var(--primary); color: #F8EBD5; padding: 48px 0 calc(64px + env(safe-area-inset-bottom)); border-top: 2px solid var(--secondary); }
    .rv-couple-sm { font-family: var(--font-head); font-size: clamp(1.65rem, 6vw, 2.2rem); color: #FAF5EC; overflow-wrap: anywhere; }
    .rv-muted-light { opacity: 0.8; font-size: 0.88rem; margin-top: 6px; }
    .rv-veil-intro { position: fixed; inset: 0; min-height: 100vh; min-height: 100svh; z-index: 90; padding-bottom: env(safe-area-inset-bottom); background: linear-gradient(180deg, #FBF7F0 0%, #E6F0F2 48%, #0F4C5C 100%); display: flex; transition: transform 1.05s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.85s ease; cursor: pointer; touch-action: manipulation; }
    .rv-veil-intro--lifted { transform: translateY(-106%); opacity: 0; pointer-events: none; }
    .rv-veil-pleats { position: absolute; inset: 0; background-image: repeating-linear-gradient(90deg, rgba(15,76,92,0.72) 0px, rgba(15,76,92,0.72) 18px, rgba(22,102,122,0.56) 36px, rgba(10,53,64,0.78) 54px); border-bottom: 4px solid #C5A059; }
    .rv-veil-frame { position: relative; z-index: 2; margin: 12px; width: calc(100% - 24px); border: 2px solid rgba(197,160,89,0.72); border-radius: 20px; padding: 28px 20px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; }
    .rv-veil-blessing { font-family: var(--font-blessing); font-size: 1.15rem; color: #FBF7F0; }
    .rv-veil-kicker { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.25em; color: #E8CFA0; margin: 6px 0; }
    .rv-veil-names { font-family: var(--font-head); font-size: clamp(2.4rem, 6vw, 3.6rem); color: #FBF7F0; line-height: 1.1; }
    .rv-veil-names span { color: #C5A059; }
    .rv-veil-meta { font-size: 0.85rem; color: #E6F0F2; margin-top: 6px; }
    .rv-veil-center { width: 100%; max-width: 360px; display: flex; flex-direction: column; align-items: center; }
    .rv-veil-ribbon { width: 100%; height: 40px; border-radius: 999px; background: linear-gradient(180deg, #146073, #0F4C5C 55%, #0A3540); border-top: 1px solid #C5A059; border-bottom: 1px solid #C5A059; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px rgba(0,0,0,0.3); }
    .rv-veil-seal { width: 70px; height: 70px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #E8CFA0, #C5A059 70%, #9A7732); border: 2px solid #FBF7F0; display: flex; align-items: center; justify-content: center; font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: #0A3540; }
    .rv-veil-pearls { width: 260px; margin-top: -6px; }
    .rv-veil-pull { margin-top: 6px; padding: 9px 20px; border-radius: 999px; background: rgba(251,247,240,0.94); color: #0F4C5C; border: 1px solid #C5A059; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.2em; font-weight: 700; cursor: pointer; }
    .rv-veil-bottom { width: 100%; display: flex; justify-content: flex-end; }
    .rv-veil-skip { padding: 7px 16px; border-radius: 999px; background: rgba(15,76,92,0.88); color: #FBF7F0; border: 1px solid #C5A059; font-size: 0.75rem; cursor: pointer; }
    .rv-event-card { position: relative; overflow: hidden; }
    .rv-card-veil { position: absolute; inset: 0; z-index: 5; background: linear-gradient(180deg, rgba(15,76,92,0.65), rgba(10,53,64,0.74)); border-bottom: 2px solid #C5A059; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 12px; cursor: pointer; transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.75s ease; }
    .rv-card-veil span { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.22em; color: #FBF7F0; font-weight: 600; }
    .rv-card-veil--lifted { transform: translateY(-108%); opacity: 0; pointer-events: none; }
    [data-rv-card-reveal="3d-flip"] .rv-card-veil { transform-origin: left center; backface-visibility: hidden; transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease; }
    [data-rv-card-reveal="3d-flip"] .rv-card-veil--lifted { transform: perspective(900px) rotateY(-95deg); opacity: 0; }
    [data-rv-card-reveal="curtain-split"] .rv-card-veil { clip-path: inset(0 0 0 0); transition: clip-path 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease; }
    [data-rv-card-reveal="curtain-split"] .rv-card-veil--lifted { transform: none; clip-path: inset(0 50% 0 50%); opacity: 0; }
    [data-rv-card-reveal="wax-seal-pop"] .rv-card-veil { transition: transform 0.58s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.45s ease, filter 0.45s ease; }
    [data-rv-card-reveal="wax-seal-pop"] .rv-card-veil--lifted { transform: scale(1.18); filter: blur(4px); opacity: 0; }
    [data-rv-card-reveal="royal-scroll-unroll"] .rv-card-veil { transform-origin: top center; transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease; }
    [data-rv-card-reveal="royal-scroll-unroll"] .rv-card-veil--lifted { transform: scaleY(0); opacity: 0; }
    [data-rv-card-reveal="velvet-slide-left"] .rv-card-veil { transition: transform 0.68s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease; }
    [data-rv-card-reveal="velvet-slide-left"] .rv-card-veil--lifted { transform: translateX(-108%); opacity: 0; }
    @keyframes rvHeroBloom { 0% { opacity: 0; transform: scale(0.92); filter: blur(4px); } 100% { opacity: 1; transform: scale(1); filter: blur(0); } }
    @keyframes rvHeroRise { 0% { opacity: 0; transform: translateY(30px); } 100% { opacity: 1; transform: translateY(0); } }
    @keyframes rvHeroGlide { 0% { opacity: 0; transform: translateY(16px) scale(0.97); } 60% { opacity: 1; transform: translateY(-4px) scale(1.01); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
    [data-rv-hero="majestic-bloom"] .rv-arch { animation: rvHeroBloom 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    [data-rv-hero="arch-rise"] .rv-arch { animation: rvHeroRise 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    [data-rv-hero="royal-glide"] .rv-arch { animation: rvHeroGlide 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .rv-reveal { opacity: 0; transform: translateY(22px); transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), filter 0.7s ease; transition-delay: var(--rv-delay, 0ms); }
    [data-rv-scroll="none"] .rv-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    [data-rv-scroll="zoom-soft"] .rv-reveal { transform: scale(0.94); }
    [data-rv-scroll="stagger-rise"] .rv-reveal { transform: translateY(34px) scale(0.97); }
    [data-rv-scroll="blur-reveal"] .rv-reveal { transform: translateY(14px); filter: blur(8px); }
    [data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(odd) { transform: translateX(-28px); }
    [data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(even) { transform: translateX(28px); }
    .rv-reveal.is-visible { opacity: 1; filter: blur(0); transform: translate3d(0,0,0) scale(1) !important; }
    [data-rv-accent="gold-shimmer"] .rv-event-card::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(120deg, transparent 22%, rgba(212,175,55,0.28) 50%, transparent 78%); transform: translateX(-120%); transition: transform 0.9s ease; z-index: 4; }
    [data-rv-accent="gold-shimmer"] .rv-event-card:hover::after { transform: translateX(120%); }
    [data-rv-accent="lift-glow"] .rv-event-card { transition: transform 0.35s ease, box-shadow 0.35s ease; }
    [data-rv-accent="lift-glow"] .rv-event-card:hover { transform: translateY(-6px); box-shadow: 0 18px 36px -10px rgba(212,175,55,0.42), 0 0 0 1px rgba(212,175,55,0.45); }
    @keyframes rvBorderPulse { 0%, 100% { box-shadow: 0 4px 16px rgba(212,175,55,0.16); } 50% { box-shadow: 0 8px 28px rgba(212,175,55,0.45), 0 0 0 2px rgba(212,175,55,0.35); } }
    [data-rv-accent="royal-border-pulse"] .rv-event-card { animation: rvBorderPulse 3.2s ease-in-out infinite; }
    [data-rv-accent="velvet-tilt"] .rv-event-card { transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s ease; }
    [data-rv-accent="velvet-tilt"] .rv-event-card:hover { transform: perspective(700px) rotateX(3deg) rotateY(-3deg) translateY(-4px); box-shadow: 0 20px 34px -12px rgba(15,28,48,0.25); }
    @keyframes rvFlipDigit { 0% { transform: perspective(360px) rotateX(-75deg); opacity: 0.45; } 100% { transform: perspective(360px) rotateX(0deg); opacity: 1; } }
    @keyframes rvPulseGlow { 0% { transform: scale(1); text-shadow: none; } 45% { transform: scale(1.08); text-shadow: 0 0 14px rgba(212,175,55,0.75); } 100% { transform: scale(1); text-shadow: none; } }
    [data-rv-countdown="flip-digit"] .rv-cd-flip { display: inline-block; animation: rvFlipDigit 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    [data-rv-countdown="pulse-glow"] .rv-cd-flip { display: inline-block; animation: rvPulseGlow 0.55s ease; }
    [data-rv-countdown="marigold-bloom"] .rv-cd-flip { display: inline-block; animation: rvCdMarigold 0.5s cubic-bezier(0.22, 1, 0.36, 1); }

    /* ===== Opening Gates — data-gate ===== */
    [data-gate="royal-doors"] .rv-door-left { transform-origin: left center; }
    [data-gate="royal-doors"] .rv-door-right { transform-origin: right center; }
    [data-gate="royal-doors"]:not([data-gate-lifted="1"]) .rv-door-left { animation: rvDoorsOpenLeft 1.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="royal-doors"]:not([data-gate-lifted="1"]) .rv-door-right { animation: rvDoorsOpenRight 1.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="golden-curtain"] .rv-door-left, [data-gate="golden-curtain"] .rv-door-right { transform-origin: center center; }
    [data-gate="golden-curtain"]:not([data-gate-lifted="1"]) .rv-door-left { animation: rvCurtainPartLeft 1.4s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="golden-curtain"]:not([data-gate-lifted="1"]) .rv-door-right { animation: rvCurtainPartRight 1.4s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="marigold-arch"] .rv-gate-arch { animation: rvArchBloom 1.6s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="marigold-arch"] .rv-gate-dust { animation: rvDustFloat 3s ease-in-out infinite; }
    [data-gate="lotus-bloom"] .rv-gate-lotus { animation: rvLotusUnfold 1.8s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="pull-pearls"] .rv-gate-pearl-string { animation: rvPearlsPull 1.4s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="wax-envelope"] .rv-gate-wax-seal { animation: rvWaxBreak 1.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-gate="wax-envelope"] .rv-gate-envelope-flap { animation: rvEnvelopeOpen 1.2s cubic-bezier(0.22,1,0.36,1) forwards; }

    /* ===== Hero Entrance — data-hero-anim ===== */
    [data-hero-anim="majestic-bloom"] .rv-hero-bg { animation: rvHeroBgZoom 2.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-hero-anim="majestic-bloom"] .rv-hero-blessing { animation: rvHeroTextFade 1.2s cubic-bezier(0.22,1,0.36,1) 0.3s both; }
    [data-hero-anim="majestic-bloom"] .rv-hero-names { animation: rvHeroNamesReveal 1.6s cubic-bezier(0.22,1,0.36,1) 0.7s both; }
    [data-hero-anim="majestic-bloom"] .rv-hero-details { animation: rvHeroDetailsSlide 1.4s cubic-bezier(0.22,1,0.36,1) 1.1s both; }
    [data-hero-anim="majestic-bloom"] .rv-hero-cta { animation: rvHeroCtaPop 0.8s cubic-bezier(0.22,1,0.36,1) 1.5s both; }
    [data-hero-anim="arch-rise"] .rv-hero-bg { animation: rvHeroBgZoom 2.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-hero-anim="arch-rise"] .rv-hero-frame { animation: rvHeroFrameRise 1.8s cubic-bezier(0.22,1,0.36,1) 0.2s both; }
    [data-hero-anim="arch-rise"] .rv-hero-blessing { animation: rvHeroTextFade 1s cubic-bezier(0.22,1,0.36,1) 0.5s both; }
    [data-hero-anim="arch-rise"] .rv-hero-names { animation: rvHeroNamesReveal 1.4s cubic-bezier(0.22,1,0.36,1) 0.9s both; }
    [data-hero-anim="royal-glide"] .rv-hero-bg { animation: rvHeroBgZoom 2.2s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-hero-anim="royal-glide"] .rv-hero-card { animation: rvHeroGlide 1.4s cubic-bezier(0.22,1,0.36,1) 0.3s both; }

    /* ===== Card Reveal Styles — data-card-reveal ===== */
    [data-card-reveal="3d-flip"] .rv-card-veil { transform-origin: left center; backface-visibility: hidden; animation: rvCard3dFlip 0.8s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-card-reveal="curtain-split"] .rv-card-veil { clip-path: inset(0 0 0 0); animation: rvCardCurtainSplit 0.9s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-card-reveal="wax-seal-pop"] .rv-card-veil { animation: rvCardWaxPop 0.8s cubic-bezier(0.34,1.56,0.64,1) forwards; }
    [data-card-reveal="royal-scroll-unroll"] .rv-card-veil { transform-origin: top center; animation: rvCardScrollUnroll 0.8s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-card-reveal="velvet-slide-left"] .rv-card-veil { animation: rvCardVelvetSlide 0.7s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-card-reveal="lotus-bloom-reveal"] .rv-card-veil { transform-origin: center center; animation: rvCardLotusBloom 0.9s cubic-bezier(0.22,1,0.36,1) forwards; }

    /* ===== Ambient Particles — data-particles ===== */
    .rv-particle-layer { position: absolute; inset: 0; pointer-events: none; z-index: 40; overflow: visible; }
    .rv-particle { position: absolute; border-radius: 50%; opacity: 0.85; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); animation: rvParticleFloat linear infinite; }
    .rv-particle.fg { z-index: 42; filter: blur(0px); }
    .rv-particle.bg { z-index: 38; filter: blur(1.5px); opacity: 0.55; }
    [data-particles="gold-sparkles"] .rv-particle { background: radial-gradient(circle, #F5D061 0%, #C5A059 60%, transparent 100%); box-shadow: 0 0 10px rgba(245,208,97,0.6); }
    [data-particles="marigold-petals"] .rv-particle { background: radial-gradient(circle, #FBBF24 0%, #D97706 70%, transparent 100%); border-radius: 60% 40% 70% 30% / 50% 60% 40% 50%; box-shadow: 0 0 8px rgba(251,191,36,0.5); }
    [data-particles="rose-petals"] .rv-particle { background: radial-gradient(circle, #FBCFE8 0%, #E879F9 70%, transparent 100%); border-radius: 55% 45% 60% 40% / 45% 55% 35% 55%; box-shadow: 0 0 8px rgba(232,121,249,0.5); }
    [data-particles="diya-lights"] .rv-particle { background: radial-gradient(circle, #FDE047 0%, #F59E0B 60%, transparent 100%); box-shadow: 0 0 12px rgba(253,224,71,0.8); }

    /* ===== Card Accent Effects — data-accent ===== */
    @keyframes rvGoldSheen { 0% { transform: translateX(-120%); } 40%, 60% { transform: translateX(120%); } 100% { transform: translateX(-120%); } }

    /* ===== Background Ambience — data-ambience ===== */
    .rv-ambience-pulse { position: absolute; inset: 0; pointer-events: none; z-index: 5; border-radius: 50%; animation: rvAmbienceBreathe 6s ease-in-out infinite; }
    [data-ambience="marigold-aura"] .rv-ambience-pulse { background: radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.25), transparent 60%); }
    [data-ambience="palace-lanterns"] .rv-ambience-pulse { background: radial-gradient(circle at 30% 30%, rgba(255, 183, 77, 0.22), transparent 48%); }
    [data-ambience="starry-night"] .rv-ambience-pulse { background: radial-gradient(circle at 70% 30%, rgba(255, 255, 255, 0.15), transparent 40%); }
    [data-ambience="subtle-glow"] .rv-ambience-pulse { background: radial-gradient(circle at 50% 40%, rgba(197, 160, 89, 0.16), transparent 55%); }

    /* ===== Section Transitions — data-section-trans ===== */
    .rv-sec-transition-pulse { position: fixed; inset: 0; pointer-events: none; z-index: 45; }
    [data-section-trans="royal-curtain"] .rv-sec-transition-pulse { animation: rvSecPulseRoyal 0.72s cubic-bezier(0.22,1,0.36,1) forwards; }
    [data-section-trans="marigold-wipe"] .rv-sec-transition-pulse { animation: rvSecPulseMarigold 0.72s cubic-bezier(0.22,1,0.36,1) forwards; }

    .rv-ribbon-divider { display: flex; flex-direction: column; align-items: center; padding: 8px 0; }
    .rv-ribbon-tab { width: 12px; height: 26px; background: linear-gradient(90deg, #0A3540, #0F4C5C, #0A3540); border-left: 1px solid #C5A059; border-right: 1px solid #C5A059; }
    .rv-ribbon-seal { width: 28px; height: 28px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #E8CFA0, #C5A059 75%); border: 1.5px solid #FBF7F0; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #0A3540; margin: -6px 0; z-index: 2; }
    .rv-ribbon-line { width: 1px; height: 10px; background: #C5A059; }
    .rv-ribbon-pearl { width: 10px; height: 10px; border-radius: 50%; background: #FBF7F0; border: 1.5px solid #C5A059; }
    .rv-petals { position: absolute; inset: 0 0 auto 0; height: 160px; overflow: hidden; pointer-events: none; z-index: 1; }
    .rv-petal { position: absolute; top: 0; width: 10px; height: 14px; border-radius: 60% 40% 70% 30%; opacity: 0; animation: rvPetalFall var(--pd, 7s) ease-in-out var(--pdelay, 0s) infinite; }
    @keyframes rvPetalFall { 0% { transform: translate3d(0,-12px,0) rotate(0deg); opacity: 0; } 15% { opacity: 0.75; } 85% { opacity: 0.65; } 100% { transform: translate3d(26px,140px,0) rotate(220deg); opacity: 0; } }

    /* ===== Opening Gates — data-gate ===== */
    @keyframes rvDoorsOpenLeft { 0% { transform: perspective(1200px) rotateY(0deg); opacity: 1; } 100% { transform: perspective(1200px) rotateY(-110deg); opacity: 0; } }
    @keyframes rvDoorsOpenRight { 0% { transform: perspective(1200px) rotateY(0deg); opacity: 1; } 100% { transform: perspective(1200px) rotateY(110deg); opacity: 0; } }
    @keyframes rvCurtainPartLeft { 0% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(-105%); opacity: 0; } }
    @keyframes rvCurtainPartRight { 0% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(105%); opacity: 0; } }
    @keyframes rvArchBloom { 0% { transform: scaleY(0) scaleX(0.3); opacity: 0; transform-origin: bottom center; } 40% { transform: scaleY(1.05) scaleX(0.95); opacity: 0.9; transform-origin: bottom center; } 100% { transform: scaleY(1) scaleX(1); opacity: 1; transform-origin: bottom center; } }
    @keyframes rvDustFloat { 0%, 100% { transform: translateY(0) translateX(0); opacity: 0.4; } 50% { transform: translateY(-40px) translateX(20px); opacity: 0.8; } }
    @keyframes rvLotusUnfold { 0% { transform: scale(0) rotate(-45deg); opacity: 0; } 60% { transform: scale(1.1) rotate(10deg); opacity: 0.9; } 100% { transform: scale(1) rotate(0deg); opacity: 1; } }
    @keyframes rvPearlsPull { 0% { transform: translateY(100%); opacity: 1; } 100% { transform: translateY(-10%); opacity: 0; } }
    @keyframes rvWaxBreak { 0% { transform: scale(1) rotate(0); opacity: 1; } 50% { transform: scale(1.15) rotate(12deg); opacity: 1; } 100% { transform: scale(0.85) rotate(-8deg); opacity: 0; } }
    @keyframes rvEnvelopeOpen { 0% { transform: translateY(0) rotateX(0); } 100% { transform: translateY(-60px) rotateX(60deg); opacity: 0; } }

    /* ===== Hero Entrance — data-hero-anim ===== */
    @keyframes rvHeroBgZoom { 0% { transform: scale(1.06); opacity: 0.95; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes rvHeroFrameRise { 0% { transform: translateY(40px) scale(0.95); opacity: 0; filter: drop-shadow(0 20px 40px rgba(0,0,0,0.3)); } 100% { transform: translateY(0) scale(1); opacity: 1; filter: drop-shadow(0 0 30px rgba(197, 160, 89, 0.35)); } }
    @keyframes rvHeroTextFade { 0% { opacity: 0; transform: translateY(12px); } 100% { opacity: 1; transform: translateY(0); } }
    @keyframes rvHeroNamesReveal { 0% { opacity: 0; transform: translateY(10px) scale(0.95); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } 50% { filter: drop-shadow(0 0 12px rgba(197, 160, 89, 0.6)); } 100% { opacity: 1; transform: translateY(0) scale(1); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); } }
    @keyframes rvHeroDetailsSlide { 0% { opacity: 0; transform: translateX(-16px); } 100% { opacity: 1; transform: translateX(0); } }
    @keyframes rvHeroCtaPop { 0% { opacity: 0; transform: scale(0.85); } 80% { transform: scale(1.05); } 100% { opacity: 1; transform: scale(1); } }

    /* ===== Card Reveal Styles — data-card-reveal ===== */
    @keyframes rvCard3dFlip { 0% { transform: perspective(900px) rotateY(-95deg); opacity: 0; } 100% { transform: perspective(900px) rotateY(0deg); opacity: 1; } }
    @keyframes rvCardCurtainSplit { 0% { clip-path: inset(0 50% 0 50%); opacity: 0; } 100% { clip-path: inset(0 0 0 0); opacity: 1; } }
    @keyframes rvCardWaxPop { 0% { transform: scale(1.18); filter: blur(4px); opacity: 0; } 100% { transform: scale(1); filter: blur(0); opacity: 1; } }
    @keyframes rvCardScrollUnroll { 0% { transform: scaleY(0); opacity: 0; } 100% { transform: scaleY(1); opacity: 1; } }
    @keyframes rvCardVelvetSlide { 0% { transform: translateX(-108%); opacity: 0; } 100% { transform: translateX(0); opacity: 1; } }
    @keyframes rvCardLotusBloom { 0% { transform: scale(0) rotate(-20deg); opacity: 0; } 60% { transform: scale(1.08) rotate(5deg); opacity: 0.95; } 100% { transform: scale(1) rotate(0deg); opacity: 1; } }

    /* ===== Ambient Particles — data-particles ===== */
    @keyframes rvParticleFloat { 0% { transform: translateY(0) translateX(0) rotateX(0) rotateY(0) rotateZ(0); opacity: 0; } 10% { opacity: 0.9; } 50% { transform: translateY(-40px) translateX(15px) rotateX(20deg) rotateY(15deg) rotateZ(90deg); opacity: 0.6; } 90% { opacity: 0.9; } 100% { transform: translateY(-120px) translateX(-15px) rotateX(-20deg) rotateY(-15deg) rotateZ(-90deg); opacity: 0; } }

    /* ===== Card Accent Effects — data-accent ===== */
    @keyframes rvGoldSheen { 0% { transform: translateX(-120%); } 40%, 60% { transform: translateX(120%); } 100% { transform: translateX(-120%); } }

    /* ===== Background Ambience — data-ambience ===== */
    @keyframes rvAmbienceBreathe { 0%, 100% { transform: scale(1); opacity: 0.25; } 50% { transform: scale(1.15); opacity: 0.55; } }

    /* ===== Section Transitions — data-section-trans ===== */
    @keyframes rvSecPulseRoyal { 0% { opacity: 0; transform: scaleX(0); background: linear-gradient(90deg, rgba(15,76,92,0.38), rgba(197,160,89,0.35), rgba(15,76,92,0.38)); } 35% { opacity: 0.85; transform: scaleX(1); } 100% { opacity: 0; transform: scaleX(1.05); } }
    @keyframes rvSecPulseMarigold { 0% { opacity: 0; transform: scaleX(0); background: linear-gradient(90deg, transparent, rgba(245,130,32,0.42), transparent); } 35% { opacity: 0.85; transform: scaleX(1); } 100% { opacity: 0; transform: scaleX(1.05); } }

    /* ===== Countdown Tick — data-countdown-anim ===== */
    @keyframes rvCdMarigold { 0% { transform: scale(0.8); opacity: 0.5; filter: hue-rotate(0deg); } 100% { transform: scale(1); opacity: 1; filter: hue-rotate(360deg); } }

    .rv-cal-card { max-width: 310px; margin: 36px auto 0; padding: 28px 22px 24px; background: #FBF7F0; border: 1.5px solid #C5A059; border-radius: 150px 150px 20px 20px; box-shadow: 0 10px 26px rgba(0,0,0,0.06); position: relative; }
    .rv-cal-seal { width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #E8CFA0, #C5A059 75%); border: 2px solid #FBF7F0; color: #0F4C5C; display: flex; align-items: center; justify-content: center; margin: -48px auto 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); }
    .rv-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; font-size: 0.76rem; }
    .rv-cal-head { font-size: 0.68rem; font-weight: 700; color: #C5A059; margin-bottom: 6px; }
    .rv-cal-day { height: 28px; display: flex; align-items: center; justify-content: center; position: relative; }
    .rv-cal-day--wed { font-weight: 700; color: #0F4C5C; }
    .rv-cal-day--wed svg { position: absolute; width: 28px; height: 28px; }
    .rv-cal-day--wed span { position: relative; z-index: 2; }
    .rv-fab { position: fixed; bottom: 18px; z-index: 60; width: 42px; height: 42px; border-radius: 50%; background: #0F4C5C; color: #C5A059; border: 1.5px solid #C5A059; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 8px 20px rgba(0,0,0,0.2); font-size: 1rem; }
    .rv-fab--left { left: 18px; }
    .rv-fab--right { right: 18px; }
    .rv-menu-drawer { position: fixed; bottom: 68px; right: 18px; z-index: 60; width: 210px; background: #FBF7F0; border: 1.5px solid #C5A059; border-radius: 16px; padding: 8px; box-shadow: 0 12px 28px rgba(0,0,0,0.18); display: none; flex-direction: column; gap: 2px; }
    .rv-menu-drawer.is-open { display: flex; }
    .rv-menu-drawer a { padding: 7px 10px; border-radius: 8px; font-size: 0.8rem; color: #0F4C5C; text-decoration: none; font-weight: 500; }
    .rv-menu-drawer a:hover { background: #E6F0F2; }
    @media (prefers-reduced-motion: reduce) {
      .rv-veil-intro, .rv-card-veil, .rv-reveal { transition: none !important; }
      .rv-reveal { opacity: 1 !important; transform: none !important; }
      .rv-petal, [data-rv-countdown="flip-digit"] .rv-cd-flip { animation: none !important; }
      .rv-petal { display: none !important; }
    }
    [data-rv-reduced-motion="1"] *, [data-rv-reduced-motion="1"] *::before, [data-rv-reduced-motion="1"] *::after, [data-rv-anim-skip="1"], [data-rv-anim-skip="1"] * { animation: none !important; transition: none !important; }
    [data-rv-reduced-motion="1"] .rv-reveal, [data-rv-anim-skip="1"].rv-reveal { opacity: 1 !important; transform: none !important; }
    [data-rv-reduced-motion="1"] .rv-petal { display: none !important; }
    ${content.animationStudio?.enabled ? generateAnimationStylesheet(content.animations || DEFAULT_ANIMATIONS, content.animationStudio.intensity || 'balanced', content.animationStudio.speed || 'normal') : ''}
    ${content.sections
      .filter((s) => s.enabled && s.customCss?.trim())
      .map((s) => scopeSectionCss(s.id, s.customCss || '').replace(/<\/style/gi, '<\\/style'))
      .join('\n    ')}
    ${generateMobileOverridesCss(content.elementStyles)}
  </style>
</head>
<body data-gate="${escapeHtml(anim.openingGate)}" data-hero-anim="${escapeHtml(anim.heroEntrance)}" data-card-reveal="${escapeHtml(anim.cardRevealStyle)}" data-scroll-anim="${escapeHtml(anim.scrollEntrance)}" data-accent="${escapeHtml(anim.cardAccentEffect)}" data-particles="${escapeHtml(anim.ambientParticles)}" data-countdown-anim="${escapeHtml(anim.countdownTick)}" data-section-trans="${escapeHtml(anim.sectionTransition)}" data-ambience="${escapeHtml(anim.backgroundAmbience)}" ${content.animationStudio?.reducedMotion ? 'data-rv-reduced-motion="1"' : ''} ${content.animationStudio?.enabled ? `data-rv-auto-animate="${escapeHtml(content.animationStudio.preset)}"` : ''}>
  ${anim.backgroundAmbience !== 'none' ? `<div style="position:fixed;inset:0;pointer-events:none;z-index:1;${anim.backgroundAmbience === 'starfield-sky' ? 'background-image:radial-gradient(rgba(250,246,239,0.7) 1.5px,transparent 1.5px);background-size:36px 36px;opacity:0.35' : anim.backgroundAmbience === 'marigold-aura' ? 'background:radial-gradient(circle at 20% 20%,rgba(245,130,32,0.2),transparent 55%)' : anim.backgroundAmbience === 'palace-lanterns' || anim.backgroundAmbience === 'diya-glow-bg' ? 'background:radial-gradient(circle at 18% 12%,rgba(255,183,77,0.28),transparent 38%),radial-gradient(circle at 82% 16%,rgba(255,152,0,0.26),transparent 38%)' : 'background:radial-gradient(circle at 50% 18%,rgba(212,175,55,0.14),transparent 60%)'}" aria-hidden="true"></div>` : ''}
  ${veilIntroHtml}
  ${content.musicUrl ? `<audio id="rv-audio" src="${escapeHtml(content.musicUrl)}" loop preload="none"></audio>` : ''}
  ${renderedSections}
  ${(content.canvasElements || []).length > 0 ? `<div style="max-width:780px;margin:0 auto;padding:16px;display:flex;flex-wrap:wrap;justify-content:center;gap:16px">${(content.canvasElements || []).map((el) => `<div data-rv-drag="${escapeHtml(el.id)}" style="${el.width ? `width:${el.width}px;` : ''}${el.height ? `height:${el.height}px;` : ''}display:inline-flex;align-items:center;justify-content:center;padding:8px">${el.kind === 'text' ? `<span style="font-size:1.125rem">${escapeHtml(el.content)}</span>` : el.kind === 'image' ? `<img src="${escapeHtml(el.content)}" alt="${escapeHtml(el.label)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--secondary,#d4af37)">${el.content}</div>`}</div>`).join('')}</div>` : ''}
  <button type="button" class="rv-fab rv-fab--left" id="rv-music-btn" onclick="rvToggleMusic()" aria-label="Toggle music">♫</button>
  <div class="rv-menu-drawer" id="rv-menu-drawer">${menuItemsHtml}</div>
  <button type="button" class="rv-fab rv-fab--right" onclick="rvToggleMenu()" aria-label="Section menu">☰</button>
  <script>
    function rvLiftVeil() {
      var v = document.getElementById('rv-veil-intro');
      if (v) v.classList.add('rv-veil-intro--lifted');
      var a = document.getElementById('rv-audio');
      if (a && a.paused) { a.play().catch(function(){}); }
    }
    function rvToggleMusic() {
      var a = document.getElementById('rv-audio');
      var b = document.getElementById('rv-music-btn');
      if (!a) return;
      if (a.paused) { a.play().catch(function(){}); if (b) b.textContent = '♫'; }
      else { a.pause(); if (b) b.textContent = '🔇'; }
    }
    function rvToggleMenu(force) {
      var d = document.getElementById('rv-menu-drawer');
      if (!d) return;
      if (typeof force === 'boolean') d.classList.toggle('is-open', force);
      else d.classList.toggle('is-open');
    }
    (function(){
      var els = document.querySelectorAll('.rv-reveal, .rv-card-veil');
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function(entries){
          entries.forEach(function(e){
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              if (e.target.classList.contains('rv-card-veil')) e.target.classList.add('rv-card-veil--lifted');
              io.unobserve(e.target);
            }
          });
        }, { threshold: 0.14 });
        els.forEach(function(el){ io.observe(el); });
      } else {
        els.forEach(function(el){ el.classList.add('is-visible'); if (el.classList.contains('rv-card-veil')) el.classList.add('rv-card-veil--lifted'); });
      }
    })();
    (function(){
      var btn = document.getElementById('rv-ics-btn');
      if (!btn) return;
      btn.addEventListener('click', function(){
        var pad = function(n){ return String(n).padStart(2,'0'); };
        var dt = '${calYear}${String(calMonth + 1).padStart(2, '0')}${String(calDay).padStart(2, '0')}';
        var ics = [
          'BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT',
          'DTSTART:' + dt + 'T183000','DTEND:' + dt + 'T233000',
          'SUMMARY:${escapeHtml(bride)} & ${escapeHtml(groom)} Wedding',
          'LOCATION:${escapeHtml(project.venue_name || 'Wedding Venue')}',
          'END:VEVENT','END:VCALENDAR'
        ].join('\\r\\n');
        var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'wedding-save-the-date.ics';
        a.click();
      });
    })();
    (function(){
      var el = document.querySelector('.rv-countdown');
      if (!el) return;
      var target = new Date(el.getAttribute('data-target')).getTime();
      var pad = function(n){ return String(Math.max(0, n)).padStart(2, '0'); };
      var cdMode = document.body.getAttribute('data-rv-countdown');
      var flipMode = cdMode === 'flip-digit' || cdMode === 'pulse-glow';
      function setVal(id, next){
        var node = document.getElementById(id);
        if (!node || node.textContent === next) return;
        node.textContent = next;
        if (flipMode) { node.classList.remove('rv-cd-flip'); void node.offsetWidth; node.classList.add('rv-cd-flip'); }
      }
      function tick(){
        var diff = Math.max(0, target - Date.now());
        setVal('rv-d', pad(Math.floor(diff / 86400000)));
        setVal('rv-h', pad(Math.floor((diff / 3600000) % 24)));
        setVal('rv-m', pad(Math.floor((diff / 60000) % 60)));
        setVal('rv-s', pad(Math.floor((diff / 1000) % 60)));
      }
      tick();
      setInterval(tick, 1000);
    })();
    (function(){
      var pos = ${JSON.stringify(content.elementPositions || {}).replace(/</g, '\\u003c')};
      var sty = ${JSON.stringify(content.elementStyles || {}).replace(/</g, '\\u003c')};
      document.querySelectorAll('[data-rv-drag]').forEach(function(el){
        var id = el.getAttribute('data-rv-drag');
        var p = pos[id] || { x: 0, y: 0 };
        var s = sty[id] || {};
        var t = [];
        if (p.x || p.y) t.push('translate(' + (p.x || 0) + 'px,' + (p.y || 0) + 'px)');
        if (s.scale && s.scale !== 1) t.push('scale(' + s.scale + ')');
        if (s.flipX) t.push('scaleX(-1)');
        if (s.flipY) t.push('scaleY(-1)');
        if (s.rotate) t.push('rotate(' + s.rotate + 'deg)');
        if (t.length) el.style.transform = t.join(' ');
        if (s.opacity !== undefined) el.style.opacity = String(s.opacity);
        if (s.hidden) el.style.display = 'none';
        if (s.color) el.style.color = s.color;
        if (s.bgColor) el.style.backgroundColor = s.bgColor;
        if (s.textAlign) el.style.textAlign = s.textAlign;
        if (s.fontSize) el.style.fontSize = s.fontSize + 'px';
        if (s.fontFamily) el.style.fontFamily = "'" + s.fontFamily + "', Georgia, serif";
        if (s.fontWeight) el.style.fontWeight = s.fontWeight;
        if (s.textGradient) { el.style.backgroundImage = s.textGradient; el.style.webkitBackgroundClip = 'text'; el.style.webkitTextFillColor = 'transparent'; }
        if (s.textOutline) el.style.webkitTextStroke = s.textOutline;
        if (s.letterSpacing !== undefined) el.style.letterSpacing = s.letterSpacing + 'em';
        if (s.lineHeight !== undefined) el.style.lineHeight = String(s.lineHeight);
        if (s.textTransform) el.style.textTransform = s.textTransform;
        if (s.zIndex !== undefined) el.style.zIndex = String(s.zIndex);
        if (s.textShadow === 'soft') el.style.textShadow = '0 2px 8px rgba(0,0,0,0.25)';
        else if (s.textShadow === 'gold') el.style.textShadow = '0 2px 12px rgba(212,175,55,0.55)';
        else if (s.textShadow === 'strong') el.style.textShadow = '0 3px 14px rgba(0,0,0,0.55)';
        if (s.shadow === 'soft') el.style.boxShadow = '0 10px 25px rgba(0,0,0,0.14)';
        else if (s.shadow === 'gold') el.style.boxShadow = '0 8px 28px rgba(212,175,55,0.45)';
        else if (s.shadow === 'dramatic') el.style.boxShadow = '0 20px 40px rgba(0,0,0,0.32)';
        if (s.frameShape === 'circle') el.style.borderRadius = '9999px';
        else if (s.frameShape === 'oval') el.style.borderRadius = '50% / 44%';
        else if (s.frameShape === 'arch') el.style.borderRadius = '9999px 9999px 12px 12px';
        else if (s.frameShape === 'ornamental-arch') el.style.clipPath = 'polygon(50% 0%, 88% 12%, 100% 35%, 100% 100%, 0% 100%, 0% 35%, 12% 12%)';
        else if (s.frameShape === 'palace-window') el.style.borderRadius = '50% 50% 6px 6px / 32% 32% 6px 6px';
        else if (s.frameShape === 'heart') el.style.clipPath = 'polygon(50% 88%, 15% 56%, 5% 36%, 12% 16%, 30% 10%, 50% 28%, 70% 10%, 88% 16%, 95% 36%, 85% 56%)';
        else if (s.frameShape === 'polaroid') { el.style.borderRadius = '4px'; el.style.padding = '8px 8px 28px 8px'; el.style.backgroundColor = '#ffffff'; el.style.boxShadow = '0 10px 26px rgba(0,0,0,0.22)'; }
        else if (s.borderRadius !== undefined) el.style.borderRadius = s.borderRadius + 'px';
        // Layout properties
        if (s.width !== undefined) el.style.width = s.width + 'px';
        if (s.height !== undefined) el.style.height = s.height + 'px';
        if (s.minWidth !== undefined) el.style.minWidth = s.minWidth + 'px';
        if (s.maxWidth !== undefined) el.style.maxWidth = s.maxWidth + 'px';
        if (s.minHeight !== undefined) el.style.minHeight = s.minHeight + 'px';
        if (s.maxHeight !== undefined) el.style.maxHeight = s.maxHeight + 'px';
        if (s.margin) el.style.margin = s.margin;
        if (s.padding) el.style.padding = s.padding;
        if (s.overflow) el.style.overflow = s.overflow;
        if (s.textDecoration) el.style.textDecoration = s.textDecoration;
        if (s.objectFit) el.style.objectFit = s.objectFit;
        if (s.objectPosX !== undefined || s.objectPosY !== undefined) el.style.objectPosition = (s.objectPosX ?? 50) + '% ' + (s.objectPosY ?? 50) + '%';
        // Filters
        var flt = [];
        if (s.filterBrightness !== undefined && s.filterBrightness !== 100) flt.push('brightness(' + s.filterBrightness + '%)');
        if (s.filterContrast !== undefined && s.filterContrast !== 100) flt.push('contrast(' + s.filterContrast + '%)');
        if (s.filterSaturate !== undefined && s.filterSaturate !== 100) flt.push('saturate(' + s.filterSaturate + '%)');
        if (s.filterSepia) flt.push('sepia(' + s.filterSepia + '%)');
        if (s.filterGrayscale) flt.push('grayscale(' + s.filterGrayscale + '%)');
        if (s.filterHueRotate) flt.push('hue-rotate(' + s.filterHueRotate + 'deg)');
        if (s.filterBlur) flt.push('blur(' + s.filterBlur + 'px)');
        if (flt.length) el.style.filter = flt.join(' ');
        if (s.textOverride !== undefined && el.childElementCount === 0) el.textContent = s.textOverride;
        if (s.objectFit) el.style.objectFit = s.objectFit;
        if (s.objectPosX !== undefined || s.objectPosY !== undefined) el.style.objectPosition = (s.objectPosX ?? 50) + '% ' + (s.objectPosY ?? 50) + '%';
        var flt = [];
        if (s.filterBrightness !== undefined && s.filterBrightness !== 100) flt.push('brightness(' + s.filterBrightness + '%)');
        if (s.filterContrast !== undefined && s.filterContrast !== 100) flt.push('contrast(' + s.filterContrast + '%)');
        if (s.filterSaturate !== undefined && s.filterSaturate !== 100) flt.push('saturate(' + s.filterSaturate + '%)');
        if (s.filterSepia) flt.push('sepia(' + s.filterSepia + '%)');
        if (s.filterGrayscale) flt.push('grayscale(' + s.filterGrayscale + '%)');
        if (s.filterHueRotate) flt.push('hue-rotate(' + s.filterHueRotate + 'deg)');
        if (s.filterBlur) flt.push('blur(' + s.filterBlur + 'px)');
        if (flt.length) el.style.filter = flt.join(' ');
        if (s.textOverride !== undefined && el.childElementCount === 0) el.textContent = s.textOverride;
        if (s.hidden) el.style.display = 'none';
      });
      var secBgs = ${JSON.stringify(
        content.sections
          .filter((s) => !String(s.id).startsWith('custom-') && (s.background || s.overlayOpacity))
          .map((s) => ({ id: s.id, bg: s.background || '', dim: s.overlayOpacity || 0 }))
      ).replace(/</g, '\\u003c')};
      secBgs.forEach(function(item){
        var sec = document.getElementById('rv-sec-' + item.id);
        if (!sec) return;
        var bg = (item.bg || '').trim();
        if (bg) {
          if (bg.indexOf('url(') === 0) {
            sec.style.backgroundImage = bg; sec.style.backgroundSize = 'cover'; sec.style.backgroundPosition = 'center';
          } else if (bg[0] === '/' || bg.indexOf('http') === 0 || bg.indexOf('data:image') === 0) {
            sec.style.backgroundImage = "url('" + bg + "')"; sec.style.backgroundSize = 'cover'; sec.style.backgroundPosition = 'center';
          } else {
            sec.style.background = bg;
          }
        }
        if (item.dim > 0) {
          if (!sec.style.position) sec.style.position = 'relative';
          var ov = document.createElement('div');
          ov.setAttribute('aria-hidden', 'true');
          ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:0;background:rgba(10,14,24,' + item.dim + ');';
          sec.insertBefore(ov, sec.firstChild);
        }
      });
      var secHtmls = ${JSON.stringify(
        content.sections
          .filter((s) => s.enabled && s.customHtml?.trim())
          .map((s) => ({ id: s.id, html: sanitizeCustomHtml(s.customHtml || '') }))
      ).replace(/</g, '\\u003c')};
      secHtmls.forEach(function(item){
        var sec = document.getElementById('rv-sec-' + item.id) || document.querySelector('[data-rv-section="' + item.id + '"]');
        if (!sec || !item.html) return;
        var slot = document.createElement('div');
        slot.className = 'rv-custom-html-slot';
        slot.style.cssText = 'position:relative;z-index:10;width:100%;max-width:56rem;margin:1rem auto 0;';
        slot.innerHTML = item.html;
        sec.appendChild(slot);
      });
    })();
    ${content.animationStudio?.enabled ? `
    (function(){
      var root = document.body;
      var preset = '${escapeHtml(content.animationStudio.preset || 'royal-cinematic')}';
      var intensity = '${escapeHtml(content.animationStudio.intensity || 'balanced')}';
      var speed = '${escapeHtml(content.animationStudio.speed || 'normal')}';
      var reducedMotion = ${content.animationStudio.reducedMotion ? 'true' : 'false'};

      if (reducedMotion) return;

      var intensityMod = {
        subtle: { duration: 0.7, stagger: 0.6 },
        balanced: { duration: 1.0, stagger: 1.0 },
        cinematic: { duration: 1.3, stagger: 1.4 }
      }[intensity] || { duration: 1.0, stagger: 1.0 };

      var speedMod = {
        slow: { duration: 1.5, delay: 1.5 },
        normal: { duration: 1.0, delay: 1.0 },
        fast: { duration: 0.7, delay: 0.7 }
      }[speed] || { duration: 1.0, delay: 1.0 };

      function getDuration(base) { return base * intensityMod.duration * speedMod.duration; }
      function getStagger(base) { return base * intensityMod.stagger; }

      function applyAnim(el, animName, delay, duration) {
        el.style.animation = animName + ' ' + duration + 's cubic-bezier(0.22, 1, 0.36, 1) ' + delay + 's forwards';
        el.style.opacity = '0';
      }

      var sectionSelectors = {
        hero: [
          { sel: '[data-rv-drag="hero-blessing"]', anim: 'rvFadeUp' },
          { sel: '[data-rv-drag="hero-location"]', anim: 'rvFadeUp' },
          { sel: '[data-rv-drag="hero-garland"]', anim: 'rvDrawLine' },
          { sel: '[data-rv-drag="hero-groom-arch"]', anim: 'rvScaleIn' },
          { sel: '[data-rv-drag="hero-bride-arch"]', anim: 'rvScaleIn' },
          { sel: '[data-rv-drag="hero-crest"]', anim: 'rvRotateIn' },
          { sel: '[data-rv-drag="hero-names"]', anim: 'rvFadeUp' },
          { sel: '[data-rv-drag="hero-date"]', anim: 'rvFadeUp' },
          { sel: '[data-rv-drag="hero-venue"]', anim: 'rvFadeUp' }
        ],
        blessings: [
          { sel: '[data-rv-section="blessings"] h2', anim: 'rvFadeUp' },
          { sel: '[data-rv-section="blessings"] .rv-hindi', anim: 'rvDrawLine' },
          { sel: '[data-rv-section="blessings"] .rv-crest', anim: 'rvRotateIn' }
        ],
        couple: [
          { sel: '[data-rv-section="couple"] .rv-portrait', anim: 'rvScaleIn' },
          { sel: '[data-rv-section="couple"] h3', anim: 'rvFadeUp' },
          { sel: '[data-rv-section="couple"] p', anim: 'rvFadeUp' }
        ],
        events: [
          { sel: '[data-rv-section="events"] .rv-event-card', anim: 'rvFadeUp' },
          { sel: '[data-rv-section="events"] .rv-event-img', anim: 'rvScaleIn' }
        ],
        venue: [
          { sel: '[data-rv-section="venue"] h2', anim: 'rvFadeUp' },
          { sel: '[data-rv-section="venue"] .rv-card-box', anim: 'rvScaleIn' }
        ],
        countdown: [
          { sel: '[data-rv-section="countdown"] .rv-cd-box', anim: 'rvScaleIn' },
          { sel: '[data-rv-section="countdown"] .rv-cd-box span', anim: 'rvFlipDigit' }
        ],
        moments: [
          { sel: '[data-rv-section="moments"] .ud-polaroid', anim: 'rvScaleIn' },
          { sel: '[data-rv-section="moments"] .ud-polaroid-cap', anim: 'rvFadeUp' }
        ],
        family: [
          { sel: '[data-rv-section="family"] .rv-card-box', anim: 'rvSlideInLeft' },
          { sel: '[data-rv-section="family"] .rv-family-names', anim: 'rvFadeUp' }
        ],
        footer: [
          { sel: '[data-rv-section="footer"] h2', anim: 'rvFadeUp' },
          { sel: '[data-rv-section="footer"] .rv-couple-sm', anim: 'rvScaleIn' }
        ]
      };

      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function(entries) {
          entries.forEach(function(e) {
            if (e.isIntersecting) {
              var els = [e.target];
              if (e.target.classList.contains('rv-event-card') || e.target.classList.contains('rv-portrait') ||
                  e.target.classList.contains('rv-cd-box') || e.target.classList.contains('ud-polaroid')) {
                els = Array.from(root.querySelectorAll(e.target.tagName + (e.target.className ? '.' + e.target.className.split(' ').join('.') : '')));
              }
              els.forEach(function(el, i) {
                var animName = 'rvFadeUp';
                var delay = i * getStagger(0.08);
                var dur = getDuration(0.7);
                if (el.classList.contains('rv-portrait') || el.classList.contains('rv-cd-box') || el.classList.contains('ud-polaroid')) {
                  animName = 'rvScaleIn'; dur = getDuration(0.6);
                } else if (el.classList.contains('rv-hindi')) {
                  animName = 'rvDrawLine'; dur = getDuration(1.2);
                } else if (el.classList.contains('rv-crest')) {
                  animName = 'rvRotateIn'; dur = getDuration(0.8);
                } else if (el.classList.contains('rv-event-img')) {
                  animName = 'rvScaleIn'; dur = getDuration(0.6);
                } else if (el.classList.contains('rv-couple-sm')) {
                  animName = 'rvScaleIn'; dur = getDuration(0.6);
                } else if (el.classList.contains('rv-card-box')) {
                  animName = 'rvSlideInLeft'; dur = getDuration(0.7);
                }
                applyAnim(el, animName, delay, dur);
              });
              io.unobserve(e.target);
            }
          });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        Object.keys(sectionSelectors).forEach(function(key) {
          sectionSelectors[key].forEach(function(s) {
            root.querySelectorAll(s.sel).forEach(function(el) { io.observe(el); });
          });
        });
      } else {
        Object.keys(sectionSelectors).forEach(function(key) {
          sectionSelectors[key].forEach(function(s) {
            root.querySelectorAll(s.sel).forEach(function(el) {
              el.style.opacity = '1';
              el.style.transform = 'none';
            });
          });
        });
      }
    })();` : ''}

    /* RoyalVows Calendar Utility for Exported HTML */
    (function() {
      function escapeIcs(text) {
        return text.replace(/\\\\/g, '\\\\\\\\').replace(/;/g, '\\\\;').replace(/,/g, '\\\\,').replace(/\\n/g, '\\\\n').replace(/\\r/g, '');
      }
      function slugify(text) {
        return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 50);
      }
      function formatGoogleCalDate(dateStr, timeStr) {
        try {
          var date = new Date(dateStr + 'T' + (timeStr || '00:00') + ':00');
          if (isNaN(date.getTime())) {
            var d = new Date(dateStr + 'T00:00:00');
            if (isNaN(d.getTime())) return '';
            return d.toISOString().slice(0, 10).replace(/-/g, '');
          }
          return date.toISOString().replace(/[-:]/g, '').split('.')[0];
        } catch { return ''; }
      }
      function formatGoogleCalEndDate(dateStr, timeStr) {
        try {
          var date = new Date(dateStr + 'T' + (timeStr || '00:00') + ':00');
          if (isNaN(date.getTime())) {
            var d = new Date(dateStr + 'T00:00:00');
            if (isNaN(d.getTime())) return '';
            return d.toISOString().slice(0, 10).replace(/-/g, '');
          }
          var end = new Date(date.getTime() + 2 * 60 * 60 * 1000);
          return end.toISOString().replace(/[-:]/g, '').split('.')[0];
        } catch { return ''; }
      }
      window.buildGoogleCalendarUrlVanilla = function(event, coupleNames) {
        var start = formatGoogleCalDate(event.date, event.time);
        var end = formatGoogleCalEndDate(event.date, event.time);
        if (!start) return '';
        var params = new URLSearchParams({
          action: 'TEMPLATE',
          text: event.name + ' – ' + coupleNames,
          dates: start + '/' + end,
          location: event.venue || '',
          details: [event.description, event.venue ? 'Venue: ' + event.venue : '', event.date ? 'Date: ' + event.date + ' at ' + (event.time || 'TBD') : ''].filter(Boolean).join('\\n')
        });
        return 'https://calendar.google.com/calendar/render?' + params.toString();
      };
      window.downloadEventIcsVanilla = function(event, coupleNames) {
        var start = formatGoogleCalDate(event.date, event.time);
        var end = formatGoogleCalEndDate(event.date, event.time);
        var now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
        var uid = slugify(event.name) + '-' + Date.now() + '@royalvows.studio';
        var lines = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//RoyalVows Studio//Wedding Calendar//EN',
          'CALSCALE:GREGORIAN',
          'METHOD:PUBLISH',
          'BEGIN:VEVENT',
          'UID:' + uid,
          'DTSTAMP:' + now,
          start ? 'DTSTART:' + start : '',
          end ? 'DTEND:' + end : '',
          'SUMMARY:' + escapeIcs(event.name + ' – ' + coupleNames),
          event.venue ? 'LOCATION:' + escapeIcs(event.venue) : '',
          'DESCRIPTION:' + escapeIcs([event.description, event.venue ? 'Venue: ' + event.venue : '', event.date ? 'Date: ' + event.date + ' at ' + (event.time || 'TBD') : '', 'Added via RoyalVows Studio'].filter(Boolean).join('\\n')),
          'END:VEVENT',
          'END:VCALENDAR'
        ].filter(Boolean);
        var icsContent = lines.join('\\r\\n');
        var blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = slugify(event.name) + '.ics';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };
    })();
  </script>
</body>
</html>`;
}

/**
 * Minimal, zero-dependency ZIP archive builder (Store method + CRC32)
 * packages `index.html` and any embedded data-URL images into `assets/`.
 */
export function buildZipArchive(
  project: Project,
  theme: WebsiteThemeConfig,
  content: WebsiteContentConfig
): Blob {
  const files: { name: string; data: Uint8Array }[] = [];
  const overrides: Record<string, string> = {};

  const maybeExtractDataUrl = (key: string, url?: string) => {
    if (!url || !url.startsWith('data:image/')) return;
    const match = url.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!match) return;
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const binStr = atob(match[2]);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    const assetPath = `assets/${key}.${ext}`;
    files.push({ name: assetPath, data: bytes });
    overrides[key] = assetPath;
  };

  maybeExtractDataUrl('blessing', content.blessingImageUrl);
  maybeExtractDataUrl('heroBg', content.heroBgUrl);
  maybeExtractDataUrl('bride', content.bridePhotoUrl);
  maybeExtractDataUrl('groom', content.groomPhotoUrl);
  maybeExtractDataUrl('couple', content.couplePhotoUrl);
  content.moments.forEach((m, idx) => maybeExtractDataUrl(`moment-${idx}`, m.imageUrl));
  content.events.forEach((ev, idx) => maybeExtractDataUrl(`event-${idx}`, ev.imageUrl));

  const html = generateStandaloneHtml(project, theme, content, overrides);
  files.unshift({ name: 'index.html', data: new TextEncoder().encode(html) });

  // Add vercel.json for SPA routing on Vercel
  const vercelJson = JSON.stringify({
    rewrites: [{ source: '/(.*)', destination: '/index.html' }],
  }, null, 2);
  files.push({ name: 'vercel.json', data: new TextEncoder().encode(vercelJson) });

  // Add _redirects for Netlify SPA routing
  const redirects = `/*    /index.html   200\n`;
  files.push({ name: '_redirects', data: new TextEncoder().encode(redirects) });

  return createZipBlob(files);
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBlob(entries: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob([...localParts, ...centralParts, eocd] as BlobPart[], { type: 'application/zip' });
}

export function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
