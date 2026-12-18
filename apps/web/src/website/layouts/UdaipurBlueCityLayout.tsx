import { useEffect, useRef, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { DEFAULT_MOMENTS } from '@/website/defaults';
import { FloatingPetals } from '@/website/CinematicElements';
import { ChevronLeft, ChevronRight, MapPin, Calendar, Clock, Heart, CheckCircle2 } from 'lucide-react';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
  onNavigateSection?: (id: WebsiteSectionId) => void;
}

const brideName = (project: Project) => project.bride_name || 'Ananya';
const groomName = (project: Project) => project.groom_name || 'Aarav';

/** Ornate Rajasthani Jharokha Arch SVG frame + photo/illustration */
function JharokhaArchCard({
  name,
  roleLabel,
  photoUrl,
  delayMs,
  isGroom,
}: {
  name: string;
  roleLabel: string;
  photoUrl?: string;
  delayMs: number;
  isGroom?: boolean;
}) {
  const initial = name.charAt(0).toUpperCase() || (isGroom ? 'A' : 'B');
  return (
    <div
      className="udaipur-arch-reveal flex flex-col items-center"
      style={{ '--udaipur-delay': `${delayMs}ms` } as React.CSSProperties}
    >
      {/* Ornate Golden Jharokha Frame */}
      <div className="relative w-full max-w-[210px] sm:max-w-[240px] aspect-[3/4] flex items-center justify-center">
        {/* Outer golden jharokha scalloped arch border */}
        <svg
          viewBox="0 0 240 320"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_10px_24px_rgba(15,28,48,0.22)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`goldGrad-${isGroom ? 'g' : 'b'}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f3d879" />
              <stop offset="45%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#9c7a1c" />
            </linearGradient>
          </defs>
          {/* Scalloped cusped Rajasthani arch outer path */}
          <path
            d="M16,308 L16,132 Q16,98 34,82 Q44,62 64,54 Q76,34 98,28 Q112,14 120,10 Q128,14 142,28 Q164,34 176,54 Q196,62 206,82 Q224,98 224,132 L224,308 Z"
            fill="#faf6ef"
            stroke={`url(#goldGrad-${isGroom ? 'g' : 'b'})`}
            strokeWidth="6"
          />
          {/* Inner delicate gold hairline */}
          <path
            d="M25,299 L25,134 Q25,104 42,90 Q52,70 70,62 Q82,44 102,38 Q114,25 120,21 Q126,25 138,38 Q158,44 170,62 Q188,70 198,90 Q215,104 215,134 L215,299 Z"
            fill="none"
            stroke="#d4af37"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {/* Kalash / Finial spire at top */}
          <circle cx="120" cy="7" r="4" fill="#d4af37" />
        </svg>

        {/* Portrait clipped inside arch */}
        <div
          className="relative z-10 w-[78%] h-[84%] mt-4 overflow-hidden flex items-center justify-center"
          style={{
            borderRadius: '110px 110px 10px 10px',
            background: 'linear-gradient(180deg, #e8effa 0%, #d4e2f7 100%)',
          }}
        >
          {photoUrl ? (
            <img src={photoUrl} alt={name} className="w-full h-full object-cover object-top" />
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-3">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center border-2 mb-2 shadow-inner"
                style={{
                  borderColor: '#d4af37',
                  background: 'radial-gradient(circle at 30% 30%, #286fd1, #0f1c30)',
                  color: '#faf6ef',
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                }}
              >
                <span className="text-2xl sm:text-3xl font-semibold italic">{initial}</span>
              </div>
              <span
                className="text-[10px] uppercase tracking-[0.2em] font-semibold"
                style={{ color: '#286fd1' }}
              >
                {roleLabel}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Golden Nameplate */}
      <div
        className="relative z-20 -mt-3 px-5 py-1.5 rounded-full shadow-md border text-center"
        style={{
          background: 'linear-gradient(135deg, #f3d879 0%, #d4af37 55%, #b89122 100%)',
          borderColor: '#faf6ef',
          color: '#0f1c30',
        }}
      >
        <p
          className="text-sm sm:text-base font-semibold tracking-wide italic"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          {name}
        </p>
      </div>
    </div>
  );
}

/** Marigold Garland (Genda Phool) SVG draped across top of both arches */
function MarigoldGarlandSvg() {
  const blooms = [
    { cx: 40, cy: 24, r: 9, c: '#f58220' },
    { cx: 68, cy: 36, r: 10, c: '#fbbf24' },
    { cx: 98, cy: 44, r: 9, c: '#f58220' },
    { cx: 130, cy: 47, r: 10, c: '#fbbf24' },
    { cx: 162, cy: 44, r: 9, c: '#f58220' },
    { cx: 192, cy: 35, r: 10, c: '#fbbf24' },
    { cx: 222, cy: 22, r: 9, c: '#f58220' },
    { cx: 260, cy: 18, r: 10, c: '#fbbf24' },
    { cx: 298, cy: 22, r: 9, c: '#f58220' },
    { cx: 328, cy: 35, r: 10, c: '#fbbf24' },
    { cx: 358, cy: 44, r: 9, c: '#f58220' },
    { cx: 390, cy: 47, r: 10, c: '#fbbf24' },
    { cx: 422, cy: 44, r: 9, c: '#f58220' },
    { cx: 452, cy: 36, r: 10, c: '#fbbf24' },
    { cx: 480, cy: 24, r: 9, c: '#f58220' },
  ];
  return (
    <svg viewBox="0 0 520 74" className="w-full max-w-2xl mx-auto block pointer-events-none" aria-hidden="true">
      <path
        d="M12,8 Q130,66 260,16 Q390,66 508,8"
        fill="none"
        stroke="#2f6f3e"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {blooms.map((b, i) => (
        <g key={i}>
          <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.c} stroke="#ea580c" strokeWidth="1.2" />
          <circle cx={b.cx} cy={b.cy} r={b.r * 0.45} fill="#fde68a" />
        </g>
      ))}
      {/* Hanging bell tassels */}
      {[130, 260, 390].map((x, i) => (
        <g key={i}>
          <line x1={x} y1={i === 1 ? 26 : 55} x2={x} y2={i === 1 ? 42 : 68} stroke="#d4af37" strokeWidth="1.5" />
          <circle cx={x} cy={i === 1 ? 45 : 70} r="3.5" fill="#f58220" />
        </g>
      ))}
    </svg>
  );
}

/** Delicate blue & marigold watercolor floral vine border */
function FloralVineBorder({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 600 36"
      className={`w-full max-w-xl mx-auto h-7 pointer-events-none ${flip ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <path d="M40,18 Q170,6 300,18 T560,18" fill="none" stroke="#9bb7e8" strokeWidth="1.5" />
      <path d="M90,18 Q200,28 300,18 T510,18" fill="none" stroke="#d4af37" strokeWidth="1" strokeDasharray="3 4" />
      {[120, 210, 300, 390, 480].map((x, idx) => (
        <g key={x} transform={`translate(${x}, 18)`}>
          <circle r={idx === 2 ? 6.5 : 4.5} fill={idx % 2 === 0 ? '#286fd1' : '#f58220'} opacity="0.85" />
          <circle r={idx === 2 ? 2.5 : 1.8} fill="#fbbf24" />
          <ellipse cx="-8" cy="-3" rx="4" ry="1.8" fill="#9bb7e8" transform="rotate(-20)" />
          <ellipse cx="8" cy="3" rx="4" ry="1.8" fill="#9bb7e8" transform="rotate(-20)" />
        </g>
      ))}
    </svg>
  );
}

export function UdaipurBlueCityLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  selectedSection = null,
  onSelectSection,
  onNavigateSection,
}: LayoutProps) {
  const moments = content.moments && content.moments.length > 0 ? content.moments : DEFAULT_MOMENTS;
  const [activeSlide, setActiveSlide] = useState(0);
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpAttending, setRsvpAttending] = useState<'yes' | 'no'>('yes');
  const pointerStartX = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState({ days: '00', hours: '00', mins: '00', secs: '00' });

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
          className: `cursor-pointer transition-all ${
            selectedSection === id ? 'ring-2 ring-inset ring-[#d4af37]' : ''
          }`,
        }
      : {};

  const primaryEvent = content.events[0] || {
    id: 'ev-main',
    name: 'Royal Wedding & Pheras',
    date: project.wedding_date || 'February 14, 2027',
    time: project.wedding_time || '18:30',
    venue: project.venue_name || 'Taj Lake Palace, Udaipur',
    description: 'Join us under the starlit Udaipur sky as we exchange our sacred vows.',
  };
  const extraEvents = content.events.slice(1);

  const prevSlide = () => setActiveSlide((i) => (i - 1 + moments.length) % moments.length);
  const nextSlide = () => setActiveSlide((i) => (i + 1) % moments.length);
  const prevIdx = (activeSlide - 1 + moments.length) % moments.length;
  const nextIdx = (activeSlide + 1) % moments.length;

  const headingFont = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const blessingFont = { fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif` };
  const scriptFont = { fontFamily: `'Great Vibes', 'Dancing Script', cursive` };
  const doubleBorderClass = theme.borderStyle === 'gold-double' ? 'border-y-4 border-double' : '';

  const groom = groomName(project);
  const bride = brideName(project);
  const enabledSections = content.sections.filter((s) => s.enabled);
  const sectionMap: Partial<Record<WebsiteSectionId, JSX.Element>> = {};

  sectionMap.blessings = (
    <section
      key="blessings"
      data-rv-section="blessings"
      {...sectionClick('blessings')}
      className={`px-6 py-14 sm:py-20 text-center rv-reveal ${doubleBorderClass} ${sectionClick('blessings').className || ''}`}
      style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
    >
      <div className="max-w-2xl mx-auto">
        {content.blessingImageUrl ? (
          <img
            src={content.blessingImageUrl}
            alt="Blessings"
            className="w-24 h-24 rounded-full object-cover mx-auto mb-4 border-4 border-double"
            style={{ borderColor: '#d4af37' }}
          />
        ) : (
          <div
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl border-2"
            style={{ ...blessingFont, borderColor: '#d4af37', color: '#286fd1', backgroundColor: '#ffffff' }}
          >
            ॐ
          </div>
        )}
        <h2 className="text-2xl sm:text-3xl font-semibold mb-2" style={{ ...blessingFont, color: '#0f1c30' }}>
          {content.hindiBlessing || 'श्री गणेशाय नमः'}
        </h2>
        <FloralVineBorder />
        <p className="text-sm text-[#0f1c30]/75 mt-3 max-w-md mx-auto">
          {content.blessingSubtitle || 'With the divine blessings of Lord Ganesha and our elders.'}
        </p>
      </div>
    </section>
  );

  sectionMap.countdown = (
    <section
      key="countdown"
      data-rv-section="countdown"
      {...sectionClick('countdown')}
      className={`px-6 py-16 sm:py-20 text-center rv-reveal ${doubleBorderClass} ${sectionClick('countdown').className || ''}`}
      style={{
        background: 'linear-gradient(180deg, #b8cef5 0%, #9bb7e8 100%)',
        borderColor: '#d4af37',
      }}
    >
      <div className="max-w-xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.24em] font-semibold mb-1 text-[#0f1c30]/80">
          Counting Down
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold italic mb-6" style={{ ...headingFont, color: '#0f1c30' }}>
          Until We Say I Do
        </h2>
        <div className="grid grid-cols-4 gap-2.5 max-w-sm mx-auto">
          {[
            { v: timeLeft.days, l: 'Days' },
            { v: timeLeft.hours, l: 'Hours' },
            { v: timeLeft.mins, l: 'Mins' },
            { v: timeLeft.secs, l: 'Secs' },
          ].map((item) => (
            <div
              key={item.l}
              className="py-3.5 rounded-xl border-2 shadow-sm"
              style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
            >
              <span key={item.v} className="rv-cd-flip block text-2xl font-semibold italic" style={{ ...headingFont, color: '#286fd1' }}>
                {item.v}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#0f1c30]/65">{item.l}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  sectionMap.family = (
    <section
      key="family"
      data-rv-section="family"
      {...sectionClick('family')}
      className={`px-6 py-16 sm:py-20 text-center rv-reveal ${doubleBorderClass} ${sectionClick('family').className || ''}`}
      style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
    >
      <div className="max-w-xl mx-auto p-8 rounded-2xl border-2 bg-white shadow-sm" style={{ borderColor: '#d4af37' }}>
        <p className="text-[11px] uppercase tracking-[0.24em] font-semibold mb-1" style={{ color: '#286fd1' }}>
          With Warmth
        </p>
        <h2 className="text-3xl font-semibold italic mb-3" style={{ ...headingFont, color: '#0f1c30' }}>
          Family Invitation
        </h2>
        <p className="text-sm text-[#0f1c30]/80 mb-4">
          {project.invitation_message || content.closingBlessing}
        </p>
        <p className="text-xl font-semibold italic" style={{ ...headingFont, color: '#286fd1' }}>
          {content.brideFamily} &amp; {content.groomFamily}
        </p>
        <p className="text-xs text-[#0f1c30]/65 mt-2">{content.closingBlessing}</p>
      </div>
    </section>
  );

  sectionMap.hero = (
      <section
        key="hero"
        data-rv-section="hero"
        {...sectionClick('hero')}
        className={`relative rv-hero-vh min-h-[700px] sm:min-h-[820px] px-4 sm:px-8 pt-12 pb-20 text-center overflow-hidden flex flex-col justify-center ${sectionClick('hero').className || ''}`}
        style={{
          background: 'linear-gradient(180deg, #b8cef5 0%, #9bb7e8 55%, #84a6e0 100%)',
        }}
      >
        {/* Hand-painted Udaipur Blue City watercolor courtyard background */}
        <img
          src={content.heroBgUrl || '/assets/templates/udaipur-courtyard-bg.jpg'}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        {/* Soft daylight atmospheric veil for crisp legibility */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(184,206,245,0.34) 0%, rgba(155,183,232,0.16) 52%, rgba(15,28,48,0.28) 100%)',
          }}
        />
        <FloatingPetals
          enabled={content.enableFloatingPetals !== false}
          variant={content.animations?.ambientParticles || 'gold-sparkles'}
        />

        <div className="rv-hero-card relative z-10 max-w-4xl mx-auto w-full">
          {/* Hindi Blessing Header */}
          <p data-rv-drag="hero-blessing" className="text-lg sm:text-xl mb-1 drop-shadow-[0_1px_2px_rgba(250,246,239,0.9)]" style={{ ...blessingFont, color: '#0f1c30' }}>
            {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
          </p>
          <p data-rv-drag="hero-location" className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-2 text-[#0f1c30]/85 drop-shadow-[0_1px_2px_rgba(250,246,239,0.8)]">
            {content.heroLocationLabel || 'Udaipur · City of Lakes'}
          </p>

          {/* Marigold Garland across top of both arches */}
          <div data-rv-drag="hero-garland">
            <MarigoldGarlandSvg />
          </div>

          {/* Dual Jharokha Arches + Centered Lotus Crest */}
          <div className="relative grid grid-cols-2 gap-3 sm:gap-8 items-end mt-1">
            {/* Left Arch: Groom (0ms) */}
            <div data-rv-drag="hero-groom-arch">
              <JharokhaArchCard
                name={groom}
                roleLabel="The Groom"
                photoUrl={content.groomPhotoUrl || '/assets/templates/udaipur-groom-portrait.jpg'}
                delayMs={0}
                isGroom
              />
            </div>

            {/* Centered Circular Golden Lotus Crest Medallion */}
            <div
              data-rv-drag="hero-crest"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-xl border-2"
              style={{
                background: 'radial-gradient(circle at 30% 30%, #f7e49c, #d4af37 65%, #9c7a1c 100%)',
                borderColor: '#faf6ef',
              }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9">
                <path
                  d="M24,8 C28,16 32,22 24,34 C16,22 20,16 24,8 Z"
                  fill="#0f1c30"
                />
                <path
                  d="M24,34 C14,28 10,20 12,13 C18,17 22,24 24,34 Z"
                  fill="#286fd1"
                />
                <path
                  d="M24,34 C34,28 38,20 36,13 C30,17 26,24 24,34 Z"
                  fill="#286fd1"
                />
                <circle cx="24" cy="37" r="2.2" fill="#f58220" />
              </svg>
            </div>

            {/* Right Arch: Bride (~600ms staggered reveal) */}
            <div data-rv-drag="hero-bride-arch">
              <JharokhaArchCard
                name={bride}
                roleLabel="The Bride"
                photoUrl={content.bridePhotoUrl || '/assets/templates/udaipur-bride-portrait.jpg'}
                delayMs={600}
              />
            </div>
          </div>
        </div>
      </section>
  );

  sectionMap.couple = (
      <section
        key="couple"
        data-rv-section="couple"
        {...sectionClick('couple')}
        className={`relative px-6 py-16 sm:py-24 text-center rv-reveal ${doubleBorderClass} ${sectionClick('couple').className || ''}`}
        style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
      >
        <div className="max-w-2xl mx-auto">
          <FloralVineBorder />

          <p data-rv-drag="couple-announcement" className="text-xs uppercase tracking-[0.24em] font-semibold mt-5 mb-2" style={{ color: '#286fd1' }}>
            {content.announcement || 'Together with their families'}
          </p>
          <h1
            data-rv-drag="couple-names"
            className="text-4xl sm:text-5xl font-semibold italic leading-tight mb-3"
            style={{ ...headingFont, color: '#0f1c30' }}
          >
            {groom} <span style={{ color: '#d4af37' }}>&amp;</span> {bride}
          </h1>
          <p data-rv-drag="couple-subtitle" className="text-sm text-[#0f1c30]/75 mb-7 max-w-md mx-auto">
            {content.blessingSubtitle || 'Request the honour of your presence as we begin our forever in the City of Lakes.'}
          </p>

          {/* 2x2 Action Pill Grid */}
          <div data-rv-drag="couple-pills" className="grid grid-cols-2 gap-3 max-w-sm mx-auto mb-6">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollTo('events');
              }}
              className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: '#286fd1' }}
            >
              View Events
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (content.mapUrl) {
                  window.open(content.mapUrl, '_blank', 'noopener,noreferrer');
                } else {
                  scrollTo('venue');
                }
              }}
              className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border-2 transition-colors hover:bg-[#286fd1]/10"
              style={{ borderColor: '#286fd1', color: '#286fd1', backgroundColor: '#ffffff' }}
            >
              Venue Map
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollTo('moments');
              }}
              className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border-2 transition-colors hover:bg-[#286fd1]/10"
              style={{ borderColor: '#286fd1', color: '#286fd1', backgroundColor: '#ffffff' }}
            >
              Our Story
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollTo('footer');
              }}
              className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: '#286fd1' }}
            >
              RSVP
            </button>
          </div>

          <FloralVineBorder flip />
        </div>
      </section>
  );

  sectionMap.events = (
      <section
        key="events"
        data-rv-section="events"
        {...sectionClick('events')}
        className={`w-full border-y rv-reveal ${sectionClick('events').className || ''}`}
        style={{ borderColor: '#d4af37', backgroundColor: '#faf6ef' }}
      >
        <div className={`grid grid-cols-1 ${isMobilePreview ? '' : 'md:grid-cols-12'}`}>
          {/* ~2/3 Left: Palace/Mandap Artwork or Featured Event Photo */}
          <div data-rv-drag="events-artwork" className={`${isMobilePreview ? '' : 'md:col-span-8'} relative overflow-hidden min-h-[340px] sm:min-h-[500px]`}>
            <img
              src={primaryEvent.imageUrl || '/assets/templates/udaipur-mandap-bg.jpg'}
              alt={primaryEvent.name}
              className="w-full h-full min-h-[340px] sm:min-h-[500px] object-cover"
            />
            {!primaryEvent.imageUrl && (
              <div className="absolute bottom-4 left-4 z-20 px-3.5 py-1.5 rounded-full bg-[#0f1c30]/80 border border-[#d4af37]/70 text-[11px] text-[#faf6ef] tracking-wider uppercase shadow-md">
                {primaryEvent.venue}
              </div>
            )}
          </div>

          {/* ~1/3 Right: Cream Info Panel */}
          <div
            data-rv-drag="events-info"
            className={`rv-event-panel rv-event-card relative ${isMobilePreview ? '' : 'md:col-span-4'} p-7 sm:p-10 flex flex-col justify-center text-left rv-reveal`}
            style={{ backgroundColor: '#faf6ef' }}
          >
            <span
              className="text-[11px] uppercase tracking-[0.22em] font-semibold mb-2"
              style={{ color: '#286fd1' }}
            >
              Wedding Ceremony
            </span>
            <h2
              className="text-3xl font-semibold italic mb-4"
              style={{ ...headingFont, color: '#0f1c30' }}
            >
              {primaryEvent.name}
            </h2>
            <div className="space-y-2.5 text-sm text-[#0f1c30]/85 mb-5">
              <p className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 shrink-0" style={{ color: '#d4af37' }} />
                <span>{primaryEvent.date}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 shrink-0" style={{ color: '#d4af37' }} />
                <span>{primaryEvent.time}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 shrink-0" style={{ color: '#d4af37' }} />
                <span>{primaryEvent.venue}</span>
              </p>
            </div>
            {primaryEvent.description && (
              <p className="text-xs sm:text-sm italic text-[#0f1c30]/70 border-t pt-4" style={{ borderColor: '#d4af37' }}>
                {primaryEvent.description}
              </p>
            )}
          </div>
        </div>

        {/* Additional Events Strip if >1 event */}
        {extraEvents.length > 0 && (
          <div className="px-6 py-8 bg-white/70 border-t" style={{ borderColor: 'rgba(212,175,55,0.35)' }}>
            <div className={`max-w-5xl mx-auto grid grid-cols-1 ${isMobilePreview ? '' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-4`}>
              {extraEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rv-event-card relative overflow-hidden p-5 rounded-xl border text-left shadow-sm"
                  style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
                >
                  <h3 className="text-xl font-semibold italic mb-1" style={{ ...headingFont, color: '#0f1c30' }}>
                    {ev.name}
                  </h3>
                  <p className="text-xs font-semibold mb-1" style={{ color: '#286fd1' }}>
                    {ev.date} · {ev.time}
                  </p>
                  <p className="text-xs text-[#0f1c30]/75">{ev.venue}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
  );

  sectionMap.moments = (
      <section
        key="moments"
        data-rv-section="moments"
        {...sectionClick('moments')}
        className={`relative px-4 sm:px-8 py-20 sm:py-28 text-center rv-reveal ${sectionClick('moments').className || ''}`}
        style={{ backgroundColor: '#0f1c30', color: '#faf6ef', overflowX: 'clip' }}
      >
        <div className="max-w-5xl mx-auto">
          <p data-rv-drag="moments-subtitle" className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-1" style={{ color: '#9bb7e8' }}>
            {content.momentsSubtitle || 'Captured Forever'}
          </p>
          <h2 data-rv-drag="moments-title" className="text-3xl sm:text-4xl font-semibold italic mb-10" style={{ ...headingFont, color: '#faf6ef' }}>
            {content.momentsTitle || 'Our Moments'}
          </h2>

          {/* Polaroid Stage with peeking left/right cards */}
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
            {/* Peeking Left Polaroid */}
            {moments.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevSlide();
                }}
                aria-label="Previous moment"
                className="hidden sm:block absolute left-2 md:left-8 w-44 md:w-52 bg-white p-2.5 pb-9 rounded-sm shadow-xl opacity-45 scale-90 -rotate-6 transition-all hover:opacity-70"
              >
                <img
                  src={moments[prevIdx].imageUrl}
                  alt={moments[prevIdx].caption}
                  className="w-full h-44 object-cover"
                />
              </button>
            )}

            {/* Active Center Polaroid */}
            <div className="relative z-20 w-64 sm:w-72 bg-white p-3.5 pb-6 rounded-sm shadow-[0_24px_48px_rgba(0,0,0,0.45)] transition-all duration-500">
              <div className="w-full aspect-[4/4.2] overflow-hidden bg-[#e8effa]">
                <img
                  src={moments[activeSlide].imageUrl}
                  alt={moments[activeSlide].caption}
                  className="w-full h-full object-cover"
                />
              </div>
              <p
                className="mt-4 text-2xl sm:text-3xl leading-none"
                style={{ ...scriptFont, color: '#0f1c30' }}
              >
                {moments[activeSlide].caption}
              </p>
            </div>

            {/* Peeking Right Polaroid */}
            {moments.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextSlide();
                }}
                aria-label="Next moment"
                className="hidden sm:block absolute right-2 md:right-8 w-44 md:w-52 bg-white p-2.5 pb-9 rounded-sm shadow-xl opacity-45 scale-90 rotate-6 transition-all hover:opacity-70"
              >
                <img
                  src={moments[nextIdx].imageUrl}
                  alt={moments[nextIdx].caption}
                  className="w-full h-44 object-cover"
                />
              </button>
            )}

            {/* Prev / Next Controls */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prevSlide();
              }}
              aria-label="Previous slide"
              className="absolute left-2 sm:left-3 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-[#faf6ef]/15 hover:bg-[#faf6ef]/25 text-[#faf6ef] border border-[#d4af37]/50 backdrop-blur-sm touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                nextSlide();
              }}
              aria-label="Next slide"
              className="absolute right-2 sm:right-3 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-[#faf6ef]/15 hover:bg-[#faf6ef]/25 text-[#faf6ef] border border-[#d4af37]/50 backdrop-blur-sm touch-manipulation"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Slide Counter (e.g. 1/4 to 4/4) */}
          <p className="mt-6 text-xs tracking-[0.22em] font-semibold" style={{ color: '#d4af37' }}>
            {activeSlide + 1}/{moments.length}
          </p>
        </div>
      </section>
  );

  sectionMap.venue = (
      <section
        key="venue"
        data-rv-section="venue"
        {...sectionClick('venue')}
        className={`px-6 py-16 sm:py-24 text-center rv-reveal ${doubleBorderClass} ${sectionClick('venue').className || ''}`}
        style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
      >
        <div className="max-w-2xl mx-auto">
          <p className="text-[11px] uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: '#286fd1' }}>
            Venue &amp; Countdown
          </p>
          <h2 data-rv-drag="venue-title" className="text-3xl font-semibold italic mb-2" style={{ ...headingFont, color: '#0f1c30' }}>
            {project.venue_name || 'Taj Lake Palace, Udaipur'}
          </h2>
          <p data-rv-drag="venue-address" className="text-xs sm:text-sm text-[#0f1c30]/75 mb-6">
            {project.venue_address || 'Lake Pichola, Udaipur, Rajasthan'}
          </p>

          <div className="grid grid-cols-4 gap-2.5 max-w-sm mx-auto mb-6">
            {[
              { v: timeLeft.days, l: 'Days' },
              { v: timeLeft.hours, l: 'Hours' },
              { v: timeLeft.mins, l: 'Mins' },
              { v: timeLeft.secs, l: 'Secs' },
            ].map((item) => (
              <div
                key={item.l}
                className="py-3 rounded-xl border"
                style={{ backgroundColor: '#ffffff', borderColor: '#d4af37' }}
              >
                <span key={item.v} className="rv-cd-flip block text-2xl font-semibold italic" style={{ ...headingFont, color: '#286fd1' }}>
                  {item.v}
                </span>
                <span className="text-[10px] uppercase tracking-widest text-[#0f1c30]/65">{item.l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
  );

  sectionMap.footer = (
      <footer
        key="footer"
        id="udaipur-rsvp"
        data-rv-section="footer"
        {...sectionClick('footer')}
        className={`px-6 pt-14 pb-[calc(84px+env(safe-area-inset-bottom))] text-center rv-reveal ${sectionClick('footer').className || ''}`}
        style={{ backgroundColor: '#0f1c30', color: '#faf6ef' }}
      >
        <div className="max-w-md mx-auto">
          <Heart className="w-5 h-5 mx-auto mb-2" style={{ color: '#f58220' }} />
          <h2 data-rv-drag="rsvp-heading" className="text-3xl font-semibold italic mb-2" style={{ ...headingFont, color: '#d4af37' }}>
            {content.rsvpHeading || 'Kindly RSVP'}
          </h2>
          <p data-rv-drag="rsvp-thankyou" className="text-xs text-[#9bb7e8] mb-6">
            {content.thankYouMessage || 'We cannot wait to celebrate with you in Udaipur.'}
          </p>

          {rsvpSubmitted ? (
            <div className="p-5 rounded-2xl border border-[#d4af37]/60 bg-[#faf6ef]/10 text-sm flex flex-col items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-[#fbbf24]" />
              <p className="font-medium">
                Thank you{rsvpName ? `, ${rsvpName}` : ''}! Your response has been noted.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setRsvpSubmitted(true);
              }}
              className="space-y-3 text-left bg-[#faf6ef] text-[#0f1c30] p-5 rounded-2xl border-2"
              style={{ borderColor: '#d4af37' }}
            >
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#9bb7e8] text-sm focus:outline-none focus:border-[#286fd1]"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRsvpAttending('yes')}
                  className={`py-2 rounded-lg text-xs font-semibold border ${
                    rsvpAttending === 'yes'
                      ? 'bg-[#286fd1] text-white border-[#286fd1]'
                      : 'bg-white text-[#0f1c30] border-[#9bb7e8]'
                  }`}
                >
                  Joyfully Accepts
                </button>
                <button
                  type="button"
                  onClick={() => setRsvpAttending('no')}
                  className={`py-2 rounded-lg text-xs font-semibold border ${
                    rsvpAttending === 'no'
                      ? 'bg-[#0f1c30] text-white border-[#0f1c30]'
                      : 'bg-white text-[#0f1c30] border-[#9bb7e8]'
                  }`}
                >
                  Regretfully Declines
                </button>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.01]"
                style={{ backgroundColor: '#286fd1' }}
              >
                Confirm RSVP
              </button>
            </form>
          )}

          <p className="mt-8 text-lg italic" style={{ ...headingFont, color: '#d4af37' }}>
            {groom} &amp; {bride}
          </p>
          <p className="text-[11px] text-[#9bb7e8]/80 mt-1">
            {content.brideFamily} &amp; {content.groomFamily}
          </p>
        </div>
      </footer>
  );

  return (
    <div className="w-full" style={{ backgroundColor: '#faf6ef', color: '#0f1c30', overflowX: 'clip' }}>
      {enabledSections.map((sec) => {
        if (sectionMap[sec.id]) return sectionMap[sec.id];
        if (String(sec.id).startsWith('custom-')) {
          return (
            <section
              key={sec.id}
              data-rv-section={sec.id}
              {...sectionClick(sec.id)}
              className={`px-6 py-16 sm:py-20 text-center rv-reveal ${doubleBorderClass} ${sectionClick(sec.id).className || ''}`}
              style={{ backgroundColor: '#faf6ef', borderColor: '#d4af37' }}
            >
              <div className="max-w-2xl mx-auto p-8 rounded-2xl border-2 bg-white shadow-sm" style={{ borderColor: '#d4af37' }}>
                {sec.subtitle && (
                  <p className="text-[11px] uppercase tracking-[0.24em] font-semibold mb-1" style={{ color: '#286fd1' }}>
                    {sec.subtitle}
                  </p>
                )}
                <h2 className="text-3xl sm:text-4xl font-semibold italic mb-4" style={{ ...headingFont, color: '#0f1c30' }}>
                  {sec.label}
                </h2>
                {sec.imageUrl && (
                  <img
                    data-rv-drag={`${sec.id}-image`}
                    src={sec.imageUrl}
                    alt={sec.label}
                    className="w-full max-w-md mx-auto h-56 object-cover rounded-xl mb-5 border-2"
                    style={{ borderColor: '#d4af37' }}
                  />
                )}
                {sec.body && <p className="text-sm text-[#0f1c30]/80 leading-relaxed">{sec.body}</p>}
                {sec.ctaLabel && sec.ctaUrl && (
                  <a
                    href={sec.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-5 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold text-white shadow-md"
                    style={{ backgroundColor: '#286fd1' }}
                  >
                    {sec.ctaLabel}
                  </a>
                )}
              </div>
            </section>
          );
        }
        return null;
      })}
    </div>
  );
}
