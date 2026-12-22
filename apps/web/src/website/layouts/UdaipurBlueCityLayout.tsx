import { useEffect, useRef, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { DEFAULT_MOMENTS } from '@/website/defaults';
import { FloatingPetals, CustomThemeSection } from '@/website/CinematicElements';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  Grid,
  Layers,
  Heart,
  Pencil,
  ChevronDown,
  Download,
} from 'lucide-react';
import { buildGoogleCalendarUrl, downloadEventIcs, getCoupleNames } from '@/website/calendarLinks';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
  onNavigateSection?: (id: WebsiteSectionId) => void;
}

const getBride = (project: Project) => project.bride_name?.trim() || 'Bride';
const getGroom = (project: Project) => project.groom_name?.trim() || 'Groom';

/** Delicate Mewar palace scalloped ornament divider */
function RoyalLotusDivider({ dark = false }: { dark?: boolean }) {
  const line = dark ? '#E8C97A' : '#C8A04C';
  const dot = dark ? '#A9CBE3' : '#1D4E89';
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', margin: '16px auto 0' }} className="flex items-center justify-center gap-3 w-full max-w-xs mx-auto my-3 pointer-events-none" aria-hidden="true">
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${line})` }} />
      <svg viewBox="0 0 40 24" className="w-9 h-5 shrink-0">
        <path
          d="M20,2 C24,9 26,14 20,21 C14,14 16,9 20,2 Z"
          fill={line}
        />
        <path
          d="M20,21 C12,17 7,12 8,7 C14,9 17,15 20,21 Z"
          fill={dot}
          opacity="0.88"
        />
        <path
          d="M20,21 C28,17 33,12 32,7 C26,9 23,15 20,21 Z"
          fill={dot}
          opacity="0.88"
        />
        <circle cx="20" cy="22" r="1.4" fill="#D97724" />
      </svg>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${line}, transparent)` }} />
    </div>
  );
}

