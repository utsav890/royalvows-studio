import { useEffect, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { DEFAULT_MOMENTS } from '@/website/defaults';
import { FloatingPetals, CustomThemeSection } from '@/website/CinematicElements';
import { MapPin, Calendar, Clock, Pencil, ChevronDown } from 'lucide-react';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
}

/* ── Palette decoded from Recording 2026-12-18 223420.mp4 ─────────────── */
const HAVELI_BLUE = '#3876D2';
const HAVELI_DEEP = '#1D4682';
const SANDSTONE_IVORY = '#FAF2E2';
const WALL_CREAM = '#EFE1C8';
const ANTIQUE_GOLD = '#D4A143';
const GOLD_BRIGHT = '#F3D882';
const MARIGOLD = '#F58220';
const WOOD_DARK = '#4A2B1B';
const INK = '#162844';

/** Marigold & Mango-Leaf Toran Garland SVG */
function ToranGarlandSvg() {
  const pts = [30, 62, 96, 130, 166, 200, 234, 270, 304, 338, 370];
  return (
    <svg viewBox="0 0 400 54" className="w-full max-w-md mx-auto block pointer-events-none" aria-hidden="true">
      <path d="M8,6 Q104,48 200,14 Q296,48 392,6" fill="none" stroke="#2F6F3E" strokeWidth="3" strokeLinecap="round" />
      {pts.map((cx, i) => {
        const cy = i === 5 ? 16 : i < 5 ? 14 + Math.sin((i / 4) * Math.PI) * 18 : 14 + Math.sin(((10 - i) / 4) * Math.PI) * 18;
        return (
          <g key={cx}>
            <circle cx={cx} cy={cy} r={8} fill={i % 2 === 0 ? MARIGOLD : '#FBBF24'} stroke="#D95E0E" strokeWidth="1" />
            <circle cx={cx} cy={cy} r={3.5} fill="#FEF08A" />
          </g>
        );
      })}
    </svg>
  );
}

/** Glowing String Fairy Lights SVG for "Our Moments" blue wall */
function StringLightsSvg() {
  const bulbs = [24, 68, 114, 162, 212, 260, 308, 356, 404, 452, 498, 544, 588];
  return (
    <svg viewBox="0 0 612 68" className="w-full block pointer-events-none" aria-hidden="true">
      <path
        d="M0,12 Q153,60 306,16 Q459,60 612,12"
        fill="none"
        stroke="rgba(255,248,220,0.72)"
        strokeWidth="1.6"
      />
      {bulbs.map((x, idx) => {
        const t = idx <= 6 ? idx / 6 : (12 - idx) / 6;
        const y = 14 + Math.sin(t * Math.PI) * 26;
        return (
          <g key={x}>
            <circle cx={x} cy={y + 4} r="8" fill="#FEF08A" opacity="0.28" />
            <circle cx={x} cy={y + 4} r="3.4" fill="#FFFDF2" />
            <rect x={x - 1.5} y={y - 2} width="3" height="3.5" fill="#9A7228" />
          </g>
        );
      })}
    </svg>
  );
}

