import type { Project, WebsiteThemeConfig, WebsiteContentConfig } from '@/types';
import { DEFAULT_MOMENTS } from './defaults';
import { generateAnimationStylesheet } from './animationEngine';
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
function collectFontFamilies(_theme: WebsiteThemeConfig, content: WebsiteContentConfig): Set<string> {
  const fonts = new Set<string>();
  // Udaipur layout uses specific fonts
  fonts.add('Cinzel');
  fonts.add('Cormorant Garamond');
  fonts.add('DM Sans');
  fonts.add('Great Vibes');
  fonts.add('Playfair Display');
  fonts.add('Dancing Script');
  fonts.add('Rozha One');
  fonts.add('Tiro Devanagari Hindi');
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

function escapeHtml(str: string | undefined | null): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateUdaipurStandaloneHtml(
  project: Project,
  _theme: WebsiteThemeConfig,
  content: WebsiteContentConfig,
  assetOverrides: Record<string, string> = {}
): string {
  const bride = project.bride_name?.trim() || 'Bride';
  const groom = project.groom_name?.trim() || 'Groom';
  const anim = {
    openingGate: content.animations?.openingGate || 'royal-doors',
    heroEntrance: content.animations?.heroEntrance || 'majestic-bloom',
    cardRevealStyle: content.animations?.cardRevealStyle || '3d-flip',
    scrollEntrance: content.animations?.scrollEntrance || 'fade-up',
    cardAccentEffect: content.animations?.cardAccentEffect || 'gold-shimmer',
    ambientParticles: content.animations?.ambientParticles || 'gold-sparkles',
    backgroundAmbience: content.animations?.backgroundAmbience || 'subtle-glow',
    sectionTransition: content.animations?.sectionTransition || 'royal-curtain',
    countdownTick: content.animations?.countdownTick || 'flip-digit',
  };
  const title = `${groom} & ${bride} — Wedding Invitation`;
  const desc = `${content.announcement} · ${project.wedding_date || ''} · ${project.venue_name || ''}`;
  const resolveAsset = (key: string, original?: string) => assetOverrides[key] || original || '';

  const ogImg =
    resolveAsset('couple', content.couplePhotoUrl) ||
    resolveAsset('moment-0', content.moments[0]?.imageUrl) ||
    '';

  const groomImg = resolveAsset('groom', content.groomPhotoUrl) || '/assets/templates/udaipur-groom-portrait.jpg';
  const brideImg = resolveAsset('bride', content.bridePhotoUrl) || '/assets/templates/udaipur-bride-portrait.jpg';
  const heroBgImg = resolveAsset('heroBg', content.heroBgUrl) || '/assets/templates/udaipur-courtyard-bg.jpg';

  const moments = (content.moments && content.moments.length > 0 ? content.moments : DEFAULT_MOMENTS).map(
    (m, idx) => ({
      imageUrl: resolveAsset(`moment-${idx}`, m.imageUrl),
      caption: m.caption || 'Forever Together',
    })
  );

  const primaryEvent = content.events[0] || {
    id: 'ev-main',
    name: 'Royal Wedding & Pheras',
    date: project.wedding_date || 'February 14, 2027',
    time: project.wedding_time || '18:30',
    venue: project.venue_name || 'Taj Lake Palace, Udaipur',
    description: 'Join us under the starlit Udaipur sky as we exchange our sacred vows.',
    imageUrl: '',
  };
  const primaryEventImg = resolveAsset('event-0', primaryEvent.imageUrl) || '/assets/templates/udaipur-mandap-bg.jpg';
  const extraEvents = content.events.slice(1);

  const isoTarget = project.wedding_date
    ? `${project.wedding_date}T${project.wedding_time || '18:30'}:00`
    : '2027-02-14T18:30:00';

  const jharokhaArch = (
    name: string,
    role: string,
    photoUrl: string,
    delayMs: number,
    gradId: string
  ) => {
    const initial = escapeHtml(name.charAt(0).toUpperCase() || 'A');
    const inner = photoUrl
      ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(name)}" class="ud-arch-img" />`
      : `<div class="ud-arch-placeholder"><div class="ud-arch-mono">${initial}</div><span>${escapeHtml(role)}</span></div>`;

    return `
      <div class="ud-arch-wrap" style="--ud-delay:${delayMs}ms">
        <div class="ud-arch-frame">
          <svg viewBox="0 0 240 320" class="ud-arch-svg" aria-hidden="true">
            <defs>
              <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#f3d879" />
                <stop offset="45%" stop-color="#d4af37" />
                <stop offset="100%" stop-color="#9c7a1c" />
              </linearGradient>
            </defs>
            <path d="M16,308 L16,132 Q16,98 34,82 Q44,62 64,54 Q76,34 98,28 Q112,14 120,10 Q128,14 142,28 Q164,34 176,54 Q196,62 206,82 Q224,98 224,132 L224,308 Z" fill="#faf6ef" stroke="url(#${gradId})" stroke-width="6" />
            <path d="M25,299 L25,134 Q25,104 42,90 Q52,70 70,62 Q82,44 102,38 Q114,25 120,21 Q126,25 138,38 Q158,44 170,62 Q188,70 198,90 Q215,104 215,134 L215,299 Z" fill="none" stroke="#d4af37" stroke-width="1.5" stroke-dasharray="4 3" />
            <circle cx="120" cy="7" r="4" fill="#d4af37" />
          </svg>
          <div class="ud-arch-inner">${inner}</div>
        </div>
        <div class="ud-nameplate">${escapeHtml(name)}</div>
      </div>
    `;
  };

  const mandapSvg = `
    <div class="ud-mandap-art">
      <div class="ud-moon"></div>
      <svg viewBox="0 0 560 320" class="ud-mandap-svg" aria-hidden="true">
        <path d="M0,250 Q120,190 250,235 Q390,185 560,240 L560,320 L0,320 Z" fill="#0f1c30" opacity="0.28" />
        <rect x="70" y="160" width="420" height="110" fill="#faf6ef" stroke="#d4af37" stroke-width="2" />
        <path d="M210,160 Q280,72 350,160 Z" fill="#faf6ef" stroke="#d4af37" stroke-width="2.5" />
        <line x1="280" y1="90" x2="280" y2="72" stroke="#d4af37" stroke-width="2.5" />
        <circle cx="280" cy="69" r="4" fill="#d4af37" />
        <path d="M100,160 Q140,110 180,160 Z" fill="#faf6ef" stroke="#d4af37" stroke-width="2" />
        <path d="M380,160 Q420,110 460,160 Z" fill="#faf6ef" stroke="#d4af37" stroke-width="2" />
        <path d="M94,270 L94,205 Q120,176 146,205 L146,270 Z" fill="#0f1c30" opacity="0.82" stroke="#d4af37" stroke-width="2" />
        <path d="M174,270 L174,205 Q200,176 226,205 L226,270 Z" fill="#0f1c30" opacity="0.82" stroke="#d4af37" stroke-width="2" />
        <path d="M254,270 L254,205 Q280,176 306,205 L306,270 Z" fill="#0f1c30" opacity="0.82" stroke="#d4af37" stroke-width="2" />
        <path d="M334,270 L334,205 Q360,176 386,205 L386,270 Z" fill="#0f1c30" opacity="0.82" stroke="#d4af37" stroke-width="2" />
        <path d="M414,270 L414,205 Q440,176 466,205 L466,270 Z" fill="#0f1c30" opacity="0.82" stroke="#d4af37" stroke-width="2" />
        <path d="M95,172 Q185,200 280,172 Q375,200 465,172" fill="none" stroke="#f58220" stroke-width="5" stroke-dasharray="2 7" stroke-linecap="round" />
        <rect x="0" y="270" width="560" height="50" fill="#1d4d9b" opacity="0.85" />
      </svg>
      <span class="ud-mandap-tag">${escapeHtml(primaryEvent.venue)}</span>
    </div>
  `;

  const vineSvg = (flip = false) => `
    <svg viewBox="0 0 600 36" class="ud-vine ${flip ? 'ud-vine--flip' : ''}" aria-hidden="true">
      <path d="M40,18 Q170,6 300,18 T560,18" fill="none" stroke="#9bb7e8" stroke-width="1.5" />
      <path d="M90,18 Q200,28 300,18 T510,18" fill="none" stroke="#d4af37" stroke-width="1" stroke-dasharray="3 4" />
      <circle cx="120" cy="18" r="4.5" fill="#286fd1" /><circle cx="120" cy="18" r="1.8" fill="#fbbf24" />
      <circle cx="210" cy="18" r="4.5" fill="#f58220" /><circle cx="210" cy="18" r="1.8" fill="#fbbf24" />
      <circle cx="300" cy="18" r="6.5" fill="#286fd1" /><circle cx="300" cy="18" r="2.5" fill="#fbbf24" />
      <circle cx="390" cy="18" r="4.5" fill="#f58220" /><circle cx="390" cy="18" r="1.8" fill="#fbbf24" />
      <circle cx="480" cy="18" r="4.5" fill="#286fd1" /><circle cx="480" cy="18" r="1.8" fill="#fbbf24" />
    </svg>
  `;

  const momentsJson = JSON.stringify(moments).replace(/</g, '\\u003c');
  const positionsJson = JSON.stringify(content.elementPositions || {}).replace(/</g, '\\u003c');

  const customPagesHtml = content.sections
    .filter((s) => s.enabled && String(s.id).startsWith('custom-'))
    .map((s, idx) => {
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
  <section class="ud-intro rv-reveal" id="rv-sec-${escapeHtml(s.id)}" style="position:relative;${bgCss}${textCss}">
    ${(s.overlayOpacity ?? 0) > 0 ? `<div aria-hidden="true" style="position:absolute;inset:0;background:rgba(10,14,24,${s.overlayOpacity});pointer-events:none"></div>` : ''}
    <div style="position:relative;z-index:1;max-width:680px;margin:0 auto;padding:32px;border:2px solid var(--gold);border-radius:18px;background:${isDark ? 'rgba(0,0,0,0.28)' : '#fff'}">
      ${s.badgeText ? `<span data-rv-drag="${escapeHtml(s.id)}-badge" style="display:inline-block;margin-bottom:10px;padding:4px 12px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;background:rgba(212,175,55,0.2);color:inherit">${escapeHtml(s.badgeText)}</span>` : ''}
      ${s.subtitle ? `<p data-rv-drag="${escapeHtml(s.id)}-subtitle" class="ud-eyebrow" style="color:${isDark ? '#f7e5b0' : 'var(--royal-blue)'}">${escapeHtml(s.subtitle)}</p>` : ''}
      <h2 data-rv-drag="${escapeHtml(s.id)}-title" style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2.1rem;margin-bottom:14px">${escapeHtml(s.label)}</h2>
      ${resolveAsset(`custom-${idx}`, s.imageUrl) ? `<img data-rv-drag="${escapeHtml(s.id)}-image" src="${escapeHtml(resolveAsset(`custom-${idx}`, s.imageUrl))}" alt="${escapeHtml(s.label)}" style="width:100%;max-width:420px;height:220px;object-fit:cover;border-radius:12px;border:2px solid var(--gold);margin:0 auto 14px;display:block" />` : ''}
      ${s.body ? `<p data-rv-drag="${escapeHtml(s.id)}-body" style="font-size:0.92rem;opacity:0.88">${escapeHtml(s.body)}</p>` : ''}
      ${s.ctaLabel && s.ctaUrl ? `<a data-rv-drag="${escapeHtml(s.id)}-cta" href="${escapeHtml(s.ctaUrl)}" target="_blank" rel="noopener noreferrer" class="ud-pill ud-pill--fill" style="margin-top:16px">${escapeHtml(s.ctaLabel)}</a>` : ''}
    </div>
  </section>`;
    })
    .join('\n');

  const isSecOn = (id: string) => {
    const found = content.sections.find((s) => s.id === id);
    return found ? found.enabled : true;
  };

  // Collect all font families for dynamic Google Fonts loading
  const fontFamilies = collectFontFamilies(_theme, content);
  const googleFontsHref = buildGoogleFontsHref(fontFamilies);

  // Countdown typography from section meta (venue/countdown sections)
  const countdownSection = content.sections.find((s) => s.id === 'countdown' || s.id === 'venue');
  const cdNumberFont = countdownSection?.countdownNumberFont || 'Cormorant Garamond';
  const cdNumberSize = countdownSection?.countdownNumberSize || '1.75rem';
  const cdNumberColor = countdownSection?.countdownNumberColor || 'var(--royal-blue)';
  const cdLabelFont = countdownSection?.countdownLabelFont || 'DM Sans';
  const cdLabelSize = countdownSection?.countdownLabelSize || '0.62rem';
  const cdLabelColor = countdownSection?.countdownLabelColor || 'var(--royal-blue)';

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
      --periwinkle: #A9C6D8;
      --royal-blue: #173F73;
      --cream: #F8F3E8;
      --gold: #C8A45D;
      --navy: #102747;
      --champagne: #E8D7B7;
      --marigold: #f58220;
      --font-countdown-number: '${cdNumberFont}', Georgia, serif;
      --font-countdown-label: '${cdLabelFont}', sans-serif;
      --cd-number-size: ${cdNumberSize};
      --cd-label-size: ${cdLabelSize};
      --cd-number-color: ${cdNumberColor};
      --cd-label-color: ${cdLabelColor};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: clip; }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      background: var(--cream);
      color: var(--navy);
      line-height: 1.6;
      overflow-x: clip;
    }
    .ud-hero {
      min-height: 100vh;
      min-height: 100svh;
      min-height: max(100svh, 740px);
      background-color: #9bb7e8;
      background-image:
        linear-gradient(180deg, rgba(184, 206, 245, 0.34) 0%, rgba(155, 183, 232, 0.16) 52%, rgba(15, 28, 48, 0.28) 100%),
        url('${escapeHtml(heroBgImg)}');
      background-size: cover;
      background-position: center;
      padding: 48px 14px 72px;
      text-align: center;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .ud-hindi {
      font-family: 'Tiro Devanagari Hindi', 'Rozha One', serif;
      font-size: clamp(1.25rem, 3vw, 1.65rem);
      color: var(--navy);
    }
    .ud-eyebrow {
      font-size: 0.7rem;
      letter-spacing: 0.25em;
      text-transform: uppercase;
      font-weight: 600;
      opacity: 0.75;
      margin: 4px 0 8px;
    }
    .ud-garland { width: min(640px, 100%); margin: 0 auto; display: block; }
    .ud-arches {
      position: relative;
      max-width: 720px;
      margin: 6px auto 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: end;
    }
    @keyframes udArchReveal {
      from { opacity: 0; transform: translateY(20px) scale(0.94); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .ud-arch-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      opacity: 0;
      animation: udArchReveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      animation-delay: var(--ud-delay, 0ms);
    }
    .ud-arch-frame {
      position: relative;
      width: min(230px, 100%);
      aspect-ratio: 3 / 4;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .ud-arch-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      filter: drop-shadow(0 10px 22px rgba(15, 28, 48, 0.22));
    }
    .ud-arch-inner {
      position: relative;
      z-index: 2;
      width: 78%;
      height: 84%;
      margin-top: 14px;
      border-radius: 110px 110px 10px 10px;
      overflow: hidden;
      background: linear-gradient(180deg, #e8effa 0%, #d4e2f7 100%);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .ud-arch-img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
    .ud-arch-placeholder { display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .ud-arch-mono {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      border: 2px solid var(--gold);
      background: radial-gradient(circle at 30% 30%, #286fd1, #0f1c30);
      color: var(--cream);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 2rem;
      font-style: italic;
      font-weight: 600;
    }
    .ud-arch-placeholder span {
      font-size: 0.65rem;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: var(--royal-blue);
      font-weight: 600;
    }
    .ud-nameplate {
      position: relative;
      z-index: 3;
      margin-top: -12px;
      padding: 6px 20px;
      border-radius: 999px;
      background: linear-gradient(135deg, #f3d879 0%, #d4af37 55%, #b89122 100%);
      border: 1.5px solid var(--cream);
      color: var(--navy);
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-weight: 600;
      font-size: 1rem;
      box-shadow: 0 6px 16px rgba(15, 28, 48, 0.2);
    }
    .ud-lotus-crest {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      z-index: 10;
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, #f7e49c, #d4af37 65%, #9c7a1c 100%);
      border: 2px solid var(--cream);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(15, 28, 48, 0.25);
    }
    .ud-intro {
      padding: 76px 20px;
      text-align: center;
      background: var(--cream);
      border-top: 4px double var(--gold);
      border-bottom: 4px double var(--gold);
    }
    .ud-vine { width: min(560px, 100%); height: 28px; display: block; margin: 0 auto; }
    .ud-vine--flip { transform: rotate(180deg); }
    .ud-names {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: clamp(2.4rem, 6vw, 3.6rem);
      font-weight: 600;
      color: #FAF5EC;
      margin: 10px 0 8px;
    }
    .ud-names span { color: #E8C67A; }
    .ud-pill-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      max-width: 360px;
      margin: 26px auto;
    }
    .ud-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 11px 16px;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      touch-action: manipulation;
      transition: transform 0.2s ease, background-color 0.2s ease;
    }
    .ud-pill:active { transform: scale(0.98); }
    .ud-pill--fill { background: var(--royal-blue); color: #fff; border: 2px solid var(--royal-blue); }
    .ud-pill--outline { background: #fff; color: var(--royal-blue); border: 2px solid var(--royal-blue); }
    .ud-split {
      display: grid;
      grid-template-columns: 2fr 1fr;
      border-top: 1px solid var(--gold);
      border-bottom: 1px solid var(--gold);
      background: var(--cream);
    }
    @media (max-width: 768px) { .ud-split { grid-template-columns: 1fr; } }
    .ud-mandap-art {
      position: relative;
      min-height: 320px;
      background: linear-gradient(180deg, #1a3561 0%, #286fd1 46%, #9bb7e8 82%, #faf6ef 100%);
      display: flex;
      align-items: flex-end;
      overflow: hidden;
    }
    .ud-moon {
      position: absolute;
      top: 28px;
      right: 36px;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(250, 246, 239, 0.92);
      box-shadow: 0 0 32px rgba(250, 246, 239, 0.7);
    }
    .ud-mandap-svg { width: 100%; height: auto; display: block; }
    .ud-mandap-tag {
      position: absolute;
      bottom: 14px;
      left: 16px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(15, 28, 48, 0.78);
      border: 1px solid rgba(212, 175, 55, 0.65);
      color: var(--cream);
      font-size: 0.7rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .ud-event-panel {
      padding: 40px 32px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: var(--cream);
    }
    .ud-event-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 2rem;
      color: var(--navy);
      margin-bottom: 14px;
    }
    .ud-event-meta { font-size: 0.9rem; margin-bottom: 8px; opacity: 0.85; }
    .ud-moments {
      background: var(--navy);
      color: var(--cream);
      padding: 88px 16px;
      text-align: center;
      overflow-x: clip;
    }
    .ud-moments .ud-eyebrow { color: var(--cream) !important; }
    .ud-stage {
      position: relative;
      max-width: 780px;
      margin: 28px auto 0;
      min-height: 360px;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
    }
    .ud-polaroid {
      width: 270px;
      background: #fff;
      padding: 14px 14px 22px;
      border-radius: 3px;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
      position: relative;
      z-index: 5;
    }
    .ud-polaroid img { width: 100%; aspect-ratio: 4 / 4.2; object-fit: cover; display: block; }
    .ud-polaroid-cap {
      font-family: 'Great Vibes', 'Dancing Script', cursive;
      font-size: clamp(0.75rem, 1.05vw, 0.9rem);
      color: #1B3B66;
      margin-top: 14px;
      line-height: 1.2;
      text-align: center;
      white-space: normal;
      word-break: break-word;
      overflow: visible;
      text-overflow: unset;
    }
    .ud-peek {
      position: absolute;
      width: 190px;
      background: #fff;
      padding: 10px 10px 30px;
      opacity: 0.42;
      cursor: pointer;
      border: none;
      transition: opacity 0.2s;
    }
    .ud-peek:hover { opacity: 0.7; }
    .ud-peek img { width: 100%; height: 170px; object-fit: cover; display: block; }
    .ud-peek--left { left: 24px; transform: scale(0.9) rotate(-6deg); }
    .ud-peek--right { right: 24px; transform: scale(0.9) rotate(6deg); }
    @media (max-width: 640px) { .ud-peek { display: none; } }
    .ud-nav-btn {
      position: absolute;
      z-index: 10;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(212, 175, 55, 0.6);
      background: rgba(250, 246, 239, 0.16);
      color: var(--cream);
      cursor: pointer;
      font-size: 1.1rem;
    }
    .ud-nav-btn--prev { left: 10px; }
    .ud-nav-btn--next { right: 10px; }
    .ud-counter { margin-top: 22px; font-size: 0.78rem; letter-spacing: 0.22em; color: var(--gold); font-weight: 600; }
    .ud-countdown-sec { padding: 52px 20px; text-align: center; background: var(--cream); }
    .ud-cd-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      max-width: 400px;
      margin: 22px auto 0;
    }
    .ud-cd-box {
      background: #fff;
      border: 1px solid var(--gold);
      border-radius: 12px;
      padding: 12px 6px;
    }
    .ud-cd-box span {
      display: block;
      font-family: var(--font-countdown-number);
      font-style: italic;
      font-size: var(--cd-number-size);
      font-weight: 600;
      color: var(--cd-number-color);
    }
    .ud-cd-box small { font-family: var(--font-countdown-label); font-size: var(--cd-label-size); color: var(--cd-label-color); text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.65; }
    .ud-rsvp {
      background: var(--navy);
      color: var(--cream);
      padding: 56px 20px calc(84px + env(safe-area-inset-bottom));
      text-align: center;
    }
    .ud-rsvp-card {
      max-width: 420px;
      margin: 22px auto 0;
      background: var(--cream);
      color: var(--navy);
      padding: 22px;
      border-radius: 16px;
      border: 2px solid var(--gold);
    }
    .ud-rsvp-card input {
      width: 100%;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid var(--periwinkle);
      margin-bottom: 12px;
      font-size: 0.9rem;
    }
    .ud-float-left {
      position: fixed;
      bottom: max(20px, env(safe-area-inset-bottom));
      left: 20px;
      z-index: 60;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: var(--navy);
      color: var(--cream);
      border: 2px solid var(--gold);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      cursor: pointer;
      touch-action: manipulation;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }
    .ud-float-rsvp {
      position: fixed;
      bottom: max(20px, env(safe-area-inset-bottom));
      right: 20px;
      z-index: 60;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 11px 22px;
      border-radius: 999px;
      background: var(--royal-blue);
      color: #fff;
      border: 1.5px solid var(--gold);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 600;
      touch-action: manipulation;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .ud-float-rsvp.is-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(8px);
    }
    .rv-reveal { opacity: 0; transform: translateY(22px); transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1); }
    [data-rv-scroll="none"] .rv-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
    [data-rv-scroll="zoom-soft"] .rv-reveal { transform: scale(0.94); }
    [data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(odd) { transform: translateX(-28px); }
    [data-rv-scroll="alternating-slide"] .rv-reveal:nth-of-type(even) { transform: translateX(28px); }
    .rv-reveal.is-visible { opacity: 1; transform: translate3d(0,0,0) scale(1) !important; }
    @keyframes rvFlipDigit { 0% { transform: perspective(360px) rotateX(-75deg); opacity: 0.45; } 100% { transform: perspective(360px) rotateX(0deg); opacity: 1; } }
    [data-rv-countdown="flip-digit"] .rv-cd-flip { display: inline-block; animation: rvFlipDigit 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    [data-rv-countdown="marigold-bloom"] .rv-cd-flip { display: inline-block; animation: rvCdMarigold 0.5s cubic-bezier(0.22, 1, 0.36, 1); }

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

    @media (prefers-reduced-motion: reduce) {
      .ud-arch-wrap { animation: none !important; opacity: 1 !important; transform: none !important; }
      .rv-reveal { transition: none !important; opacity: 1 !important; transform: none !important; }
      [data-rv-countdown="flip-digit"] .rv-cd-flip { animation: none !important; }
    }
    [data-rv-reduced-motion="1"] *, [data-rv-reduced-motion="1"] *::before, [data-rv-reduced-motion="1"] *::after, [data-rv-anim-skip="1"], [data-rv-anim-skip="1"] * { animation: none !important; transition: none !important; }
    [data-rv-reduced-motion="1"] .ud-arch-wrap, [data-rv-reduced-motion="1"] .rv-reveal, [data-rv-anim-skip="1"].rv-reveal { opacity: 1 !important; transform: none !important; }
    ${content.animationStudio?.enabled ? generateAnimationStylesheet({...anim, cardRevealStyle: '3d-flip', scrollEntrance: 'fade-up', cardAccentEffect: 'gold-shimmer', ambientParticles: 'gold-sparkles', backgroundAmbience: 'subtle-glow', sectionTransition: 'royal-curtain'}, content.animationStudio.intensity || 'balanced', content.animationStudio.speed || 'normal') : ''}
    ${content.sections
      .filter((s) => s.enabled && s.customCss?.trim())
      .map((s) => scopeSectionCss(s.id, s.customCss || '').replace(/<\/style/gi, '<\\/style'))
      .join('\n    ')}
    ${generateMobileOverridesCss(content.elementStyles)}
  </style>
</head>
<body data-gate="${escapeHtml(anim.openingGate)}" data-hero-anim="${escapeHtml(anim.heroEntrance)}" data-card-reveal="${escapeHtml(anim.cardRevealStyle)}" data-scroll-anim="${escapeHtml(anim.scrollEntrance)}" data-accent="${escapeHtml(anim.cardAccentEffect)}" data-particles="${escapeHtml(anim.ambientParticles)}" data-countdown-anim="${escapeHtml(anim.countdownTick)}" data-section-trans="${escapeHtml(anim.sectionTransition)}" data-ambience="${escapeHtml(anim.backgroundAmbience)}" ${content.animationStudio?.reducedMotion ? 'data-rv-reduced-motion="1"' : ''} ${content.animationStudio?.enabled ? `data-rv-auto-animate="${escapeHtml(content.animationStudio.preset)}"` : ''}>
  ${content.musicUrl ? `<audio id="ud-audio" src="${escapeHtml(content.musicUrl)}" loop preload="none"></audio>` : ''}

  <section class="ud-hero" id="rv-sec-hero">
    <p class="ud-hindi" data-rv-drag="hero-blessing">${escapeHtml(content.hindiBlessing || 'ॐ श्री गणेशाय नमः')}</p>
    <p class="ud-eyebrow" data-rv-drag="hero-location">${escapeHtml(content.heroLocationLabel || 'Udaipur · City of Lakes')}</p>
    <svg viewBox="0 0 520 74" class="ud-garland" aria-hidden="true">
      <path d="M12,8 Q130,66 260,16 Q390,66 508,8" fill="none" stroke="#2f6f3e" stroke-width="3" stroke-linecap="round" />
      <circle cx="40" cy="24" r="9" fill="#f58220" /><circle cx="68" cy="36" r="10" fill="#fbbf24" />
      <circle cx="98" cy="44" r="9" fill="#f58220" /><circle cx="130" cy="47" r="10" fill="#fbbf24" />
      <circle cx="162" cy="44" r="9" fill="#f58220" /><circle cx="192" cy="35" r="10" fill="#fbbf24" />
      <circle cx="222" cy="22" r="9" fill="#f58220" /><circle cx="260" cy="18" r="10" fill="#fbbf24" />
      <circle cx="298" cy="22" r="9" fill="#f58220" /><circle cx="328" cy="35" r="10" fill="#fbbf24" />
      <circle cx="358" cy="44" r="9" fill="#f58220" /><circle cx="390" cy="47" r="10" fill="#fbbf24" />
      <circle cx="422" cy="44" r="9" fill="#f58220" /><circle cx="452" cy="36" r="10" fill="#fbbf24" />
      <circle cx="480" cy="24" r="9" fill="#f58220" />
    </svg>
    <div class="ud-arches">
      ${jharokhaArch(groom, 'The Groom', groomImg, 0, 'udGoldG')}
      <div class="ud-lotus-crest" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="32" height="32">
          <path d="M24,8 C28,16 32,22 24,34 C16,22 20,16 24,8 Z" fill="#0f1c30" />
          <path d="M24,34 C14,28 10,20 12,13 C18,17 22,24 24,34 Z" fill="#286fd1" />
          <path d="M24,34 C34,28 38,20 36,13 C30,17 26,24 24,34 Z" fill="#286fd1" />
          <circle cx="24" cy="37" r="2.2" fill="#f58220" />
        </svg>
      </div>
      ${jharokhaArch(bride, 'The Bride', brideImg, 600, 'udGoldB')}
    </div>
  </section>

  <section class="ud-intro rv-reveal" id="rv-sec-couple">
    ${vineSvg(false)}
    <p class="ud-eyebrow" data-rv-drag="couple-announcement" style="color:var(--royal-blue);margin-top:16px">${escapeHtml(content.announcement)}</p>
    <h1 class="ud-names" data-rv-drag="couple-names">${escapeHtml(groom)} <span>&amp;</span> ${escapeHtml(bride)}</h1>
    <p data-rv-drag="couple-subtitle" style="max-width:460px;margin:0 auto;font-size:0.9rem;opacity:0.78">${escapeHtml(content.blessingSubtitle)}</p>
    <div class="ud-pill-grid" data-rv-drag="couple-pills">
      <a href="#rv-sec-events" class="ud-pill ud-pill--fill">View Events</a>
      <a href="${escapeHtml(content.mapUrl || '#rv-sec-venue')}" ${content.mapUrl ? 'target="_blank" rel="noopener noreferrer"' : ''} class="ud-pill ud-pill--outline">Venue Map</a>
      <a href="#rv-sec-moments" class="ud-pill ud-pill--outline">Our Story</a>
      <a href="#udaipur-rsvp" class="ud-pill ud-pill--fill">Blessings</a>
    </div>
    ${vineSvg(true)}
  </section>

  <section class="ud-split rv-reveal" id="rv-sec-events">
    <div>
      ${primaryEventImg ? `<img src="${escapeHtml(primaryEventImg)}" alt="${escapeHtml(primaryEvent.name)}" style="width:100%;height:100%;min-height:460px;object-fit:cover;display:block" />` : mandapSvg}
    </div>
    <div class="ud-event-panel">
      <span class="ud-eyebrow" style="color:var(--royal-blue);margin:0 0 6px">Wedding Ceremony</span>
      <h2 class="ud-event-title">${escapeHtml(primaryEvent.name)}</h2>
      <p class="ud-event-meta">📅 ${escapeHtml(primaryEvent.date)}</p>
      <p class="ud-event-meta">⏰ ${escapeHtml(primaryEvent.time)}</p>
      <p class="ud-event-meta">📍 ${escapeHtml(primaryEvent.venue)}</p>
      ${primaryEvent.description ? `<p style="font-size:0.85rem;font-style:italic;opacity:0.72;border-top:1px solid var(--gold);padding-top:12px;margin-top:10px">${escapeHtml(primaryEvent.description)}</p>` : ''}
    </div>
  </section>

  ${extraEvents.length > 0 ? `
  <section style="padding:28px 20px;background:#fff;border-bottom:1px solid rgba(212,175,55,0.35)">
    <div style="max-width:960px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:16px">
      ${extraEvents.map((ev) => {
        const coupleNames = groom + ' & ' + bride;
        const gcalHref = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.name + ' \u2013 ' + coupleNames) + '&dates=' + (() => { try { var d = new Date(ev.date + 'T' + (ev.time || '00:00') + ':00'); if (isNaN(d.getTime())) return ''; var start = d.toISOString().replace(/[-:]/g, '').split('.')[0]; var end = new Date(d.getTime() + 2*60*60*1000).toISOString().replace(/[-:]/g, '').split('.')[0]; return start + '/' + end; } catch { return ''; } })() + '&location=' + encodeURIComponent(ev.venue || '') + '&details=' + encodeURIComponent([ev.description, ev.venue ? 'Venue: ' + ev.venue : '', ev.date ? 'Date: ' + ev.date + ' at ' + (ev.time || 'TBD') : ''].filter(Boolean).join('\n'));
        const icsOnClick = "downloadEventIcsVanilla(" + JSON.stringify(ev).replace(/"/g, '&quot;') + ", '" + coupleNames + "')";
        return `
        <div style="background:var(--cream);border:1px solid var(--gold);border-radius:12px;padding:18px;flex:1 1 260px;max-width:340px;width:100%">
          <h3 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:1.3rem">${escapeHtml(ev.name)}</h3>
          <p style="font-size:0.78rem;color:var(--royal-blue);font-weight:600;margin:4px 0">${escapeHtml(ev.date)} \u00b7 ${escapeHtml(ev.time)}</p>
          <p style="font-size:0.8rem;opacity:0.75">${escapeHtml(ev.venue)}</p>
          <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(200,164,93,0.3);display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
            <a href="${gcalHref}" target="_blank" rel="noopener noreferrer" class="ud-pill ud-pill--outline" style="font-size:0.7rem;padding:6px 12px;display:inline-flex;align-items:center;gap:6px">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Google Calendar
            </a>
            <button type="button" class="ud-pill ud-pill--fill" style="font-size:0.7rem;padding:6px 12px;display:inline-flex;align-items:center;gap:6px" onclick="${icsOnClick}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Add .ics
            </button>
          </div>
        </div>
      `}).join('')}
    </div>
  </section>` : ''}

  <section class="ud-moments rv-reveal" id="rv-sec-moments">
    <div style="display:inline-block;background:rgba(250,245,236,0.92);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:10px 24px;border-radius:999px;border:1px solid rgba(200,164,93,0.4);box-shadow:0 2px 10px rgba(0,0,0,0.12);position:relative;z-index:10;margin-bottom:8px">
      <p class="ud-eyebrow" style="color:#1B3B66 !important;margin:0 0 2px">${escapeHtml(content.momentsSubtitle || 'Captured Forever')}</p>
      <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2.4rem;color:#1B3B66;margin:0;line-height:1.1">${escapeHtml(content.momentsTitle || 'Our Moments')}</h2>
    </div>
    <div class="ud-stage" id="ud-stage">
      <button type="button" class="ud-peek ud-peek--left" id="ud-peek-prev" aria-label="Previous moment"><img id="ud-peek-prev-img" src="" alt="" /></button>
      <div class="ud-polaroid">
        <img id="ud-main-img" src="${escapeHtml(moments[0].imageUrl)}" alt="${escapeHtml(moments[0].caption)}" />
        <p class="ud-polaroid-cap" id="ud-main-cap">${escapeHtml(moments[0].caption)}</p>
      </div>
      <button type="button" class="ud-peek ud-peek--right" id="ud-peek-next" aria-label="Next moment"><img id="ud-peek-next-img" src="" alt="" /></button>
      <button type="button" class="ud-nav-btn ud-nav-btn--prev" id="ud-prev" aria-label="Previous">&#8249;</button>
      <button type="button" class="ud-nav-btn ud-nav-btn--next" id="ud-next" aria-label="Next">&#8250;</button>
    </div>
    <p class="ud-counter" id="ud-counter">1/${moments.length}</p>
  </section>

  ${isSecOn('venue') ? `<section class="ud-countdown-sec rv-reveal" id="rv-sec-venue">
    <p class="ud-eyebrow" style="color:var(--royal-blue)">Venue &amp; Countdown</p>
    <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2rem">${escapeHtml(project.venue_name || 'Royal Palace Venue')}</h2>
    <p style="font-size:0.86rem;opacity:0.75;margin-top:4px">${escapeHtml(project.venue_address || '')}</p>
    ${content.mapUrl ? `<p style="margin-top:14px"><a href="${escapeHtml(content.mapUrl)}" target="_blank" rel="noopener noreferrer" class="ud-pill ud-pill--fill">Get Directions</a></p>` : ''}
    <div class="ud-cd-grid" data-target="${escapeHtml(isoTarget)}">
      <div class="ud-cd-box"><span id="ud-d">00</span><small>Days</small></div>
      <div class="ud-cd-box"><span id="ud-h">00</span><small>Hours</small></div>
      <div class="ud-cd-box"><span id="ud-m">00</span><small>Mins</small></div>
      <div class="ud-cd-box"><span id="ud-s">00</span><small>Secs</small></div>
    </div>
  </section>` : ''}

  ${customPagesHtml}
  ${(content.canvasElements || []).length > 0 ? `<div style="max-width:780px;margin:0 auto;padding:16px;display:flex;flex-wrap:wrap;justify-content:center;gap:16px">${(content.canvasElements || []).map((el) => `<div data-rv-drag="${escapeHtml(el.id)}" style="${el.width ? `width:${el.width}px;` : ''}${el.height ? `height:${el.height}px;` : ''}display:inline-flex;align-items:center;justify-content:center;padding:8px">${el.kind === 'text' ? `<span style="font-size:1.125rem">${escapeHtml(el.content)}</span>` : el.kind === 'image' ? `<img src="${escapeHtml(el.content)}" alt="${escapeHtml(el.label)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--gold)">${el.content}</div>`}</div>`).join('')}</div>` : ''}

  ${isSecOn('footer') ? `<footer class="ud-rsvp rv-reveal" id="udaipur-rsvp" data-rv-section="footer" data-rv-scroll="none">
    <div style="width:64px;height:64px;margin:0 auto 14px;border-radius:9999px;border:2px solid var(--gold);background:var(--royal-blue);color:#FAF5EC;display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:1.25rem;font-weight:600">${escapeHtml((groom[0] || 'G') + ' & ' + (bride[0] || 'B'))}</div>
    <p class="ud-eyebrow" style="color:var(--periwinkle)">With Love &amp; Gratitude</p>
    <h2 style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:2.2rem;color:#FAF5EC">${escapeHtml(groom)} &amp; ${escapeHtml(bride)}</h2>
    <p style="font-size:0.9rem;color:rgba(250,245,236,0.9);margin-top:8px;max-width:460px;margin-left:auto;margin-right:auto">${escapeHtml(content.thankYouMessage || 'Your presence and blessings mean the world to us.')}</p>
    ${content.closingBlessing ? `<p style="font-size:0.8rem;font-style:italic;color:rgba(250,245,236,0.85);margin-top:10px">${escapeHtml(content.closingBlessing)}</p>` : ''}
    <p style="font-size:0.78rem;color:rgba(250,245,236,0.85);margin-top:22px;padding-top:16px;border-top:1px solid rgba(250,245,236,0.3);max-width:420px;margin-left:auto;margin-right:auto">${escapeHtml(content.brideFamily)} &amp; ${escapeHtml(content.groomFamily)}</p>
  </footer>` : ''}

  <button type="button" class="ud-float-left" id="ud-play-btn" aria-label="Play auto-scroll and music">&#9654;</button>
  <a href="#udaipur-rsvp" class="ud-float-rsvp">Blessings</a>

  <script>
    (function(){
      var moments = ${momentsJson};
      var idx = 0;
      var mainImg = document.getElementById('ud-main-img');
      var mainCap = document.getElementById('ud-main-cap');
      var prevImg = document.getElementById('ud-peek-prev-img');
      var nextImg = document.getElementById('ud-peek-next-img');
      var counter = document.getElementById('ud-counter');
      function renderSlide(){
        var m = moments[idx];
        var p = moments[(idx - 1 + moments.length) % moments.length];
        var n = moments[(idx + 1) % moments.length];
        mainImg.src = m.imageUrl; mainImg.alt = m.caption;
        mainCap.textContent = m.caption;
        if (prevImg) prevImg.src = p.imageUrl;
        if (nextImg) nextImg.src = n.imageUrl;
        counter.textContent = (idx + 1) + '/' + moments.length;
      }
      function prev(){ idx = (idx - 1 + moments.length) % moments.length; renderSlide(); }
      function next(){ idx = (idx + 1) % moments.length; renderSlide(); }
      renderSlide();
      document.getElementById('ud-prev').addEventListener('click', prev);
      document.getElementById('ud-next').addEventListener('click', next);
      document.getElementById('ud-peek-prev').addEventListener('click', prev);
      document.getElementById('ud-peek-next').addEventListener('click', next);
      var stage = document.getElementById('ud-stage'), startX = null;
      stage.addEventListener('pointerdown', function(e){ startX = e.clientX; });
      stage.addEventListener('pointerup', function(e){
        if (startX === null) return;
        var dx = e.clientX - startX; startX = null;
        if (dx > 40) prev(); else if (dx < -40) next();
      });
    })();
    (function(){
      var btn = document.getElementById('ud-play-btn');
      var audio = document.getElementById('ud-audio');
      var scrolling = false, rafId = 0, lastT = 0, carry = 0;
      var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function updateBtn(){ btn.innerHTML = scrolling ? '&#10074;&#10074;' : '&#9654;'; }
      function stopScroll(){
        if (!scrolling) return;
        scrolling = false;
        cancelAnimationFrame(rafId);
        if (audio) audio.pause();
        updateBtn();
      }
      function step(now){
        if (!scrolling) return;
        var dt = Math.min(100, now - lastT); lastT = now;
        carry += (52 * dt) / 1000;
        var d = Math.floor(carry);
        if (d >= 1) {
          carry -= d;
          window.scrollBy(0, d);
          if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
            stopScroll(); return;
          }
        }
        rafId = requestAnimationFrame(step);
      }
      btn.addEventListener('click', function(){
        if (scrolling) { stopScroll(); return; }
        if (audio) { audio.play().catch(function(){}); }
        if (reduceMotion) return;
        scrolling = true; lastT = performance.now(); carry = 0;
        updateBtn();
        rafId = requestAnimationFrame(step);
      });
      window.addEventListener('wheel', stopScroll, { passive: true });
      window.addEventListener('touchstart', stopScroll, { passive: true });
    })();
    (function(){
      var els = document.querySelectorAll('.rv-reveal');
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function(entries){
          entries.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
        }, { threshold: 0.14 });
        els.forEach(function(el){ io.observe(el); });
      } else { els.forEach(function(el){ el.classList.add('is-visible'); }); }
    })();
    (function(){
      var cd = document.querySelector('.ud-cd-grid');
      if (!cd) return;
      var target = new Date(cd.getAttribute('data-target')).getTime();
      var pad = function(n){ return String(Math.max(0, n)).padStart(2, '0'); };
      function tick(){
        var diff = Math.max(0, (isNaN(target) ? Date.now() : target) - Date.now());
        document.getElementById('ud-d').textContent = pad(Math.floor(diff / 86400000));
        document.getElementById('ud-h').textContent = pad(Math.floor((diff / 3600000) % 24));
        document.getElementById('ud-m').textContent = pad(Math.floor((diff / 60000) % 60));
        document.getElementById('ud-s').textContent = pad(Math.floor((diff / 1000) % 60));
      }
      tick(); setInterval(tick, 1000);
    })();
    (function(){
      var rsvpSec = document.getElementById('udaipur-rsvp');
      var floatBtn = document.querySelector('.ud-float-rsvp');
      if (!rsvpSec || !floatBtn || !('IntersectionObserver' in window)) return;
      var ro = new IntersectionObserver(function(entries){
        if (entries[0] && entries[0].isIntersecting) floatBtn.classList.add('is-hidden');
        else floatBtn.classList.remove('is-hidden');
      }, { threshold: 0.15 });
      ro.observe(rsvpSec);
    })();
    (function(){
      var pos = ${positionsJson};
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
        var sec = document.getElementById('rv-sec-' + item.id) || document.querySelector('[data-rv-section="' + item.id + '"]');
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
          { sel: '[data-rv-section="blessings"] .ud-hindi', anim: 'rvDrawLine' },
          { sel: '[data-rv-section="blessings"] .ud-lotus-crest', anim: 'rvRotateIn' }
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
                } else if (el.classList.contains('ud-hindi')) {
                  animName = 'rvDrawLine'; dur = getDuration(1.2);
                } else if (el.classList.contains('ud-lotus-crest')) {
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