/** Traditional Udaipur scalloped corner flourish */
function CornerFlourish({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const rot =
    position === 'tl' ? '' : position === 'tr' ? 'scale-x-[-1]' : position === 'bl' ? 'scale-y-[-1]' : 'scale-x-[-1] scale-y-[-1]';
  const pos =
    position === 'tl'
      ? 'top-2 left-2'
      : position === 'tr'
      ? 'top-2 right-2'
      : position === 'bl'
      ? 'bottom-2 left-2'
      : 'bottom-2 right-2';
  return (
    <svg
      viewBox="0 0 36 36"
      className={`absolute w-7 h-7 pointer-events-none opacity-80 ${pos} ${rot}`}
      aria-hidden="true"
    >
      <path d="M2,34 L2,14 Q2,2 14,2 L34,2" fill="none" stroke="#C8A04C" strokeWidth="1.6" />
      <path d="M6,30 L6,15 Q6,6 15,6 L30,6" fill="none" stroke="#1D4E89" strokeWidth="0.9" opacity="0.6" />
      <circle cx="6" cy="6" r="2.2" fill="#D97724" />
    </svg>
  );
}

/** Mewar Haveli Jharokha portrait frame */
function PalacePortraitCard({
  name,
  role,
  subtitle,
  photoUrl,
  fallbackUrl,
  delayMs,
  accent,
}: {
  name: string;
  role: string;
  subtitle?: string;
  photoUrl?: string;
  fallbackUrl: string;
  delayMs: number;
  accent: string;
}) {
  const src = photoUrl || fallbackUrl;
  return (
    <div
      className="udaipur-arch-reveal flex flex-col items-center w-full max-w-[260px] mx-auto"
      style={{ '--udaipur-delay': `${delayMs}ms` } as React.CSSProperties}
    >
      <div className="relative w-full aspect-[3/4] p-2">
        {/* Scalloped golden Rajasthani jharokha SVG frame */}
        <svg
          viewBox="0 0 260 340"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_14px_28px_rgba(11,34,66,0.22)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`mewarGold-${role}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5E0A3" />
              <stop offset="48%" stopColor="#C8A04C" />
              <stop offset="100%" stopColor="#8C6720" />
            </linearGradient>
          </defs>
          <path
            d="M16,326 L16,138 Q16,102 36,84 Q48,60 72,50 Q86,28 108,22 Q122,9 130,6 Q138,9 152,22 Q174,28 188,50 Q212,60 224,84 Q244,102 244,138 L244,326 Z"
            fill="#FBF6EC"
            stroke={`url(#mewarGold-${role})`}
            strokeWidth="5"
          />
          <path
            d="M25,317 L25,140 Q25,108 44,92 Q56,68 78,59 Q92,39 112,33 Q124,21 130,18 Q136,21 148,33 Q168,39 182,59 Q204,68 216,92 Q235,108 235,140 L235,317 Z"
            fill="none"
            stroke={accent}
            strokeWidth="1.2"
            strokeDasharray="4 3"
            opacity="0.7"
          />
          <circle cx="130" cy="4" r="3.5" fill="#C8A04C" />
        </svg>

        <div
          className="relative z-10 w-[80%] h-[84%] mx-auto mt-[14%] overflow-hidden bg-[#DCEBF7]"
          style={{ borderRadius: '120px 120px 12px 12px' }}
        >
          <img
            src={src}
            alt={name}
            className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
          />
        </div>
      </div>

      {/* Ornate Nameplate */}
      <div
        className="relative z-20 -mt-5 px-5 py-1.5 rounded-full shadow-lg border"
        style={{
          background: 'linear-gradient(135deg, #0B2242 0%, #1D4E89 100%)',
          borderColor: '#E8C97A',
        }}
      >
        <p className="text-[9px] uppercase tracking-[0.26em] font-semibold" style={{ color: '#E8C97A' }}>
          {role}
        </p>
      </div>
      <h3
        className="mt-2.5 text-2xl sm:text-3xl font-semibold italic leading-tight text-center"
        style={{ color: '#163055' }}
      >
        {name}
      </h3>
      {subtitle && (
        <p className="mt-1 text-xs text-[#102A4E]/70 text-center max-w-[220px] leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

/** Subtle edit indicator shown only inside Website Studio (never in published output) */
function StudioEditChip({ label }: { label: string }) {
  return (
    <span className="opacity-0 group-hover/sec:opacity-100 transition-opacity absolute top-3 right-3 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#0B2242]/88 text-[#FBF6EC] border border-[#C8A04C] shadow-md pointer-events-none">
      <Pencil className="w-2.5 h-2.5" />
      {label}
    </span>
  );
}

export function UdaipurBlueCityLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  selectedSection = null,
  onSelectSection,
  onNavigateSection,
}: LayoutProps) {
  const moments = content.moments && content.moments.length > 0 ? content.moments : DEFAULT_MOMENTS;
  const [activeSlide, setActiveSlide] = useState(0);
  const [momentsView, setMomentsView] = useState<'carousel' | 'grid'>('carousel');
  const pointerStartX = useRef<number | null>(null);
  const [timeLeft, setTimeLeft] = useState({ days: '00', hours: '00', mins: '00', secs: '00' });

  const isStudio = Boolean(onSelectSection);

  // Palette derived from theme with Udaipur Mewar defaults
  const primary = theme.primaryColor || '#1D4E89';
  const indigo = '#0B2242';
  const gold = theme.secondaryColor || '#C8A04C';
  const ivory = theme.backgroundColor || '#FBF6EC';
  const marigold = '#D97724';
  const sky = theme.accentColor || '#DCEBF7';

  const headingFont = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const blessingFont = { fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif` };
  const scriptFont = { fontFamily: `'Great Vibes', 'Dancing Script', cursive` };
  const bodyFont = { fontFamily: `'${theme.bodyFont || 'DM Sans'}', system-ui, sans-serif` };

  const groom = getGroom(project);
  const bride = getBride(project);
  const monogram = `${groom.charAt(0).toUpperCase()} & ${bride.charAt(0).toUpperCase()}`;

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

  const scrollTo = (id: WebsiteSectionId) => {
    if (onNavigateSection) {
      onNavigateSection(id);
      return;
    }
    const el = document.querySelector(`[data-rv-section="${id}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sectionClick = (id: WebsiteSectionId) =>
    onSelectSection
      ? {
          onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            onSelectSection(id);
          },
          className: `group/sec relative cursor-pointer transition-all ${
            selectedSection === id ? 'ring-2 ring-inset ring-[#C8A04C]' : ''
          }`,
        }
      : { className: 'relative' };

  const primaryEvent = content.events[0] || {
    id: 'ev-main',
    name: 'Royal Wedding & Pheras',
    date: project.wedding_date || 'February 14, 2027',
    time: project.wedding_time || '18:30',
    venue: project.venue_name || 'Taj Lake Palace, Udaipur',
    description: 'Join us beneath the starlit Udaipur sky as we exchange sacred vows by Lake Pichola.',
  };
  const extraEvents = content.events.slice(1);

  const prevSlide = () => setActiveSlide((i) => (i - 1 + moments.length) % moments.length);
  const nextSlide = () => setActiveSlide((i) => (i + 1) % moments.length);
  const prevIdx = (activeSlide - 1 + moments.length) % moments.length;
  const nextIdx = (activeSlide + 1) % moments.length;

  const formattedDate = (() => {
    if (!project.wedding_date) return 'Save The Date';
    const d = new Date(`${project.wedding_date}T00:00:00`);
    if (Number.isNaN(d.getTime())) return project.wedding_date;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  })();

  const sectionMap: Partial<Record<WebsiteSectionId, JSX.Element>> = {};

  /* ── 1. HERO: Royal Courtyard Panorama ───────────────────────────────── */
  sectionMap.hero = (
    <section
      key="hero"
      data-rv-section="hero"
      {...sectionClick('hero')}
      className={`relative min-h-[560px] sm:min-h-[650px] px-4 sm:px-8 pt-12 pb-16 text-center overflow-hidden flex flex-col items-center justify-between ${sectionClick('hero').className}`}
      style={{
        background: `linear-gradient(180deg, ${sky} 0%, #B8D5EE 52%, ${indigo} 100%)`,
      }}
    >
      {isStudio && <StudioEditChip label="Edit Hero" />}

      {/* Sunlit Udaipur Blue City watercolor artwork */}
      <img
        src={content.heroBgUrl || '/assets/templates/udaipur-courtyard-bg.jpg'}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Atmospheric daylight-to-indigo gradient for crisp typography */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(220,235,247,0.78) 0%, rgba(251,246,236,0.34) 44%, rgba(11,34,66,0.68) 100%)',
        }}
      />
      {/* Preview scrim for hero text readability */}
      {isPreview && (
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(11,34,66,0.35) 0%, rgba(11,34,66,0.15) 50%, rgba(11,34,66,0.45) 100%)' }} />
      )}

      <FloatingPetals
        enabled={content.enableFloatingPetals !== false}
        variant={content.animations?.ambientParticles || 'gold-sparkles'}
      />

      {/* Top Royal Blessing & Seal */}
      <div className="rv-hero-card relative z-10 max-w-2xl mx-auto w-full pt-2">
        <p
          data-rv-drag="hero-blessing"
          className="text-lg sm:text-xl leading-relaxed tracking-wide px-2 break-words"
          style={{ ...blessingFont, color: '#1B3B66', textShadow: '0 1px 8px rgba(251,246,236,0.95)' }}
        >
          {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
        </p>

        <div
          data-rv-drag="hero-crest"
          className="w-12 h-12 mx-auto mt-3 rounded-full flex items-center justify-center border-2 shadow-lg"
          style={{
            background: `linear-gradient(135deg, #1B3B66 0%, ${primary} 100%)`,
            borderColor: '#E8C97A',
            color: '#1B3B66',
            ...headingFont,
          }}
        >
          <span className="text-xs font-semibold italic tracking-wide">{monogram}</span>
        </div>

        <p
          data-rv-drag="hero-location"
          className="mt-3 text-[11px] uppercase tracking-[0.28em] font-semibold px-2"
          style={{ color: indigo, textShadow: '0 1px 6px rgba(251,246,236,0.9)' }}
        >
          {content.heroLocationLabel || 'Udaipur · City of Lakes'}
        </p>
      </div>

      {/* Center Couple Names inside Translucent Royal Banner */}
      <div
        className="rv-hero-card relative z-10 max-w-xl mx-auto w-full mt-auto mb-6 px-5 py-6 rounded-2xl border backdrop-blur-md shadow-2xl overflow-x-clip"
        style={{
          backgroundColor: 'rgba(11, 34, 66, 0.72)',
          borderColor: 'rgba(232, 198, 122, 0.68)',
          color: '#FAF5EC',
        }}
      >
        <p
          data-rv-drag="hero-announcement"
          className="text-[11px] uppercase tracking-[0.24em] font-medium mb-2"
          style={{ color: '#E8C67A' }}
        >
          {content.announcement || 'Together with their families'}
        </p>
        <h1
          data-rv-drag="hero-couple-names"
          className="text-4xl sm:text-5xl md:text-6xl font-semibold italic leading-tight break-words max-w-full"
          style={{ ...headingFont, color: '#FAF5EC' }}
        >
          <span style={{ color: '#FAF5EC' }}>{groom}</span>{' '}
          <span style={{ color: '#E8C67A' }}>&amp;</span>{' '}
          <span style={{ color: '#FAF5EC' }}>{bride}</span>
        </h1>

        <RoyalLotusDivider dark />

        {/* Date & Venue Ribbon */}
        <div
          data-rv-drag="hero-date-ribbon"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium mt-2 max-w-full text-center"
          style={{ color: '#FAF5EC' }}
        >
          <span className="inline-flex items-center gap-1.5 shrink-0" style={{ color: '#FAF5EC' }}>
            <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8C67A' }} />
            {formattedDate}
          </span>
          {project.venue_name && (
            <span className="inline-flex items-center gap-1.5 whitespace-normal break-words" style={{ color: '#FAF5EC' }}>
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8C67A' }} />
              {project.venue_name}
            </span>
          )}
        </div>

        {/* Interactive Quick-Jump Pills */}
        <div data-rv-drag="hero-nav-pills" className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {[
            { label: 'Our Couple', target: 'couple' as WebsiteSectionId },
            { label: 'Events', target: 'events' as WebsiteSectionId },
            { label: 'Moments', target: 'moments' as WebsiteSectionId },
            { label: 'Venue', target: 'venue' as WebsiteSectionId },
          ].map((pill) => (
            <button
              key={pill.target}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollTo(pill.target);
              }}
              className="px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider border transition-colors hover:bg-[#C8A04C] hover:text-[#0B2242]"
              style={{
                borderColor: 'rgba(232,201,122,0.75)',
                color: '#FBF6EC',
                backgroundColor: 'rgba(29,78,137,0.45)',
              }}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Scroll Cue */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          scrollTo('blessings');
        }}
        aria-label="Scroll down"
        className="relative z-10 inline-flex flex-col items-center gap-0.5 text-[10px] uppercase tracking-[0.24em] text-[#FBF6EC]/85 hover:text-[#E8C97A] transition-colors"
      >
        <span>Scroll</span>
        <ChevronDown className="w-4 h-4 animate-bounce" />
      </button>
    </section>
  );

  /* ── 2. BLESSINGS: Sacred Invocation Scroll ──────────────────────────── */
  sectionMap.blessings = (
    <section
      key="blessings"
      data-rv-section="blessings"
      {...sectionClick('blessings')}
      className={`px-6 py-14 sm:py-20 text-center rv-reveal border-b ${sectionClick('blessings').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}66` }}
    >
      {isStudio && <StudioEditChip label="Edit Blessing" />}
      <div
        className="relative max-w-2xl mx-auto px-6 sm:px-10 py-10 rounded-2xl border-2 border-double bg-white/80 shadow-sm"
        style={{ borderColor: gold }}
      >
        <CornerFlourish position="tl" />
        <CornerFlourish position="tr" />
        <CornerFlourish position="bl" />
        <CornerFlourish position="br" />

        <div data-rv-drag="blessing-emblem" className="mb-3">
          {content.blessingImageUrl ? (
            <img
              src={content.blessingImageUrl}
              alt="Blessings"
              className="w-20 h-20 rounded-full object-cover mx-auto border-2 shadow-sm"
              style={{ borderColor: gold }}
            />
          ) : (
            <div
              className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl border-2 shadow-inner"
              style={{ ...blessingFont, borderColor: gold, color: primary, backgroundColor: ivory }}
            >
              ॐ
            </div>
          )}
        </div>

        <h2
          data-rv-drag="blessing-title"
          className="text-2xl sm:text-3xl font-semibold leading-relaxed"
          style={{ ...blessingFont, color: indigo }}
        >
          {content.hindiBlessing || 'श्री गणेशाय नमः'}
        </h2>
        <RoyalLotusDivider />
        <p
          data-rv-drag="blessing-subtitle"
          className="text-sm sm:text-base text-[#102A4E]/80 max-w-md mx-auto leading-relaxed"
        >
          {content.blessingSubtitle || 'With the divine blessings of Lord Ganesha and our beloved elders, we joyfully invite you to celebrate our union.'}
        </p>
      </div>
    </section>
  );

  /* ── 3. COUPLE: Mewar Jharokha Portraits ─────────────────────────────── */
  sectionMap.couple = (
    <section
      key="couple"
      data-rv-section="couple"
      {...sectionClick('couple')}
      className={`px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal border-b ${sectionClick('couple').className}`}
      style={{
        background: `linear-gradient(180deg, #F3EADA 0%, ${sky}55 50%, ${ivory} 100%)`,
        borderColor: `${gold}55`,
      }}
    >
      {isStudio && <StudioEditChip label="Edit Couple" />}
      {/* Preview scrim for couple text readability */}
      {isPreview && (
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(250,245,226,0.75) 0%, rgba(250,245,226,0.45) 50%, rgba(250,245,226,0.75) 100%)' }} />
      )}
      <div className="max-w-5xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: primary }}>
          Royal Introduction
        </p>
        <h2
          data-rv-drag="couple-heading"
          className="text-3xl sm:text-4xl font-semibold italic mb-2"
          style={{ ...headingFont, color: indigo }}
        >
          Meet The Couple
        </h2>
        <RoyalLotusDivider />

        <div className={`relative mt-10 grid grid-cols-1 ${isMobilePreview ? 'gap-10' : 'md:grid-cols-2 gap-10 md:gap-14'} items-start`}>
          {/* Groom Arch */}
          <div data-rv-drag="couple-groom-card">
            <PalacePortraitCard
              name={groom}
              role="The Groom"
              subtitle={content.groomFamily}
              photoUrl={content.groomPhotoUrl}
              fallbackUrl="/assets/templates/udaipur-groom-portrait.jpg"
              delayMs={0}
              accent={primary}
            />
          </div>

          {/* Floating Center Heart Crest on Desktop */}
          {!isMobilePreview && (
            <div
              data-rv-drag="couple-crest"
              className="hidden md:flex absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-30 w-14 h-14 rounded-full items-center justify-center border-2 shadow-xl"
              style={{
                background: `linear-gradient(135deg, ${gold} 0%, #E8C97A 100%)`,
                borderColor: indigo,
                color: indigo,
              }}
              aria-hidden="true"
            >
              <Heart className="w-6 h-6 fill-current" />
            </div>
          )}

          {/* Bride Arch */}
          <div data-rv-drag="couple-bride-card">
            <PalacePortraitCard
              name={bride}
              role="The Bride"
              subtitle={content.brideFamily}
              photoUrl={content.bridePhotoUrl}
              fallbackUrl="/assets/templates/udaipur-bride-portrait.jpg"
              delayMs={450}
              accent={marigold}
            />
          </div>
        </div>
      </div>
    </section>
  );

  /* ── 4. EVENTS: Mandap Feature Split + Royal Itinerary Timeline ──────── */
  sectionMap.events = (
    <section
      key="events"
      data-rv-section="events"
      {...sectionClick('events')}
      className={`w-full border-b rv-reveal ${sectionClick('events').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}66` }}
    >
      {isStudio && <StudioEditChip label="Edit Events" />}

      {/* Featured Ceremony Split */}
      <div className={`grid grid-cols-1 ${isMobilePreview ? '' : 'md:grid-cols-12'}`}>
        <div
          data-rv-drag="events-artwork"
          className={`${isMobilePreview ? '' : 'md:col-span-7'} relative overflow-hidden min-h-[300px] sm:min-h-[440px]`}
        >
          <img
            src={primaryEvent.imageUrl || '/assets/templates/udaipur-mandap-bg.jpg'}
            alt={primaryEvent.name}
            className="w-full h-full min-h-[320px] sm:min-h-[480px] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B2242]/55 via-transparent to-transparent pointer-events-none" />
          <div
            className="absolute bottom-4 left-4 z-10 px-4 py-1.5 rounded-full border text-[11px] font-semibold uppercase tracking-wider shadow-lg backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(11,34,66,0.82)', borderColor: '#E8C97A', color: '#FBF6EC' }}
          >
            {primaryEvent.venue}
          </div>
        </div>

        <div
          data-rv-drag="events-primary-info"
          className={`${isMobilePreview ? '' : 'md:col-span-5'} relative p-7 sm:p-10 flex flex-col justify-center text-left`}
          style={{ backgroundColor: ivory }}
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] font-semibold mb-2" style={{ color: primary }}>
            <Sparkles className="w-3.5 h-3.5" style={{ color: marigold }} />
            Main Ceremony
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold italic mb-4" style={{ ...headingFont, color: indigo }}>
            {primaryEvent.name}
          </h2>
          <div className="space-y-3 text-sm text-[#102A4E]/85 mb-5">
            <p className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 shrink-0" style={{ color: gold }} />
              <span>{primaryEvent.date}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 shrink-0" style={{ color: gold }} />
              <span>{primaryEvent.time}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: gold }} />
              <span>{primaryEvent.venue}</span>
            </p>
          </div>
          {primaryEvent.description && (
            <p className="text-xs sm:text-sm italic text-[#102A4E]/75 border-t pt-4 leading-relaxed" style={{ borderColor: `${gold}66` }}>
              {primaryEvent.description}
            </p>
          )}
        </div>
      </div>

      {/* Royal Celebration Timeline (Additional Events) */}
      {extraEvents.length > 0 && (
        <div
          className="px-5 sm:px-8 py-12 sm:py-16 border-t"
          style={{ backgroundColor: '#F4EDE0', borderColor: `${gold}44` }}
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: primary }}>
                Celebration Itinerary
              </p>
              <h3 className="text-2xl sm:text-3xl font-semibold italic" style={{ ...headingFont, color: indigo }}>
                Wedding Festivities
              </h3>
              <RoyalLotusDivider />
            </div>

            <div className="flex flex-wrap justify-center gap-5">
              {extraEvents.map((ev, idx) => (
                <div
                  key={ev.id}
                  data-rv-drag={`event-card-${ev.id}`}
                  className={`rv-event-card relative p-5 rounded-2xl border bg-white/95 shadow-sm text-left flex flex-col justify-between transition-transform hover:-translate-y-0.5 w-full ${isMobilePreview ? '' : 'sm:w-[calc(50%-0.625rem)] max-w-[340px]'}`}
                  style={{ borderColor: `${gold}88` }}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border"
                        style={{ backgroundColor: indigo, color: '#E8C97A', borderColor: gold }}
                      >
                        {idx + 2}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full" style={{ backgroundColor: `${sky}88`, color: indigo }}>
                        {ev.time}
                      </span>
                    </div>
                    <h4 className="text-xl font-semibold italic mb-1" style={{ ...headingFont, color: indigo }}>
                      {ev.name}
                    </h4>
                    <p className="text-xs font-semibold mb-1" style={{ color: primary }}>
                      {ev.date}
                    </p>
                    <p className="text-xs text-[#102A4E]/75 flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 shrink-0" style={{ color: marigold }} />
                      <span className="truncate">{ev.venue}</span>
                    </p>
                  </div>
                  {ev.description && (
                    <p className="mt-3 pt-2.5 border-t text-xs italic text-[#102A4E]/70 line-clamp-2" style={{ borderColor: `${gold}44` }}>
                      {ev.description}
                    </p>
                  )}
                  <div className="mt-4 pt-3 border-t flex flex-wrap items-center gap-2" style={{ borderColor: `${gold}44` }}>
                    <a
                      href={buildGoogleCalendarUrl(ev, getCoupleNames(project.groom_name, project.bride_name))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                      style={{
                        backgroundColor: '#1D4E89',
                        color: '#FAF5EC',
                        border: '1px solid #C8A04C',
                      }}
                      aria-label={`Add "${ev.name}" to Google Calendar`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() => downloadEventIcs(ev, getCoupleNames(project.groom_name, project.bride_name))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                      style={{
                        backgroundColor: '#C8A04C',
                        color: '#0B2242',
                        border: '1px solid #C8A04C',
                      }}
                      aria-label={`Download "${ev.name}" as .ics file`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Add .ics
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );

  /* ── 5. MOMENTS: Midnight Indigo Polaroid Carousel + Grid Toggle ─────── */
  sectionMap.moments = (
    <section
      key="moments"
      data-rv-section="moments"
      {...sectionClick('moments')}
      className={`relative px-4 sm:px-8 py-16 sm:py-22 text-center rv-reveal ${sectionClick('moments').className}`}
      style={{
        background: `radial-gradient(circle at 50% 25%, #193D6B 0%, ${indigo} 72%)`,
        color: ivory,
        overflowX: 'clip',
      }}
    >
      {isStudio && <StudioEditChip label="Edit Moments" />}
      <div className="max-w-5xl mx-auto">
        <div className="inline-block bg-[#FAF5EC]/92 backdrop-blur-sm px-6 py-2.5 rounded-full shadow-sm mb-3 relative z-10 border border-[#C8A45D]/40">
          <p data-rv-drag="moments-subtitle" className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-0.5" style={{ color: '#1B3B66' }}>
            {content.momentsSubtitle || 'Captured Forever'}
          </p>
          <h2 data-rv-drag="moments-title" className="text-3xl sm:text-4xl font-semibold italic leading-tight" style={{ ...headingFont, color: '#1B3B66' }}>
            {content.momentsTitle || 'Our Moments'}
          </h2>
        </div>
        <RoyalLotusDivider dark />

        {/* View Toggle (Carousel vs Grid) */}
        <div className="mt-4 mb-8 inline-flex items-center gap-1 p-1 rounded-full border border-[#E8C97A]/40 bg-white/5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMomentsView('carousel');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              momentsView === 'carousel' ? 'bg-[#C8A04C] text-[#0B2242]' : 'text-[#1B3B66] hover:text-[#0B2242]'
            }`}
          >
            <Layers className="w-3 h-3" />
            Carousel
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMomentsView('grid');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              momentsView === 'grid' ? 'bg-[#C8A04C] text-[#0B2242]' : 'text-[#1B3B66] hover:text-[#0B2242]'
            }`}
          >
            <Grid className="w-3 h-3" />
            Grid
          </button>
        </div>

        {momentsView === 'carousel' ? (
          <>
            <div
              className="relative flex items-center justify-center min-h-[340px] sm:min-h-[390px] select-none touch-pan-y"
              onPointerDown={(e) => {
                pointerStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (pointerStartX.current === null) return;
                const dx = e.clientX - pointerStartX.current;
                pointerStartX.current = null;
                if (dx > 40) prevSlide();
                else if (dx < -40) nextSlide();
              }}
            >
              {moments.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevSlide();
                  }}
                  aria-label="Previous moment"
                  className="hidden sm:block absolute left-2 md:left-8 w-44 md:w-52 bg-white p-2.5 pb-9 rounded-sm shadow-xl opacity-45 scale-90 -rotate-6 transition-all hover:opacity-75"
                >
                  <img src={moments[prevIdx].imageUrl} alt={moments[prevIdx].caption} className="w-full h-44 object-cover" />
                </button>
              )}

              <div className="relative z-20 w-64 sm:w-72 bg-white p-3.5 pb-6 rounded-sm shadow-[0_24px_48px_rgba(0,0,0,0.45)] transition-all duration-500">
                <div className="w-full aspect-[4/4.2] overflow-hidden bg-[#DCEBF7]">
                  <img src={moments[activeSlide].imageUrl} alt={moments[activeSlide].caption} className="w-full h-full object-cover" />
                </div>
                <p className="mt-4 text-2xl sm:text-3xl leading-none whitespace-normal break-words" style={{ ...scriptFont, color: '#1B3B66' }}>
                  {moments[activeSlide].caption}
                </p>
              </div>

              {moments.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextSlide();
                  }}
                  aria-label="Next moment"
                  className="hidden sm:block absolute right-2 md:right-8 w-44 md:w-52 bg-white p-2.5 pb-9 rounded-sm shadow-xl opacity-45 scale-90 rotate-6 transition-all hover:opacity-75"
                >
                  <img src={moments[nextIdx].imageUrl} alt={moments[nextIdx].caption} className="w-full h-44 object-cover" />
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevSlide();
                }}
                aria-label="Previous slide"
                className="absolute left-2 sm:left-3 z-30 w-10 h-10 rounded-full flex items-center justify-center bg-[#0B2242]/80 hover:bg-[#0B2242] text-[#FAF5EC] border border-[#E8C97A]/60 shadow-lg touch-manipulation"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextSlide();
                }}
                aria-label="Next slide"
                className="absolute right-2 sm:right-3 z-30 w-10 h-10 rounded-full flex items-center justify-center bg-[#0B2242]/80 hover:bg-[#0B2242] text-[#FAF5EC] border border-[#E8C97A]/60 shadow-lg touch-manipulation"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2">
              {moments.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide(i);
                  }}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${i === activeSlide ? 'w-6 bg-[#E8C97A]' : 'w-2 bg-white/30'}`}
                />
              ))}
            </div>
            <p className="mt-3 text-xs tracking-[0.24em] font-semibold" style={{ color: '#E8C97A' }}>
              {activeSlide + 1} / {moments.length}
            </p>
          </>
        ) : (
          <div className={`grid grid-cols-2 ${isMobilePreview ? '' : 'md:grid-cols-4'} gap-4 max-w-4xl mx-auto`}>
            {moments.map((m, i) => (
              <div
                key={i}
                className="bg-white p-2 pb-4 rounded-sm shadow-xl transition-transform hover:-translate-y-1"
              >
                <div className="aspect-square overflow-hidden bg-[#DCEBF7]">
                  <img src={m.imageUrl} alt={m.caption} className="w-full h-full object-cover" />
                </div>
                <p className="mt-2.5 text-lg leading-none whitespace-normal break-words" style={{ ...scriptFont, color: '#1B3B66' }}>
                  {m.caption}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  /* ── 6. VENUE & LIVE COUNTDOWN ───────────────────────────────────────── */
  sectionMap.venue = (
    <section
      key="venue"
      data-rv-section="venue"
      {...sectionClick('venue')}
      className={`px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal border-b ${sectionClick('venue').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}66` }}
    >
      {isStudio && <StudioEditChip label="Edit Venue" />}
      <div
        className="relative max-w-2xl mx-auto px-6 sm:px-10 py-10 rounded-2xl border-2 border-double bg-white/90 shadow-md"
        style={{ borderColor: gold }}
      >
        <CornerFlourish position="tl" />
        <CornerFlourish position="tr" />
        <CornerFlourish position="bl" />
        <CornerFlourish position="br" />

        <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: primary }}>
          Venue &amp; Countdown
        </p>
        <h2 data-rv-drag="venue-title" className="text-3xl sm:text-4xl font-semibold italic mb-2" style={{ ...headingFont, color: indigo }}>
          {project.venue_name || 'Taj Lake Palace, Udaipur'}
        </h2>
        <p data-rv-drag="venue-address" className="text-xs sm:text-sm text-[#102A4E] mb-5 inline-block" style={{ background: 'rgba(250, 245, 236, 0.78)', backdropFilter: 'blur(4px)', padding: '4px 14px', borderRadius: '999px' }}>
          {project.venue_address || 'Lake Pichola, Udaipur, Rajasthan'}
        </p>

        <RoyalLotusDivider />

        {(() => {
            const venueSection = content.sections.find((s) => s.id === 'venue');
            const numberFont = venueSection?.countdownNumberFont || 'Cormorant Garamond';
            const numberSize = venueSection?.countdownNumberSize || '32px';
            const numberColor = venueSection?.countdownNumberColor || primary;
            const labelFont = venueSection?.countdownLabelFont || 'DM Sans';
            const labelSize = venueSection?.countdownLabelSize || '10px';
            const labelColor = venueSection?.countdownLabelColor || '#102A4E';
            const layout = venueSection?.countdownLayout || 'stacked';
            const numberStyle = { fontFamily: `'${numberFont}', Georgia, serif`, fontSize: numberSize, color: numberColor, fontVariantNumeric: 'tabular-nums' as const, fontWeight: 600 as const, fontStyle: 'italic' as const };
            const labelStyle = { fontFamily: `'${labelFont}', system-ui, sans-serif`, fontSize: labelSize, color: labelColor, textTransform: 'uppercase' as const, letterSpacing: '0.14em', fontWeight: 500 as const };
            const tileStyle = { backgroundColor: ivory, borderColor: `${gold}99` };
            const tiles = [
              { v: timeLeft.days, l: 'Days' },
              { v: timeLeft.hours, l: 'Hours' },
              { v: timeLeft.mins, l: 'Mins' },
              { v: timeLeft.secs, l: 'Secs' },
            ];
            return (
              <div className={layout === 'inline' ? 'flex flex-wrap justify-center gap-2 sm:gap-3 max-w-md mx-auto mb-6' : 'grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto mb-6'}>
                {tiles.map((item) => (
                  <div key={item.l} className="py-3 sm:py-4 rounded-xl border shadow-sm" style={tileStyle}>
                    <span key={item.v} className="rv-cd-flip block" style={numberStyle}>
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
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-md border transition-transform hover:scale-[1.03]"
            style={{ backgroundColor: primary, borderColor: gold }}
          >
            <MapPin className="w-4 h-4" style={{ color: '#E8C97A' }} />
            Get Directions
          </a>
        )}
      </div>
    </section>
  );

  /* ── 7. FAMILY INVITATION ────────────────────────────────────────────── */
  sectionMap.family = (
    <section
      key="family"
      data-rv-section="family"
      {...sectionClick('family')}
      className={`px-6 py-16 sm:py-20 text-center rv-reveal border-b ${sectionClick('family').className}`}
      style={{ backgroundColor: '#F3EADA', borderColor: `${gold}55` }}
    >
      {isStudio && <StudioEditChip label="Edit Family" />}
      <div className="max-w-xl mx-auto p-8 rounded-2xl border bg-white/90 shadow-sm" style={{ borderColor: gold }}>
        <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: primary }}>
          With Warmth &amp; Blessings
        </p>
        <h2 data-rv-drag="family-title" className="text-3xl font-semibold italic mb-2" style={{ ...headingFont, color: indigo }}>
          Family Invitation
        </h2>
        <RoyalLotusDivider />
        <p data-rv-drag="family-message" className="text-sm text-[#102A4E]/80 mt-3 mb-4 leading-relaxed">
          {project.invitation_message || content.closingBlessing || 'Your presence and blessings are the greatest gift we could ask for.'}
        </p>
        <p data-rv-drag="family-names" className="text-xl font-semibold italic" style={{ ...headingFont, color: primary }}>
          {content.brideFamily} &amp; {content.groomFamily}
        </p>
      </div>
    </section>
  );

  /* ── 8. GRAND CLOSING FOOTER ─────────────────────────────────────────── */
  sectionMap.footer = (
    <footer
      key="footer"
      id="udaipur-closing"
      data-rv-section="footer"
      {...sectionClick('footer')}
      className={`px-6 pt-16 pb-8 text-center rv-reveal ${sectionClick('footer').className}`}
      style={{ backgroundColor: indigo, color: ivory }}
    >
      {isStudio && <StudioEditChip label="Edit Closing" />}
      <div className="max-w-lg mx-auto">
        <div
          data-rv-drag="footer-monogram"
          className="w-16 h-16 mx-auto mb-4 rounded-full border-2 flex items-center justify-center text-lg font-semibold italic shadow-lg"
          style={{ borderColor: '#E8C97A', backgroundColor: primary, color: '#FBF6EC', ...headingFont }}
        >
          {monogram}
        </div>
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: '#A9CBE3' }}>
          With Love &amp; Gratitude
        </p>
        <h2 data-rv-drag="footer-names" className="text-3xl sm:text-4xl font-semibold italic mb-3" style={{ ...headingFont, color: '#FAF5EC' }}>
          <span style={{ color: '#FAF5EC' }}>{groom}</span>{' '}
          <span style={{ color: '#E8C67A' }}>&amp;</span>{' '}
          <span style={{ color: '#FAF5EC' }}>{bride}</span>
        </h2>
        <RoyalLotusDivider dark />
        <p data-rv-drag="footer-thankyou" className="mt-3 text-sm leading-relaxed mb-4" style={{ color: 'rgba(250, 245, 236, 0.92)' }}>
          {content.thankYouMessage || 'Your presence and blessings mean the world to us.'}
        </p>
        {content.closingBlessing && (
          <p className="text-xs italic mb-6" style={{ color: 'rgba(250, 245, 236, 0.85)' }}>{content.closingBlessing}</p>
        )}
        <div className="pt-5 border-t border-[#FAF5EC]/30">
          <p className="text-xs text-[#FAF5EC]/90">
            {content.brideFamily} &amp; {content.groomFamily}
          </p>
        </div>
      </div>
    </footer>
  );

  const enabledSections = content.sections.filter((s) => s.enabled);

  return (
    <div
      className="w-full"
      style={{ ...bodyFont, backgroundColor: ivory, color: indigo, overflowX: 'clip' }}
    >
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
