import { useEffect, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { FloatingPetals, CustomThemeSection } from '@/website/CinematicElements';
import { MapPin, Calendar, Clock, Sparkles, Pencil, ChevronDown, Heart } from 'lucide-react';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
}

/* ── Palette: Udaipur Shadi Ka Ghar ───────────────────────────────────── */
const DEEP_MAROON = '#641C2D';
const ROYAL_BURGUNDY = '#3B101C';
const ANTIQUE_GOLD = '#C6A15B';
const GOLD_LIGHT = '#E6CFA0';
const WARM_IVORY = '#F8F0E3';
const SANDSTONE = '#D9BFA0';
const MUTED_GREEN = '#68765A';

/** Delicate Mewari lotus & filigree divider */
function MewariDivider({ dark = false }: { dark?: boolean }) {
  const line = dark ? GOLD_LIGHT : ANTIQUE_GOLD;
  const petal = dark ? SANDSTONE : DEEP_MAROON;
  return (
    <div className="flex items-center justify-center gap-3 w-full max-w-xs mx-auto my-3 pointer-events-none" aria-hidden="true">
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${line})` }} />
      <svg viewBox="0 0 44 24" className="w-10 h-5 shrink-0">
        <path d="M22,2 C26,9 28,14 22,21 C16,14 18,9 22,2 Z" fill={line} />
        <path d="M22,21 C13,17 8,12 9,7 C15,9 19,15 22,21 Z" fill={petal} opacity="0.88" />
        <path d="M22,21 C31,17 36,12 35,7 C29,9 25,15 22,21 Z" fill={petal} opacity="0.88" />
        <circle cx="22" cy="22" r="1.5" fill={line} />
      </svg>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${line}, transparent)` }} />
    </div>
  );
}

/** Traditional Rajasthani corner jharokha ornament */
function JharokhaCorner({ position, dark = false }: { position: 'tl' | 'tr' | 'bl' | 'br'; dark?: boolean }) {
  const stroke = dark ? GOLD_LIGHT : ANTIQUE_GOLD;
  const dot = dark ? SANDSTONE : DEEP_MAROON;
  const flip =
    position === 'tl'
      ? ''
      : position === 'tr'
        ? 'scale-x-[-1]'
        : position === 'bl'
          ? 'scale-y-[-1]'
          : 'scale-x-[-1] scale-y-[-1]';
  const pos =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
        ? 'top-2.5 right-2.5'
        : position === 'bl'
          ? 'bottom-2.5 left-2.5'
          : 'bottom-2.5 right-2.5';
  return (
    <svg viewBox="0 0 40 40" className={`absolute w-8 h-8 pointer-events-none opacity-85 ${pos} ${flip}`} aria-hidden="true">
      <path d="M2,38 L2,16 Q2,2 16,2 L38,2" fill="none" stroke={stroke} strokeWidth="1.6" />
      <path d="M7,33 L7,17 Q7,7 17,7 L33,7" fill="none" stroke={dot} strokeWidth="0.9" opacity="0.55" />
      <circle cx="7" cy="7" r="2.2" fill={stroke} />
    </svg>
  );
}

/** Studio-only hover edit indicator (never rendered in Preview or Published site) */
function EditChip({ label }: { label: string }) {
  return (
    <span className="opacity-0 group-hover/sec:opacity-100 transition-opacity absolute top-3 right-3 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#3B101C]/90 text-[#F8F0E3] border border-[#C6A15B] shadow-md pointer-events-none">
      <Pencil className="w-2.5 h-2.5" />
      {label}
    </span>
  );
}