/** Carved Golden Rajasthani Mirror / Window Frame for Groom & Bride */
function GoldenWindowFrame({
  name,
  role,
  photoUrl,
  fallbackUrl,
  dragId,
}: {
  name: string;
  role: string;
  photoUrl?: string;
  fallbackUrl: string;
  dragId: string;
}) {
  return (
    <div data-rv-drag={dragId} className="flex flex-col items-center w-full max-w-[235px] mx-auto">
      <div className="relative w-full aspect-[3/4] flex items-center justify-center">
        <svg viewBox="0 0 240 310" className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_14px_24px_rgba(12,28,58,0.38)]" aria-hidden="true">
          <defs>
            <linearGradient id={`shadiWin-${role}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={GOLD_BRIGHT} />
              <stop offset="48%" stopColor={ANTIQUE_GOLD} />
              <stop offset="100%" stopColor="#8F671B" />
            </linearGradient>
          </defs>
          {/* Outer carved wood-gold rectangle frame */}
          <rect x="8" y="8" width="224" height="294" rx="10" fill={`url(#shadiWin-${role})`} stroke={WOOD_DARK} strokeWidth="2.5" />
          {/* Inner scalloped mirror cutout border */}
          <path
            d="M22,288 L22,86 Q22,56 48,46 Q68,26 98,24 Q112,14 120,11 Q128,14 142,24 Q172,26 192,46 Q218,56 218,86 L218,288 Z"
            fill={SANDSTONE_IVORY}
            stroke="#FFF4CC"
            strokeWidth="2"
          />
          {/* Small marigold dots draping top edge */}
          {[46, 68, 92, 120, 148, 172, 194].map((x, i) => (
            <circle key={x} cx={x} cy={i === 3 ? 22 : 28 + Math.abs(i - 3) * 3} r="5.5" fill={i % 2 === 0 ? MARIGOLD : '#FBBF24'} stroke="#C9560A" strokeWidth="0.9" />
          ))}
        </svg>

        <div
          className="relative z-10 w-[78%] h-[78%] mt-6 overflow-hidden bg-[#EFE1C8]"
          style={{ borderRadius: '84px 84px 6px 6px' }}
        >
          <img
            src={photoUrl || fallbackUrl}
            alt={name}
            className="w-full h-full object-cover object-top"
          />
        </div>
      </div>

      {/* Golden Nameplate */}
      <div
        className="relative z-20 -mt-3 px-5 py-1.5 rounded-full border-2 shadow-lg text-center"
        style={{ background: `linear-gradient(135deg, ${GOLD_BRIGHT} 0%, ${ANTIQUE_GOLD} 100%)`, borderColor: WOOD_DARK }}
      >
        <p className="text-[9px] uppercase tracking-[0.24em] font-bold" style={{ color: WOOD_DARK }}>
          {role}
        </p>
      </div>
      <h3 className="mt-2 text-2xl font-semibold italic drop-shadow-sm" style={{ color: '#163055' }}>
        {name}
      </h3>
    </div>
  );
}

/** Decorative Brass Urli Bowl with Floating Marigold Petals (centerpiece from frame_04) */
function BrassUrliSvg() {
  return (
    <svg viewBox="0 0 120 110" className="w-24 sm:w-28 mx-auto drop-shadow-[0_12px_18px_rgba(12,28,58,0.45)] pointer-events-none" aria-hidden="true">
      {/* Table legs */}
      <rect x="26" y="70" width="8" height="36" fill="#6F4423" rx="2" />
      <rect x="86" y="70" width="8" height="36" fill="#6F4423" rx="2" />
      <rect x="18" y="64" width="84" height="8" fill="#8C5930" rx="2" />
      {/* Brass bowl */}
      <ellipse cx="60" cy="40" rx="44" ry="12" fill={ANTIQUE_GOLD} stroke="#7A5612" strokeWidth="1.5" />
      <path d="M18,40 Q24,66 60,66 Q96,66 102,40 Z" fill="url(#urliGrad)" stroke="#7A5612" strokeWidth="1.5" />
      <defs>
        <linearGradient id="urliGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#9A7120" />
          <stop offset="50%" stopColor={GOLD_BRIGHT} />
          <stop offset="100%" stopColor="#9A7120" />
        </linearGradient>
      </defs>
      {/* Floating marigold & rose flowers */}
      <ellipse cx="60" cy="40" rx="37" ry="8" fill="#D97724" opacity="0.55" />
      {[36, 48, 60, 72, 84, 54, 66].map((cx, i) => (
        <circle key={i} cx={cx} cy={i >= 5 ? 37 : 41} r="5" fill={i % 2 === 0 ? '#FBBF24' : '#F97316'} />
      ))}
    </svg>
  );
}

/** Studio-only hover edit indicator */
function EditChip({ label }: { label: string }) {
  return (
    <span className="opacity-0 group-hover/sec:opacity-100 transition-opacity absolute top-3 right-3 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#162844]/90 text-[#FAF5EC] border border-[#D4A143] shadow-md pointer-events-none">
      <Pencil className="w-2.5 h-2.5" />
      {label}
    </span>
  );
}

export function UdaipurShadiKaGharLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  selectedSection = null,
  onSelectSection,
}: LayoutProps) {
  const isStudio = Boolean(onSelectSection);
  const moments = content.moments && content.moments.length > 0 ? content.moments : DEFAULT_MOMENTS;
  const [timeLeft, setTimeLeft] = useState({ days: '00', hours: '00', mins: '00', secs: '00' });

  const groom = project.groom_name?.trim() || 'Groom';
  const bride = project.bride_name?.trim() || 'Bride';
  const headingFont = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const blessingFont = { fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif` };
  const scriptFont = { fontFamily: `'Great Vibes', 'Dancing Script', cursive` };
  const bodyFont = { fontFamily: `'${theme.bodyFont || 'DM Sans'}', system-ui, sans-serif` };

  useEffect(() => {
    const raw = project.wedding_date || '2027-02-14';
    const time = project.wedding_time || '18:30';
    const target = new Date(`${raw}T${time}:00`).getTime();
    const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0');
    const tick = () => {
      const diff = Math.max(0, (Number.isNaN(target) ? Date.now() : target) - Date.now());
      setTimeLeft({
        days: pad(Math.floor(diff / 86400000)),
        hours: pad(Math.floor((diff / 3600000) % 24)),
        mins: pad(Math.floor((diff / 60000) % 60)),
        secs: pad(Math.floor((diff / 1000) % 60)),
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [project.wedding_date, project.wedding_time]);

  const formattedDate = (() => {
    if (!project.wedding_date) return 'Save The Date';
    const d = new Date(`${project.wedding_date}T00:00:00`);
    if (Number.isNaN(d.getTime())) return project.wedding_date;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  })();

  const sectionClick = (id: WebsiteSectionId) =>
    onSelectSection
      ? {
          onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            onSelectSection(id);
          },
          className: `group/sec relative cursor-pointer transition-all ${
            selectedSection === id ? 'ring-2 ring-inset ring-[#D4A143]' : ''
          }`,
        }
      : { className: 'relative' };

  const scrollTo = (id: WebsiteSectionId) => {
    document.querySelector(`[data-rv-section="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sectionMap: Partial<Record<WebsiteSectionId, JSX.Element>> = {};

  /* ── SCENE 1: "शादी का घर" Haveli Courtyard Entrance (frame_01 & 02) ── */
  sectionMap.hero = (
    <section
      key="hero"
      data-rv-section="hero"
      {...sectionClick('hero')}
      className={`relative min-h-[600px] sm:min-h-[680px] px-4 sm:px-8 pt-10 pb-14 text-center overflow-x-clip flex flex-col items-center justify-between ${sectionClick('hero').className}`}
      style={{ background: `linear-gradient(180deg, #BBD7F0 0%, ${HAVELI_BLUE} 100%)` }}
    >
      {isStudio && <EditChip label="Edit Haveli Entrance" />}

      <img
        src={content.heroBgUrl || '/assets/templates/udaipur-courtyard-bg.jpg'}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(220,238,252,0.72) 0%, rgba(250,242,226,0.18) 46%, rgba(22,40,68,0.58) 100%)',
        }}
      />
      {/* Preview scrim for hero text readability */}
      {isPreview && (
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(22,40,68,0.35) 0%, rgba(22,40,68,0.15) 50%, rgba(22,40,68,0.45) 100%)' }} />
      )}

      <FloatingPetals
        enabled={content.enableFloatingPetals !== false}
        variant={content.animations?.ambientParticles || 'marigold-petals'}
      />

      {/* Top "शादी का घर" Wooden-Gold Signboard */}
      <div className="rv-hero-card relative z-10 max-w-md w-full mx-auto">
        <div
          data-rv-drag="shadi-signboard"
          className="inline-block px-7 py-2 rounded-lg border-2 shadow-xl"
          style={{
            background: `linear-gradient(135deg, ${GOLD_BRIGHT} 0%, ${ANTIQUE_GOLD} 100%)`,
            borderColor: WOOD_DARK,
          }}
        >
          <p className="text-xl sm:text-2xl font-bold tracking-wide" style={{ ...blessingFont, color: WOOD_DARK }}>
            {content.hindiBlessing || 'शादी का घर'}
          </p>
        </div>
        <ToranGarlandSvg />
      </div>

      {/* Center Royal Couple Banner */}
      <div
        className="rv-hero-card relative z-10 max-w-lg w-full mx-auto mt-auto mb-6 px-6 py-6 rounded-2xl border-2 backdrop-blur-md shadow-2xl"
        style={{
          backgroundColor: 'rgba(29, 70, 130, 0.78)',
          borderColor: GOLD_BRIGHT,
          color: '#FAF5EC',
        }}
      >
        <p data-rv-drag="shadi-hero-announcement" className="text-[11px] uppercase tracking-[0.24em] font-medium mb-1.5" style={{ color: GOLD_BRIGHT }}>
          {content.announcement || 'Together with our families'}
        </p>
        <h1 data-rv-drag="shadi-hero-names" className="text-4xl sm:text-5xl font-semibold italic leading-tight" style={{ ...headingFont, color: '#FAF5EC' }}>
          <span style={{ color: '#FAF5EC' }}>{groom}</span>{' '}
          <span style={{ color: GOLD_BRIGHT }}>&amp;</span>{' '}
          <span style={{ color: '#FAF5EC' }}>{bride}</span>
        </h1>
        <p data-rv-drag="shadi-hero-date" className="mt-2.5 text-xs sm:text-sm font-medium inline-flex flex-wrap items-center justify-center gap-1.5" style={{ color: '#FAF5EC' }}>
          <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: GOLD_BRIGHT }} />
          {formattedDate}
          {project.venue_name && <span className="flex items-center gap-1.5 whitespace-normal break-words"><MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: GOLD_BRIGHT }} />{project.venue_name}</span>}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          scrollTo('couple');
        }}
        className="relative z-10 inline-flex flex-col items-center gap-0.5 text-[10px] uppercase tracking-[0.26em] text-[#FAF5EC] hover:text-[#F3D882]"
      >
        <span>Enter Celebration</span>
        <ChevronDown className="w-4 h-4 animate-bounce" />
      </button>
    </section>
  );

  /* ── OPTIONAL BLESSINGS BAND ─────────────────────────────────────────── */
  sectionMap.blessings = (
    <section
      key="blessings"
      data-rv-section="blessings"
      {...sectionClick('blessings')}
      className={`px-6 py-12 text-center rv-reveal border-b ${sectionClick('blessings').className}`}
      style={{ backgroundColor: SANDSTONE_IVORY, borderColor: `${ANTIQUE_GOLD}77` }}
    >
      {isStudio && <EditChip label="Edit Blessing" />}
      <div className="max-w-xl mx-auto">
        <p data-rv-drag="shadi-blessing-text" className="text-2xl sm:text-3xl font-semibold" style={{ ...blessingFont, color: INK }}>
          {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
        </p>
        <p data-rv-drag="shadi-blessing-sub" className="mt-2 text-sm text-[#162844]/75">
          {content.blessingSubtitle || 'With the divine blessings of Lord Ganesha and our elders.'}
        </p>
      </div>
    </section>
  );

  /* ── SCENE 2: Dual Golden Palace Windows + Urli Bowl (udaipur-royal-room.jpg) ─── */
  sectionMap.couple = (
    <section
      key="couple"
      data-rv-section="couple"
      {...sectionClick('couple')}
      className={`relative px-4 sm:px-8 py-16 sm:py-22 text-center rv-reveal overflow-x-clip border-b-4 ${sectionClick('couple').className}`}
      style={{
        background: `linear-gradient(180deg, ${HAVELI_BLUE} 0%, ${HAVELI_DEEP} 100%)`,
        borderColor: ANTIQUE_GOLD,
      }}
    >
      <img
        src="/assets/templates/udaipur-royal-room.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(22,40,68,0.22) 0%, rgba(22,40,68,0.12) 55%, rgba(22,40,68,0.42) 100%)' }}
      />
      {/* Preview scrim for couple text readability */}
      {isPreview && (
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(250,245,226,0.75) 0%, rgba(250,245,226,0.45) 50%, rgba(250,245,226,0.75) 100%)' }} />
      )}
      {isStudio && <EditChip label="Edit Couple Windows" />}
      <div className="relative z-10 max-w-5xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: GOLD_BRIGHT }}>
          Meet The Bride &amp; Groom
        </p>
        <h2 data-rv-drag="shadi-couple-title" className="text-3xl sm:text-4xl font-semibold italic mb-8" style={{ ...headingFont, color: '#FAF5EC' }}>
          Royal Windows of Udaipur
        </h2>

        <div className={`grid grid-cols-1 ${isMobilePreview ? 'gap-6' : 'md:grid-cols-11 gap-4 items-center'}`}>
          <div className={isMobilePreview ? '' : 'md:col-span-4'}>
            <GoldenWindowFrame
              name={groom}
              role="The Groom"
              photoUrl={content.groomPhotoUrl}
              fallbackUrl="/assets/templates/udaipur-groom-portrait.jpg"
              dragId="shadi-groom-window"
            />
          </div>

          <div className={`${isMobilePreview ? 'py-2' : 'md:col-span-3 flex flex-col items-center justify-center'}`}>
            <BrassUrliSvg />
            <p className="mt-2 text-xs italic max-w-[180px] mx-auto" style={{ color: '#E8EEF8' }}>
              {content.groomFamily} &amp; {content.brideFamily}
            </p>
          </div>

          <div className={isMobilePreview ? '' : 'md:col-span-4'}>
            <GoldenWindowFrame
              name={bride}
              role="The Bride"
              photoUrl={content.bridePhotoUrl}
              fallbackUrl="/assets/templates/udaipur-bride-portrait.jpg"
              dragId="shadi-bride-window"
            />
          </div>
        </div>
      </div>
    </section>
  );

  /* ── SCENE 3: "Our Moments" String-Lights Polaroid Wall (udaipur-moments-wall.jpg) ─ */
  sectionMap.moments = (
    <section
      key="moments"
      data-rv-section="moments"
      {...sectionClick('moments')}
      className={`relative px-4 sm:px-8 pt-14 pb-20 text-center rv-reveal overflow-x-clip border-b-4 ${sectionClick('moments').className}`}
      style={{
        background: `linear-gradient(180deg, #4B85DB 0%, ${HAVELI_BLUE} 100%)`,
        borderColor: ANTIQUE_GOLD,
      }}
    >
      <img
        src="/assets/templates/udaipur-moments-wall.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(22,40,68,0.28) 0%, rgba(22,40,68,0.08) 55%, rgba(22,40,68,0.18) 100%)' }}
      />
      {isStudio && <EditChip label="Edit Polaroid Wall" />}
      <div className="relative z-10 max-w-5xl mx-auto">
        <div
          className="inline-block backdrop-blur-sm px-6 py-2.5 rounded-full shadow-sm mb-3 relative z-20 border border-[#C8A45D]/40"
          style={{
            backgroundColor: 'rgba(250, 245, 236, 0.92)',
            WebkitBackdropFilter: 'blur(4px)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <p data-rv-drag="shadi-moments-sub" className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-0.5" style={{ color: '#1B3B66' }}>
            {content.momentsSubtitle || 'Captured Forever'}
          </p>
          <h2 data-rv-drag="shadi-moments-title" className="text-4xl sm:text-5xl leading-none" style={{ ...scriptFont, color: '#1B3B66' }}>
            {content.momentsTitle || 'Our Moments'}
          </h2>
        </div>

        <StringLightsSvg />

        {/* Hanging Polaroids with gentle alternating tilts */}
        <div className={`mt-4 grid grid-cols-2 ${isMobilePreview ? 'gap-3' : 'sm:grid-cols-4 gap-5'} items-start`}>
          {moments.slice(0, 4).map((m, idx) => {
            const tilt = idx % 2 === 0 ? '-rotate-2' : 'rotate-2';
            return (
              <figure
                key={m.id || idx}
                data-rv-drag={`shadi-polaroid-${idx}`}
                className={`relative bg-white p-2.5 pb-5 rounded-sm shadow-[0_18px_32px_rgba(12,28,58,0.4)] transition-transform hover:rotate-0 hover:scale-[1.03] ${tilt}`}
              >
                {/* Wooden clothespin peg */}
                <span
                  aria-hidden="true"
                  className="absolute -top-3 left-1/2 -translate-x-1/2 w-3.5 h-5 rounded-sm border border-[#7A4B1C] bg-[#D4A143] shadow"
                />
                <div className="aspect-[4/4.3] overflow-hidden bg-[#E6EEF9]">
                  <img src={m.imageUrl} alt={m.caption} className="w-full h-full object-cover" />
                </div>
                <figcaption className="rv-polaroid-caption mt-2.5" style={{ ...scriptFont, color: '#1B3B66' }}>
                  {m.caption}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );

  /* ── SCENE 4: Hanging Ceremonial Scroll Banners (frame_09) ───────────── */
  sectionMap.events = (
    <section
      key="events"
      data-rv-section="events"
      {...sectionClick('events')}
      className={`px-5 sm:px-8 pt-16 pb-16 text-center rv-reveal overflow-x-clip border-b-4 ${sectionClick('events').className}`}
      style={{
        background: `linear-gradient(180deg, ${WALL_CREAM} 0%, ${SANDSTONE_IVORY} 82%, #D7E5F5 82%, #D7E5F5 100%)`,
        borderColor: HAVELI_BLUE,
      }}
    >
      {isStudio && <EditChip label="Edit Ceremony Scrolls" />}
      <div className="max-w-5xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: HAVELI_DEEP }}>
          Wedding Celebrations
        </p>
        <h2 data-rv-drag="shadi-events-title" className="text-3xl sm:text-4xl font-semibold italic mb-10" style={{ ...headingFont, color: INK }}>
          Celebration Scrolls
        </h2>

        <div className={`flex flex-wrap justify-center ${isMobilePreview ? 'gap-6' : 'gap-6'} items-stretch`}>
          {content.events.map((ev) => {
            const evLower = ev.name.toLowerCase();
            const sceneArt =
              ev.imageUrl ||
              (evLower.includes('haldi') || evLower.includes('mehendi') || evLower.includes('mehndi')
                ? '/assets/templates/udaipur-haldi-scene.jpg'
                : evLower.includes('sangeet') || evLower.includes('reception')
                  ? '/assets/templates/udaipur-sangeet-scene.jpg'
                  : '/assets/templates/udaipur-mandap-bg.jpg');
            return (
              <article
                key={ev.id}
                data-rv-drag={`shadi-scroll-${ev.id}`}
                className={`rv-event-card relative flex flex-col items-center pt-3 w-full ${isMobilePreview ? '' : 'sm:w-[calc(50%-0.75rem)] max-w-[340px]'}`}
              >
                {/* Wooden hanging scroll rod */}
                <div className="w-[106%] h-3 rounded-full bg-gradient-to-b from-[#9A6838] to-[#5E3818] shadow-md z-10" />
                <div
                  className="w-full flex-1 -mt-1 bg-[#FFFDF7] border-x border-b shadow-[0_12px_26px_rgba(74,43,27,0.16)] flex flex-col justify-between text-center overflow-hidden"
                  style={{
                    borderColor: ANTIQUE_GOLD,
                    borderRadius: '0 0 10px 10px',
                  }}
                >
                  <div className="w-full h-28 overflow-hidden bg-[#EFE1C8]">
                    <img src={sceneArt} alt={ev.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="px-4 pt-4 pb-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-3xl leading-tight mb-2.5" style={{ ...scriptFont, color: WOOD_DARK }}>
                        {ev.name}
                      </h3>
                      <div className="space-y-1.5 text-xs text-[#162844]/85">
                        <p className="inline-flex items-center justify-center gap-1.5 font-semibold" style={{ color: HAVELI_DEEP }}>
                          <Calendar className="w-3.5 h-3.5" style={{ color: MARIGOLD }} />
                          {ev.date}
                        </p>
                        <p className="flex items-center justify-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" style={{ color: ANTIQUE_GOLD }} />
                          {ev.time}
                        </p>
                        <p className="flex items-center justify-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: ANTIQUE_GOLD }} />
                          <span>{ev.venue}</span>
                        </p>
                      </div>
                    </div>
                    {ev.description && (
                      <p className="mt-4 pt-3 border-t text-[11px] italic text-[#162844]/75 leading-relaxed" style={{ borderColor: `${ANTIQUE_GOLD}55` }}>
                        {ev.description}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );

  /* ── VENUE & COUNTDOWN (udaipur-mandap-bg.jpg) ───────────────────────── */
  sectionMap.venue = (
    <section
      key="venue"
      data-rv-section="venue"
      {...sectionClick('venue')}
      className={`relative px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal overflow-x-clip border-b ${sectionClick('venue').className}`}
      style={{ backgroundColor: SANDSTONE_IVORY, borderColor: `${ANTIQUE_GOLD}66` }}
    >
      <img
        src="/assets/templates/udaipur-mandap-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(250,242,226,0.38) 0%, rgba(22,40,68,0.45) 100%)' }}
      />
      {isStudio && <EditChip label="Edit Venue" />}
      <div className="relative z-10 max-w-2xl mx-auto px-6 sm:px-10 py-10 rounded-2xl border-2 border-double bg-white/92 backdrop-blur-sm shadow-xl" style={{ borderColor: ANTIQUE_GOLD }}>
        <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: HAVELI_DEEP }}>
          Venue &amp; Countdown
        </p>
        <h2 data-rv-drag="shadi-venue-name" className="text-3xl sm:text-4xl font-semibold italic mb-2" style={{ ...headingFont, color: INK }}>
          {project.venue_name || 'Taj Lake Palace, Udaipur'}
        </h2>
        <p data-rv-drag="shadi-venue-address" className="text-xs sm:text-sm text-[#162844]/75 mb-6">
          {project.venue_address || 'Lake Pichola, Udaipur, Rajasthan'}
        </p>

        {(() => {
            const venueSection = content.sections.find((s) => s.id === 'venue');
            const numberFont = venueSection?.countdownNumberFont || 'Cormorant Garamond';
            const numberSize = venueSection?.countdownNumberSize || '32px';
            const numberColor = venueSection?.countdownNumberColor || '#163055';
            const labelFont = venueSection?.countdownLabelFont || 'DM Sans';
            const labelSize = venueSection?.countdownLabelSize || '10px';
            const labelColor = venueSection?.countdownLabelColor || '#6B532E';
            const layout = venueSection?.countdownLayout || 'stacked';
            const numberStyle = { fontFamily: `'${numberFont}', Georgia, serif`, fontSize: numberSize, color: numberColor, fontVariantNumeric: 'tabular-nums' as const, fontWeight: 600 as const, fontStyle: 'italic' as const };
            const labelStyle = { fontFamily: `'${labelFont}', system-ui, sans-serif`, fontSize: labelSize, color: labelColor, textTransform: 'uppercase' as const, letterSpacing: '0.14em', fontWeight: 500 as const };
            const tileStyle = { backgroundColor: SANDSTONE_IVORY, borderColor: ANTIQUE_GOLD };
            const tiles = [
              { v: timeLeft.days, l: 'Days' },
              { v: timeLeft.hours, l: 'Hours' },
              { v: timeLeft.mins, l: 'Mins' },
              { v: timeLeft.secs, l: 'Secs' },
            ];
            return (
              <div className={layout === 'inline' ? 'flex flex-wrap justify-center gap-2 sm:gap-3 max-w-md mx-auto mb-6' : 'grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto mb-6'}>
                {tiles.map((item) => (
                  <div key={item.l} className="py-3 rounded-xl border" style={tileStyle}>
                    <span className="rv-cd-flip block" style={numberStyle}>
                      {item.v}
                    </span>
                    <span style={labelStyle}>{item.l}</span>
                  </div>
                ))}
              </div>
            );
          })()}

        {content.mapUrl && (
          <a
            href={content.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-md border"
            style={{ backgroundColor: HAVELI_DEEP, borderColor: ANTIQUE_GOLD }}
          >
            <MapPin className="w-4 h-4" style={{ color: GOLD_BRIGHT }} />
            Get Directions
          </a>
        )}
      </div>
    </section>
  );

  /* ── SCENE 5: Family Invitation & Closing (frame_11, No RSVP) ────────── */
  sectionMap.family = (
    <section
      key="family"
      data-rv-section="family"
      {...sectionClick('family')}
      className={`px-6 py-14 text-center rv-reveal border-b ${sectionClick('family').className}`}
      style={{ backgroundColor: '#F3ECE0', borderColor: `${ANTIQUE_GOLD}55` }}
    >
      {isStudio && <EditChip label="Edit Family Invitation" />}
      <div className="max-w-xl mx-auto p-8 rounded-2xl border-2 bg-white shadow-sm" style={{ borderColor: ANTIQUE_GOLD }}>
        <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: HAVELI_DEEP }}>
          With Warmth &amp; Blessings
        </p>
        <h2 data-rv-drag="shadi-family-title" className="text-3xl font-semibold italic mb-3" style={{ ...headingFont, color: INK }}>
          Family Invitation
        </h2>
        <p data-rv-drag="shadi-family-message" className="text-sm text-[#162844]/80 mb-4 leading-relaxed">
          {project.invitation_message || content.closingBlessing || 'Your gracious presence and blessings will make our celebration truly complete.'}
        </p>
        <p data-rv-drag="shadi-family-names" className="text-xl font-semibold italic" style={{ ...headingFont, color: HAVELI_DEEP }}>
          {content.brideFamily} &amp; {content.groomFamily}
        </p>
      </div>
    </section>
  );

  sectionMap.footer = (
    <footer
      key="footer"
      data-rv-section="footer"
      {...sectionClick('footer')}
      className={`px-6 py-6 text-center rv-reveal ${sectionClick('footer').className}`}
      style={{ backgroundColor: HAVELI_DEEP, color: '#FAF5EC' }}
    >
      {isStudio && <EditChip label="Edit Closing" />}
      <div className="max-w-lg mx-auto">
        <h2 data-rv-drag="shadi-footer-names" className="text-3xl sm:text-4xl font-semibold italic mb-2" style={{ ...headingFont, color: '#FAF5EC' }}>
          <span style={{ color: '#FAF5EC' }}>{groom}</span>{' '}
          <span style={{ color: GOLD_BRIGHT }}>&amp;</span>{' '}
          <span style={{ color: '#FAF5EC' }}>{bride}</span>
        </h2>
        <p data-rv-drag="shadi-footer-thankyou" className="text-sm leading-relaxed" style={{ color: 'rgba(250, 245, 236, 0.9)' }}>
          {content.thankYouMessage || 'Thank you for being a cherished part of our story.'}
        </p>
      </div>
    </footer>
  );

  const enabledSections = content.sections.filter((s) => s.enabled);

  return (
    <div className="w-full overflow-x-clip" style={{ ...bodyFont, backgroundColor: SANDSTONE_IVORY, color: INK }}>
      {enabledSections.map((sec) => {
        if (sectionMap[sec.id]) return sectionMap[sec.id];
        if (String(sec.id).startsWith('custom-')) {
          return (
            <CustomThemeSection
              key={sec.id}
              section={sec}
              theme={theme}
              padClass="py-16 sm:py-20"
              isSelected={selectedSection === sec.id}
              onSelect={onSelectSection ? () => onSelectSection(sec.id) : undefined}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