/** Unique event card palette keyed by ceremony name */
function getCelebrationTheme(name: string) {
  const n = name.toLowerCase();
  if (n.includes('haldi')) {
    return { bg: '#FDF4E1', accent: '#B8761A', border: '#D4A14B', badge: 'Auspicious Morning' };
  }
  if (n.includes('mehendi') || n.includes('mehndi')) {
    return { bg: '#EEF1EA', accent: MUTED_GREEN, border: '#8A987B', badge: 'Henna & Folk' };
  }
  if (n.includes('sangeet')) {
    return { bg: ROYAL_BURGUNDY, accent: GOLD_LIGHT, border: ANTIQUE_GOLD, badge: 'Starlit Soirée', dark: true };
  }
  if (n.includes('reception')) {
    return { bg: '#F4EAE0', accent: DEEP_MAROON, border: SANDSTONE, badge: 'Evening Banquet' };
  }
  return { bg: DEEP_MAROON, accent: GOLD_LIGHT, border: ANTIQUE_GOLD, badge: 'Sacred Ceremony', dark: true };
}

export function UdaipurShadiKaGharLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  selectedSection = null,
  onSelectSection,
}: LayoutProps) {
  const isStudio = Boolean(onSelectSection);
  const [timeLeft, setTimeLeft] = useState({ days: '00', hours: '00', mins: '00', secs: '00' });

  const groom = project.groom_name?.trim() || 'Groom';
  const bride = project.bride_name?.trim() || 'Bride';
  const monogram = `${groom.charAt(0).toUpperCase()} & ${bride.charAt(0).toUpperCase()}`;

  const primary = theme.primaryColor || DEEP_MAROON;
  const burgundy = ROYAL_BURGUNDY;
  const gold = theme.secondaryColor || ANTIQUE_GOLD;
  const ivory = theme.backgroundColor || WARM_IVORY;

  const headingFont = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const blessingFont = { fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif` };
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
            selectedSection === id ? 'ring-2 ring-inset ring-[#C6A15B]' : ''
          }`,
        }
      : { className: 'relative' };

  const scrollTo = (id: WebsiteSectionId) => {
    const el = document.querySelector(`[data-rv-section="${id}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sectionMap: Partial<Record<WebsiteSectionId, JSX.Element>> = {};

  /* ── PAGE 1: Royal Welcome (Hero) ────────────────────────────────────── */
  sectionMap.hero = (
    <section
      key="hero"
      data-rv-section="hero"
      {...sectionClick('hero')}
      className={`relative min-h-[600px] sm:min-h-[680px] px-4 sm:px-8 pt-10 pb-14 text-center overflow-x-clip flex flex-col items-center justify-between ${sectionClick('hero').className}`}
      style={{
        background: `radial-gradient(circle at 50% 20%, ${primary} 0%, ${burgundy} 85%)`,
        color: ivory,
      }}
    >
      {isStudio && <EditChip label="Edit Royal Welcome" />}

      {/* Palace backdrop with slow subtle reveal */}
      <img
        src={content.heroBgUrl || '/assets/templates/udaipur-courtyard-bg.jpg'}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-28 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(59,16,28,0.68) 0%, rgba(100,28,45,0.52) 48%, rgba(59,16,28,0.92) 100%)',
        }}
      />

      <FloatingPetals
        enabled={content.enableFloatingPetals !== false}
        variant={content.animations?.ambientParticles || 'gold-sparkles'}
      />

      {/* Top Sanskrit Blessing */}
      <div className="rv-hero-card relative z-10 pt-2">
        <p
          data-rv-drag="shadi-hero-blessing"
          className="text-base sm:text-lg tracking-wider"
          style={{ ...blessingFont, color: GOLD_LIGHT }}
        >
          {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
        </p>
        <p
          data-rv-drag="shadi-hero-tagline"
          className="mt-1 text-[10px] uppercase tracking-[0.34em] font-semibold"
          style={{ color: SANDSTONE }}
        >
          {content.heroLocationLabel || 'Udaipur · Shadi Ka Ghar'}
        </p>
      </div>

      {/* Ornate Cusped Mewari Arch Centerpiece */}
      <div className="rv-hero-card relative z-10 w-full max-w-md mx-auto my-6 px-7 py-12 flex flex-col items-center">
        <svg
          viewBox="0 0 360 440"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="shadiGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={GOLD_LIGHT} />
              <stop offset="50%" stopColor={gold} />
              <stop offset="100%" stopColor="#8A692C" />
            </linearGradient>
          </defs>
          <path
            d="M18,424 L18,162 Q18,116 44,94 Q62,62 94,50 Q116,24 148,18 Q168,6 180,3 Q192,6 212,18 Q244,24 266,50 Q298,62 316,94 Q342,116 342,162 L342,424 Z"
            fill="rgba(59,16,28,0.58)"
            stroke="url(#shadiGoldGrad)"
            strokeWidth="3.5"
          />
          <path
            d="M28,414 L28,165 Q28,124 52,104 Q70,74 100,62 Q122,38 152,32 Q170,20 180,17 Q190,20 208,32 Q238,38 260,62 Q290,74 308,104 Q332,124 332,165 L332,414 Z"
            fill="none"
            stroke={gold}
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.75"
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center">
          <div
            data-rv-drag="shadi-hero-crest"
            className="w-12 h-12 rounded-full border-2 flex items-center justify-center mb-4 shadow-lg"
            style={{ borderColor: gold, backgroundColor: primary, color: GOLD_LIGHT, ...headingFont }}
          >
            <span className="text-xs font-semibold italic">{monogram}</span>
          </div>

          <p
            data-rv-drag="shadi-hero-announcement"
            className="text-[11px] uppercase tracking-[0.26em] font-medium mb-3 max-w-xs"
            style={{ color: SANDSTONE }}
          >
            {content.announcement || 'Together with our families'}
          </p>

          <h1
            data-rv-drag="shadi-hero-names"
            className="text-4xl sm:text-5xl font-semibold italic leading-tight break-words"
            style={{ ...headingFont, color: ivory }}
          >
            <span style={{ color: ivory }}>{groom}</span>
            <span className="block text-2xl sm:text-3xl my-1" style={{ color: gold }}>
              &amp;
            </span>
            <span style={{ color: ivory }}>{bride}</span>
          </h1>

          <MewariDivider dark />

          <div data-rv-drag="shadi-hero-date" className="space-y-1 text-xs sm:text-sm" style={{ color: GOLD_LIGHT }}>
            <p className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5" style={{ color: gold }} />
              {formattedDate}
              {project.wedding_time ? ` · ${project.wedding_time}` : ''}
            </p>
            {project.venue_name && (
              <p className="flex items-center justify-center gap-1.5 text-xs" style={{ color: SANDSTONE }}>
                <MapPin className="w-3.5 h-3.5" style={{ color: gold }} />
                {project.venue_name}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Scroll Cue */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          scrollTo('couple');
        }}
        className="relative z-10 inline-flex flex-col items-center gap-0.5 text-[10px] uppercase tracking-[0.26em] transition-colors hover:text-[#E6CFA0]"
        style={{ color: SANDSTONE }}
      >
        <span>Explore Invitation</span>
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
      className={`px-6 py-14 text-center rv-reveal border-b ${sectionClick('blessings').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}55` }}
    >
      {isStudio && <EditChip label="Edit Blessings" />}
      <div className="relative max-w-2xl mx-auto px-6 py-8 rounded-2xl border-2 border-double bg-white/75" style={{ borderColor: gold }}>
        <JharokhaCorner position="tl" />
        <JharokhaCorner position="tr" />
        <JharokhaCorner position="bl" />
        <JharokhaCorner position="br" />
        <p data-rv-drag="shadi-blessing-text" className="text-2xl sm:text-3xl font-semibold" style={{ ...blessingFont, color: primary }}>
          {content.hindiBlessing || 'श्री गणेशाय नमः'}
        </p>
        <MewariDivider />
        <p data-rv-drag="shadi-blessing-sub" className="text-sm leading-relaxed max-w-md mx-auto" style={{ color: '#4A2B24' }}>
          {content.blessingSubtitle || 'With the divine blessings of Lord Ganesha and our beloved elders.'}
        </p>
      </div>
    </section>
  );

  /* ── PAGE 2: Our Wedding Story (Couple) ──────────────────────────────── */
  sectionMap.couple = (
    <section
      key="couple"
      data-rv-section="couple"
      {...sectionClick('couple')}
      className={`px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal border-b ${sectionClick('couple').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}66` }}
    >
      {isStudio && <EditChip label="Edit Wedding Story" />}
      <div className="max-w-5xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: MUTED_GREEN }}>
          Our Wedding Story
        </p>
        <h2 data-rv-drag="shadi-couple-title" className="text-3xl sm:text-4xl font-semibold italic" style={{ ...headingFont, color: primary }}>
          Two Hearts, One Royal Journey
        </h2>
        <MewariDivider />

        <div className={`relative mt-10 grid grid-cols-1 ${isMobilePreview ? 'gap-10' : 'md:grid-cols-2 gap-12'} items-start`}>
          {/* Groom Card */}
          <div data-rv-drag="shadi-groom-card" className="flex flex-col items-center">
            <div
              className="relative w-56 sm:w-64 aspect-[3/4] p-2.5 border-2 border-double bg-white shadow-xl"
              style={{ borderRadius: '140px 140px 12px 12px', borderColor: gold }}
            >
              <img
                src={content.groomPhotoUrl || '/assets/templates/udaipur-groom-portrait.jpg'}
                alt={groom}
                className="w-full h-full object-cover object-top"
                style={{ borderRadius: '130px 130px 8px 8px' }}
              />
            </div>
            <span className="mt-4 text-[10px] uppercase tracking-[0.26em] font-semibold" style={{ color: MUTED_GREEN }}>
              The Groom
            </span>
            <h3 data-rv-drag="shadi-groom-name" className="mt-1 text-2xl sm:text-3xl font-semibold italic" style={{ ...headingFont, color: primary }}>
              {groom}
            </h3>
            <p data-rv-drag="shadi-groom-intro" className="mt-2 text-xs sm:text-sm max-w-xs leading-relaxed" style={{ color: '#4A2B24' }}>
              {content.groomIntro || 'Stepping into forever with warmth, gratitude, and joy.'}
            </p>
          </div>

          {!isMobilePreview && (
            <div
              className="hidden md:flex absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full items-center justify-center border-2 shadow-lg"
              style={{ backgroundColor: burgundy, borderColor: gold, color: GOLD_LIGHT }}
              aria-hidden="true"
            >
              <Heart className="w-5 h-5 fill-current" />
            </div>
          )}

          {/* Bride Card */}
          <div data-rv-drag="shadi-bride-card" className="flex flex-col items-center">
            <div
              className="relative w-56 sm:w-64 aspect-[3/4] p-2.5 border-2 border-double bg-white shadow-xl"
              style={{ borderRadius: '140px 140px 12px 12px', borderColor: gold }}
            >
              <img
                src={content.bridePhotoUrl || '/assets/templates/udaipur-bride-portrait.jpg'}
                alt={bride}
                className="w-full h-full object-cover object-top"
                style={{ borderRadius: '130px 130px 8px 8px' }}
              />
            </div>
            <span className="mt-4 text-[10px] uppercase tracking-[0.26em] font-semibold" style={{ color: MUTED_GREEN }}>
              The Bride
            </span>
            <h3 data-rv-drag="shadi-bride-name" className="mt-1 text-2xl sm:text-3xl font-semibold italic" style={{ ...headingFont, color: primary }}>
              {bride}
            </h3>
            <p data-rv-drag="shadi-bride-intro" className="mt-2 text-xs sm:text-sm max-w-xs leading-relaxed" style={{ color: '#4A2B24' }}>
              {content.brideIntro || 'Graceful, kind-hearted, and ready to begin a lifetime of memories.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );

  /* ── PAGE 3: Wedding Celebrations (Events) ───────────────────────────── */
  sectionMap.events = (
    <section
      key="events"
      data-rv-section="events"
      {...sectionClick('events')}
      className={`px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal border-b ${sectionClick('events').className}`}
      style={{ backgroundColor: '#F3E8D8', borderColor: `${gold}66` }}
    >
      {isStudio && <EditChip label="Edit Celebrations" />}
      <div className="max-w-5xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: MUTED_GREEN }}>
          Wedding Celebrations
        </p>
        <h2 data-rv-drag="shadi-events-title" className="text-3xl sm:text-4xl font-semibold italic" style={{ ...headingFont, color: primary }}>
          Royal Itinerary
        </h2>
        <MewariDivider />

        <div className={`mt-10 grid grid-cols-1 ${isMobilePreview ? '' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-6`}>
          {content.events.map((ev) => {
            const ct = getCelebrationTheme(ev.name);
            const ink = ct.dark ? ivory : '#2F1B17';
            const subInk = ct.dark ? SANDSTONE : '#5A3A33';
            return (
              <article
                key={ev.id}
                data-rv-drag={`shadi-event-${ev.id}`}
                className="rv-event-card relative rounded-2xl border-2 overflow-hidden text-left shadow-md flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: ct.bg, borderColor: ct.border, color: ink }}
              >
                {ev.imageUrl && (
                  <div className="w-full h-36 overflow-hidden">
                    <img src={ev.imageUrl} alt={ev.name} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span
                      className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.22em] font-semibold mb-2"
                      style={{ color: ct.accent }}
                    >
                      <Sparkles className="w-3 h-3" />
                      {ct.badge}
                    </span>
                    <h3 className="text-2xl font-semibold italic mb-2" style={{ ...headingFont, color: ct.dark ? GOLD_LIGHT : primary }}>
                      {ev.name}
                    </h3>
                    <div className="space-y-1.5 text-xs" style={{ color: subInk }}>
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: ct.accent }} />
                        <span>{ev.date}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: ct.accent }} />
                        <span>{ev.time}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: ct.accent }} />
                        <span>{ev.venue}</span>
                      </p>
                    </div>
                  </div>
                  {ev.description && (
                    <p
                      className="mt-4 pt-3 border-t text-xs italic leading-relaxed"
                      style={{ borderColor: ct.dark ? 'rgba(198,161,91,0.3)' : 'rgba(100,28,45,0.15)', color: subInk }}
                    >
                      {ev.description}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );

  /* ── PAGE 4: Venue & Location ────────────────────────────────────────── */
  sectionMap.venue = (
    <section
      key="venue"
      data-rv-section="venue"
      {...sectionClick('venue')}
      className={`relative px-5 sm:px-8 py-16 sm:py-22 text-center rv-reveal overflow-x-clip border-b ${sectionClick('venue').className}`}
      style={{ backgroundColor: burgundy, borderColor: `${gold}66`, color: ivory }}
    >
      {isStudio && <EditChip label="Edit Venue" />}
      <img
        src="/assets/templates/udaipur-mandap-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none"
      />
      <div
        className="relative z-10 max-w-2xl mx-auto px-6 sm:px-10 py-10 rounded-2xl border-2 border-double backdrop-blur-sm"
        style={{ backgroundColor: 'rgba(59,16,28,0.82)', borderColor: gold }}
      >
        <JharokhaCorner position="tl" dark />
        <JharokhaCorner position="tr" dark />
        <JharokhaCorner position="bl" dark />
        <JharokhaCorner position="br" dark />

        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: SANDSTONE }}>
          Venue &amp; Location
        </p>
        <h2 data-rv-drag="shadi-venue-name" className="text-3xl sm:text-4xl font-semibold italic mb-2" style={{ ...headingFont, color: GOLD_LIGHT }}>
          {project.venue_name || 'Taj Lake Palace, Udaipur'}
        </h2>
        <p data-rv-drag="shadi-venue-address" className="text-xs sm:text-sm mb-5" style={{ color: ivory }}>
          {project.venue_address || 'Lake Pichola, Udaipur, Rajasthan'}
        </p>

        <MewariDivider dark />

        {/* Live Countdown */}
        <div className="mt-6 mb-7 grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto">
          {[
            { v: timeLeft.days, l: 'Days' },
            { v: timeLeft.hours, l: 'Hours' },
            { v: timeLeft.mins, l: 'Mins' },
            { v: timeLeft.secs, l: 'Secs' },
          ].map((item) => (
            <div key={item.l} className="py-3 rounded-xl border" style={{ backgroundColor: 'rgba(100,28,45,0.6)', borderColor: `${gold}88` }}>
              <span className="rv-cd-flip block text-2xl font-semibold italic" style={{ ...headingFont, color: GOLD_LIGHT }}>
                {item.v}
              </span>
              <span className="text-[9px] uppercase tracking-widest" style={{ color: SANDSTONE }}>
                {item.l}
              </span>
            </div>
          ))}
        </div>

        {content.mapUrl && (
          <a
            href={content.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-transform hover:scale-[1.03]"
            style={{ backgroundColor: gold, borderColor: GOLD_LIGHT, color: burgundy }}
          >
            <MapPin className="w-4 h-4" />
            Get Directions
          </a>
        )}
      </div>
    </section>
  );

  /* ── PAGE 5: Family Invitation ───────────────────────────────────────── */
  sectionMap.family = (
    <section
      key="family"
      data-rv-section="family"
      {...sectionClick('family')}
      className={`px-6 py-16 sm:py-22 text-center rv-reveal border-b ${sectionClick('family').className}`}
      style={{ backgroundColor: ivory, borderColor: `${gold}66` }}
    >
      {isStudio && <EditChip label="Edit Family Invitation" />}
      <div className="relative max-w-xl mx-auto px-7 sm:px-10 py-10 rounded-2xl border-2 border-double bg-white/85 shadow-sm" style={{ borderColor: gold }}>
        <JharokhaCorner position="tl" />
        <JharokhaCorner position="tr" />
        <JharokhaCorner position="bl" />
        <JharokhaCorner position="br" />

        <p className="text-[11px] uppercase tracking-[0.28em] font-semibold mb-1" style={{ color: MUTED_GREEN }}>
          With Warmth &amp; Blessings
        </p>
        <h2 data-rv-drag="shadi-family-title" className="text-3xl font-semibold italic" style={{ ...headingFont, color: primary }}>
          Family Invitation
        </h2>
        <MewariDivider />
        <p data-rv-drag="shadi-family-message" className="text-sm leading-relaxed mt-3 mb-5" style={{ color: '#4A2B24' }}>
          {project.invitation_message || content.closingBlessing || 'Your gracious presence and blessings will make our celebration truly complete.'}
        </p>
        <p data-rv-drag="shadi-family-names" className="text-xl font-semibold italic" style={{ ...headingFont, color: primary }}>
          {content.brideFamily} &amp; {content.groomFamily}
        </p>
      </div>
    </section>
  );

  /* ── Grand Closing Footer (No RSVP) ──────────────────────────────────── */
  sectionMap.footer = (
    <footer
      key="footer"
      data-rv-section="footer"
      {...sectionClick('footer')}
      className={`px-6 py-14 text-center rv-reveal ${sectionClick('footer').className}`}
      style={{ backgroundColor: burgundy, color: ivory }}
    >
      {isStudio && <EditChip label="Edit Closing" />}
      <div className="max-w-lg mx-auto">
        <div
          data-rv-drag="shadi-footer-crest"
          className="w-14 h-14 mx-auto mb-4 rounded-full border-2 flex items-center justify-center text-base font-semibold italic shadow-lg"
          style={{ borderColor: gold, backgroundColor: primary, color: GOLD_LIGHT, ...headingFont }}
        >
          {monogram}
        </div>
        <h2 data-rv-drag="shadi-footer-names" className="text-3xl sm:text-4xl font-semibold italic" style={{ ...headingFont, color: GOLD_LIGHT }}>
          {groom} <span style={{ color: ivory }}>&amp;</span> {bride}
        </h2>
        <MewariDivider dark />
        <p data-rv-drag="shadi-footer-thankyou" className="text-sm leading-relaxed mt-2" style={{ color: 'rgba(248, 240, 227, 0.9)' }}>
          {content.thankYouMessage || 'Thank you for being a cherished part of our celebration.'}
        </p>
        {content.closingBlessing && (
          <p className="mt-3 text-xs italic" style={{ color: SANDSTONE }}>
            {content.closingBlessing}
          </p>
        )}
      </div>
    </footer>
  );

  const enabledSections = content.sections.filter((s) => s.enabled);

  return (
    <div className="w-full overflow-x-clip" style={{ ...bodyFont, backgroundColor: ivory, color: '#2F1B17' }}>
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
