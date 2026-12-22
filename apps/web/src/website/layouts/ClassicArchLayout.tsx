import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { MapPin, Calendar, Sparkles, ArrowDown, Download } from 'lucide-react';
import { EventIllustration, getEventStyle } from '@/website/EventIllustration';
import { FloatingPetals, RibbonDivider, SaveTheDateCalendarCard, CustomThemeSection } from '@/website/CinematicElements';
import { useEffect, useState } from 'react';
import { buildGoogleCalendarUrl, downloadEventIcs, getCoupleNames } from '@/website/calendarLinks';
import { CeremonyScheduleGrid, type CeremonyCanvasApi } from '@/website/CeremonyCardCanvas';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
  /** Studio canvas only — enables on-canvas ceremony card editing.
   *  Never set in Preview Studio, Animation Studio or exports. */
  studioEditing?: boolean;
  ceremonyApi?: CeremonyCanvasApi;
}

const bride = (project: Project) => project.bride_name || 'Bride';
const groom = (project: Project) => project.groom_name || 'Groom';

function renderDivider(theme: WebsiteThemeConfig, variant: 'diamond' | 'floral' | 'jharokha' | 'hairline' | 'mandala' | 'leaf') {
  const isPhulkari = variant === 'floral';
  return (
    <div className="flex items-center justify-center gap-3 my-4">
      <span className="h-px w-16" style={{ backgroundColor: isPhulkari ? theme.accentColor : theme.secondaryColor }} />
      {variant === 'mandala' ? (
        <span className="text-xs tracking-widest" style={{ color: theme.secondaryColor }}>❖ ◈ ❖</span>
      ) : variant === 'floral' ? (
        <span className="w-3 h-3 rotate-45 inline-block border" style={{ backgroundColor: theme.secondaryColor, borderColor: theme.primaryColor }} />
      ) : variant === 'jharokha' ? (
        <span className="text-sm" style={{ color: theme.secondaryColor }}>🪷</span>
      ) : variant === 'leaf' ? (
        <span className="w-4 h-4 rounded-full border-2 border-dotted inline-block" style={{ borderColor: theme.primaryColor }} />
      ) : (
        <Sparkles className="w-4 h-4" style={{ color: theme.secondaryColor }} />
      )}
      <span className="h-px w-16" style={{ backgroundColor: isPhulkari ? theme.accentColor : theme.secondaryColor }} />
    </div>
  );
}

function getSectionWrapper(
  id: WebsiteSectionId,
  theme: WebsiteThemeConfig,
  content: WebsiteContentConfig,
  _isMobilePreview: boolean,
  selectedSection: WebsiteSectionId | null,
  onSelectSection: ((id: WebsiteSectionId) => void) | undefined,
  padClass: string
) {
  const secMeta = content.sections.find((s) => s.id === id);
  const isSelected = selectedSection === id;
  const secPad = secMeta?.padding === 'compact' ? 'py-8' : secMeta?.padding === 'spacious' ? 'py-20' : padClass;
  const secBorder = secMeta?.borderStyle === 'gold-double' ? 'border-y-4 border-double' : secMeta?.borderStyle === 'subtle' ? 'border-y' : '';
  const wrapStyle: React.CSSProperties = {
    ...(secMeta?.background ? { background: secMeta.background } : {}),
    ...(secMeta?.textColor ? { color: secMeta.textColor } : {}),
    ...(secBorder ? { borderColor: theme.secondaryColor } : {}),
  };
  const clickProps = onSelectSection
    ? {
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation();
          onSelectSection(id);
        },
        className: `relative cursor-pointer transition-all ${isSelected ? 'ring-2 ring-inset ring-antique-gold-950 shadow-inner' : 'hover:ring-1 hover:ring-inset hover:ring-antique-gold-950/40'}`,
      }
    : {};

  return { secPad, secBorder, wrapStyle, clickProps };
}

export function ClassicArchLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  selectedSection = null,
  onSelectSection,
  studioEditing = false,
  ceremonyApi,
}: LayoutProps) {
  const textColor = theme.textColor || '#291711';
  const headingStyle = { fontFamily: `'${theme.headingFont}', Georgia, serif` };
  const bodyStyle = { fontFamily: `'${theme.bodyFont}', sans-serif` };
  const blessingStyle = { fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', 'Tiro Devanagari Hindi', serif` };
  const padClass = theme.sectionSpacing === 'compact' ? 'py-10' : theme.sectionSpacing === 'spacious' ? 'py-20' : 'py-14';

  const renderSection = (id: WebsiteSectionId, customBg?: string) => {
    const { secPad, secBorder, wrapStyle, clickProps } = getSectionWrapper(id, theme, content, isMobilePreview, selectedSection, onSelectSection, padClass);

    switch (id) {
      case 'hero': {
        const heroBg = customBg || `radial-gradient(circle at 50% 32%, rgba(232,207,160,0.22) 0%, transparent 56%), radial-gradient(circle at top, ${theme.primaryColor}, #072730)`;
        const heroSecMeta = content.sections.find((s) => s.id === 'hero');
        const heroBorderStyle = heroSecMeta?.borderStyle || 'none';
        const heroBorderClass = heroBorderStyle === 'gold-double' 
          ? 'border-4 border-double' 
          : heroBorderStyle === 'subtle' 
            ? 'border border-[#C5A059]/40' 
            : heroBorderStyle === 'hairline' 
              ? 'border border-[#C5A059]/30' 
              : '';
        const heroBorderColor = heroBorderStyle !== 'none' ? theme.secondaryColor : undefined;
        return (
          <section key="hero" data-rv-section="hero" {...clickProps} className={`relative rv-hero_vh flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16 text-center overflow-hidden ${secPad} ${heroBorderClass} ${clickProps.className || ''}`} style={{ background: heroBg, color: theme.accentColor, borderColor: heroBorderColor }}>
            <div
              className="absolute inset-0 pointer-events-none opacity-[0.06]"
              style={{
                backgroundImage: 'repeating-linear-gradient(45deg, #E8CFA0 0px, #E8CFA0 1px, transparent 1px, transparent 18px)',
              }}
              aria-hidden="true"
            />
            {/* Preview scrim for hero text readability */}
            {isPreview && (
              <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(7,39,48,0.35) 0%, rgba(7,39,48,0.15) 50%, rgba(7,39,48,0.45) 100%)' }} />
            )}
            <svg
              viewBox="0 0 240 240"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] pointer-events-none opacity-[0.09]"
              aria-hidden="true"
            >
              <circle cx="120" cy="120" r="110" fill="none" stroke="#E8CFA0" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="120" cy="120" r="84" fill="none" stroke="#C5A059" strokeWidth="1.2" />
              <circle cx="120" cy="120" r="56" fill="none" stroke="#E8CFA0" strokeWidth="0.9" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <ellipse
                  key={deg}
                  cx="120"
                  cy="54"
                  rx="14"
                  ry="32"
                  fill="none"
                  stroke="#E8CFA0"
                  strokeWidth="0.9"
                  transform={`rotate(${deg} 120 120)`}
                />
              ))}
            </svg>
            <FloatingPetals
              enabled={content.enableFloatingPetals !== false}
              variant={content.animations?.ambientParticles || 'gold-sparkles'}
            />
            <div className="rv-hero-card rv-arch-shimmer relative z-10 max-w-lg w-full px-5 sm:px-8 py-10 sm:py-12 rounded-t-[240px] rounded-b-2xl border-2 shadow-2xl overflow-hidden" style={{ borderColor: theme.secondaryColor, backgroundColor: 'rgba(7,39,48,0.48)', boxShadow: `0 24px 60px rgba(0,0,0,0.45), inset 0 0 0 6px rgba(7,39,48,0.4), inset 0 0 0 7px ${theme.secondaryColor}` }}>
              <div className="w-10 h-10 mx-auto mb-3 rounded-full flex items-center justify-center border" style={{ borderColor: theme.secondaryColor, backgroundColor: 'rgba(197,160,89,0.16)', color: theme.secondaryColor }}>
                <span className="text-base" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif` }}>ॐ</span>
              </div>
              <p data-rv-drag="hero-announcement" className="text-[11px] sm:text-xs uppercase tracking-[0.18em] leading-relaxed mb-3 opacity-90 w-full max-w-[92%] px-2 mx-auto break-words">{content.announcement}</p>
              <h1 data-rv-drag="hero-names" className="font-semibold leading-tight py-1 px-2 break-words" style={{ ...headingStyle, color: '#FBF7F0', fontSize: 'clamp(2rem, 8vw, 3.25rem)', overflowWrap: 'anywhere' }}>{bride(project)} <span style={{ color: theme.secondaryColor }}>&amp;</span> {groom(project)}</h1>
              {renderDivider(theme, 'diamond')}
              <p data-rv-drag="hero-date" className="text-lg font-medium flex flex-wrap items-center justify-center gap-1.5" style={{ ...headingStyle, color: theme.secondaryColor }}>{project.wedding_date || 'Date TBD'} {project.wedding_time ? `· ${project.wedding_time}` : ''}</p>
              <p data-rv-drag="hero-venue" className="text-sm mt-1 opacity-90 text-center">{project.venue_name || 'Venue TBD'}</p>
            </div>
            <div className="relative z-10 mt-6 flex items-center gap-1 text-xs uppercase tracking-widest opacity-80" style={{ color: theme.secondaryColor }}><span>Scroll</span><ArrowDown className="w-3.5 h-3.5 animate-bounce" /></div>
          </section>
        );
      }

      case 'blessings':
        return (
          <section key="blessings" data-rv-section="blessings" {...clickProps} className={`relative z-2 rv-reveal ${secPad} ${secBorder} ${clickProps.className || ''} px-6 text-center`} style={{ ...wrapStyle, borderColor: theme.secondaryColor }}>
            <div className="max-w-2xl mx-auto">
              {content.blessingImageUrl ? (
                <img src={content.blessingImageUrl} alt="Blessings" className="w-20 h-20 rounded-full object-cover mx-auto mb-4 border-2" style={{ borderColor: theme.secondaryColor }} />
              ) : (
                <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl border-2" style={{ ...blessingStyle, borderColor: theme.secondaryColor, color: theme.primaryColor }}>ॐ</div>
              )}
              <h2 className="text-3xl font-semibold leading-relaxed py-1 px-2 mb-2 break-words" style={{ ...blessingStyle, color: theme.primaryColor }}>{content.hindiBlessing}</h2>
              {renderDivider(theme, 'diamond')}
              <p className="text-sm opacity-80">{content.blessingSubtitle}</p>
            </div>
          </section>
        );

      case 'couple':
        return (
          <section key="couple" data-rv-section="couple" {...clickProps} className={`relative z-2 rv-reveal ${padClass} ${clickProps.className || ''} px-6 text-center`} style={wrapStyle}>
            {/* Preview scrim for couple text readability */}
            {isPreview && (
              <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(250,245,226,0.75) 0%, rgba(250,245,226,0.45) 50%, rgba(250,245,226,0.75) 100%)' }} />
            )}
            <div className="max-w-3xl mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>The Couple</p>
              <h2 className="text-3xl font-semibold mb-6" style={{ ...headingStyle, color: theme.primaryColor }}>{bride(project)} &amp; {groom(project)}</h2>
              <div className={`grid gap-6 ${isMobilePreview ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
                {[{ name: bride(project), photo: content.bridePhotoUrl, intro: content.brideIntro }, { name: groom(project), photo: content.groomPhotoUrl, intro: content.groomIntro }].map((person, i) => (
                  <div key={i} className="bg-white p-6 border shadow-sm rounded-2xl" style={{ borderColor: theme.accentColor }}>
                    {person.photo ? (
                      <img src={person.photo} alt={person.name} className="w-28 h-28 object-cover mx-auto mb-4 rounded-full border-2" style={{ borderColor: theme.secondaryColor }} />
                    ) : (
                      <div className="w-28 h-28 rounded-full mx-auto mb-4 border-2 flex items-center justify-center text-3xl font-semibold" style={{ ...headingStyle, borderColor: theme.secondaryColor, backgroundColor: theme.primaryColor, color: theme.accentColor }}>{person.name[0] || '❤'}</div>
                    )}
                    <h3 className="text-2xl font-semibold mb-2" style={{ ...headingStyle, color: theme.primaryColor }}>{person.name}</h3>
                    <p className="text-sm text-dark-brown-600">{person.intro}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'events': {
        const isOdd = content.events.length % 2 === 1;
        return (
          <section key="events" data-rv-section="events" {...clickProps} className={`relative overflow-hidden ${secPad} ${secBorder} ${clickProps.className || ''} px-6 text-center`} style={{ ...wrapStyle, borderColor: theme.secondaryColor }}>
            <FloatingPetals
              enabled={content.enableFloatingPetals !== false}
              variant={content.animations?.ambientParticles || 'gold-sparkles'}
            />
            <div className="relative z-10 max-w-4xl mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Wedding Festivities</p>
              <h2 className="text-3xl font-semibold mb-2" style={{ ...headingStyle, color: theme.primaryColor }}>Celebration Schedule</h2>
              {renderDivider(theme, 'diamond')}
              {studioEditing && ceremonyApi ? (
                <CeremonyScheduleGrid
                  project={project}
                  theme={theme}
                  events={content.events}
                  isMobilePreview={isMobilePreview}
                  headingStyle={headingStyle}
                  api={ceremonyApi}
                />
              ) : (
              <div className={`grid gap-6 mt-8 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                {content.events.map((ev, idx) => {
                  const evStyle = getEventStyle(ev.name);
                  const centerLast = !isMobilePreview && isOdd && idx === content.events.length - 1;
                  return (
                    <article
                      key={ev.id}
                      className={`rv-event-card rv-reveal relative overflow-hidden p-7 rounded-2xl border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center ${centerLast ? 'md:col-span-2 md:max-w-md md:mx-auto w-full' : ''}`}
                      style={{
                        borderColor: '#C5A059',
                        background: ev.background || '#FFFFFF',
                        '--rv-delay': `${idx * 120}ms`,
                      } as React.CSSProperties}
                    >
                      {content.enableCardVeil !== false && (
                        <div
                          className="rv-card-veil absolute inset-0 z-20 flex items-center justify-center cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.classList.add('rv-card-veil--lifted');
                          }}
                          title="Tap to reveal"
                        >
                          <div className="text-center p-4">
                            <span className="text-[10px] uppercase tracking-[0.22em] text-[#FBF7F0] font-semibold bg-gradient-to-r from-[#0F4C5C] via-[#146073] to-[#0A3540] px-4 py-2 rounded-full border border-[#C5A059]/50 shadow-lg">
                              Tap to unveil
                            </span>
                          </div>
                        </div>
                      )}
                      {ev.imageUrl ? (
                        <div className="w-[88px] h-[88px] rounded-xl overflow-hidden mb-3 shadow-sm mx-auto" style={{ border: '1px solid #C5A059' }}><img src={ev.imageUrl} alt={ev.name} className="w-full h-full object-cover" /></div>
                      ) : (
                        <EventIllustration name={ev.name} />
                      )}
                      <h3 className="text-2xl font-semibold mb-3" style={{ ...headingStyle, color: theme.primaryColor }}>{ev.name}</h3>
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium mb-3 border" style={{ backgroundColor: '#FBF7F0', borderColor: '#C5A059', color: evStyle.accent }}><Calendar className="w-3.5 h-3.5" />{ev.date} · {ev.time}</span>
                      <p className="text-sm font-medium text-dark-brown-800 flex items-center justify-center gap-1.5"><MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#C5A059' }} /><span>{ev.venue}</span></p>
                      {ev.description && <p className="text-xs italic text-dark-brown-600 mt-3 max-w-xs leading-relaxed">{ev.description}</p>}
                      <div className="mt-4 pt-3 border-t flex flex-wrap items-center gap-2 justify-center" style={{ borderColor: '#C5A05966' }}>
                        <a
                          href={buildGoogleCalendarUrl(ev, getCoupleNames(groom(project), bride(project)))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                          style={{ backgroundColor: theme.primaryColor, color: '#FAF5EC', border: `1px solid ${theme.secondaryColor}` }}
                          aria-label={`Add "${ev.name}" to Google Calendar`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Google Calendar
                        </a>
                        <button
                          type="button"
                          onClick={() => downloadEventIcs(ev, getCoupleNames(groom(project), bride(project)))}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                          style={{ backgroundColor: theme.secondaryColor, color: theme.primaryColor, border: `1px solid ${theme.secondaryColor}` }}
                          aria-label={`Download "${ev.name}" as .ics file`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          Add .ics
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              )}
            </div>
          </section>
        );
      }

      case 'venue':
        return (
          <section key="venue" data-rv-section="venue" {...clickProps} className={`relative z-2 rv-reveal ${padClass} ${clickProps.className || ''} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl border shadow-sm" style={{ borderColor: theme.secondaryColor }}>
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Venue &amp; Location</p>
              <h2 className="text-3xl font-semibold mb-2" style={{ ...headingStyle, color: theme.primaryColor }}>{project.venue_name || 'Wedding Venue'}</h2>
              <p className="text-sm text-dark-brown-600 mb-5 inline-block" style={{ background: 'rgba(250, 245, 236, 0.78)', backdropFilter: 'blur(4px)', padding: '4px 14px', borderRadius: '999px' }}>{project.venue_address || 'Address TBD'}</p>
              {content.mapUrl && <a href={content.mapUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full text-sm font-medium text-ivory-50 active:scale-[0.98] transition-transform" style={{ backgroundColor: theme.primaryColor }}><MapPin className="w-4 h-4" />Get Directions</a>}
            </div>
          </section>
        );

      case 'countdown':
        return (
          <section key="countdown" data-rv-section="countdown" {...clickProps} className={`relative z-2 rv-reveal ${padClass} ${clickProps.className || ''} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-lg mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Counting Down</p>
              <h2 className="text-3xl font-semibold mb-6" style={{ ...headingStyle, color: theme.primaryColor }}>Until We Say I Do</h2>
              <CountdownTiles theme={theme} headingStyle={headingStyle} content={content} />
              <SaveTheDateCalendarCard project={project} theme={theme} />
            </div>
          </section>
        );

      case 'family':
        return (
          <section key="family" data-rv-section="family" {...clickProps} className={`relative z-2 rv-reveal ${padClass} ${clickProps.className || ''} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl border shadow-sm" style={{ borderColor: theme.secondaryColor }}>
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>With Warmth</p>
              <h2 className="text-3xl font-semibold mb-3" style={{ ...headingStyle, color: theme.primaryColor }}>Family Invitation</h2>
              <p className="text-sm text-dark-brown-700 mb-3">{project.invitation_message || content.closingBlessing}</p>
              <p className="text-lg font-semibold" style={{ ...headingStyle, color: theme.primaryColor }}>{content.brideFamily} &amp; {content.groomFamily}</p>
              <p className="text-xs text-dark-brown-600 mt-2">{content.closingBlessing}</p>
            </div>
          </section>
        );

      case 'footer':
        return (
          <footer key="footer" data-rv-section="footer" {...clickProps} className={`relative z-2 py-6 px-6 text-center border-t-2 ${clickProps.className || ''}`} style={{ backgroundColor: theme.primaryColor, borderColor: theme.secondaryColor, color: theme.accentColor }}>
            <h2 className="text-3xl font-semibold" style={{ ...headingStyle, color: theme.secondaryColor }}>{bride(project)} &amp; {groom(project)}</h2>
            <p className="text-sm mt-1 opacity-90">{project.wedding_date || ''}</p>
            <p className="text-xs mt-2 opacity-75">{content.thankYouMessage}</p>
          </footer>
        );

      default: {
        const secMeta = content.sections.find((s) => s.id === id);
        if (String(id).startsWith('custom-') && secMeta) {
          return (
            <CustomThemeSection
              key={id}
              section={secMeta}
              theme={theme}
              padClass={padClass}
              isSelected={selectedSection === id}
              onSelect={onSelectSection ? () => onSelectSection(id) : undefined}
            />
          );
        }
        return null;
      }
    }
  };

  const enabled = content.sections.filter((s) => s.enabled);
  const dividerAfter = new Set<WebsiteSectionId>(['hero', 'couple', 'venue', 'family']);

  return (
    <div className="w-full min-h-full" style={{ ...bodyStyle, backgroundColor: theme.backgroundColor, color: textColor }}>
      {enabled.map((s) => (
        <div key={s.id}>
          {renderSection(s.id, s.background)}
          {dividerAfter.has(s.id) && <RibbonDivider />}
        </div>
      ))}
    </div>
  );
}

function CountdownTiles({ theme, headingStyle: _headingStyle, content }: { theme: WebsiteThemeConfig; headingStyle: React.CSSProperties; content: WebsiteContentConfig }) {
  const [countdown, setCountdown] = useState({ d: '00', h: '00', m: '00', s: '00' });
  useEffect(() => {
    const targetMs = (() => {
      const raw = content.events?.[0]?.date || '2027-02-14';
      const time = content.events?.[0]?.time || '18:30';
      const d = new Date(`${raw}T${time}:00`);
      return isNaN(d.getTime()) ? new Date('2027-02-14T18:30:00').getTime() : d.getTime();
    })();
    const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0');
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setCountdown({ d: pad(Math.floor(diff / 86400000)), h: pad(Math.floor((diff / 3600000) % 24)), m: pad(Math.floor((diff / 60000) % 60)), s: pad(Math.floor((diff / 1000) % 60)) });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [content.events?.[0]?.date, content.events?.[0]?.time]);
  const countdownSection = content.sections.find((s) => s.id === 'countdown');
  const numberFont = countdownSection?.countdownNumberFont || 'Cormorant Garamond';
  const numberSize = countdownSection?.countdownNumberSize || '32px';
  const numberColor = countdownSection?.countdownNumberColor || theme.secondaryColor;
  const labelFont = countdownSection?.countdownLabelFont || 'DM Sans';
  const labelSize = countdownSection?.countdownLabelSize || '10px';
  const labelColor = countdownSection?.countdownLabelColor || theme.accentColor;
  const layout = countdownSection?.countdownLayout || 'stacked';
  const numberStyle = { fontFamily: `'${numberFont}', Georgia, serif`, fontSize: numberSize, color: numberColor, fontVariantNumeric: 'tabular-nums' as const, fontWeight: 700 as const };
  const labelStyle = { fontFamily: `'${labelFont}', system-ui, sans-serif`, fontSize: labelSize, color: labelColor, textTransform: 'uppercase' as const, letterSpacing: '0.14em', fontWeight: 500 as const };
  const tiles = [
    { v: countdown.d, l: 'Days' },
    { v: countdown.h, l: 'Hours' },
    { v: countdown.m, l: 'Minutes' },
    { v: countdown.s, l: 'Seconds' },
  ];
  return (
    <div className={layout === 'inline' ? 'flex flex-wrap justify-center gap-1.5 sm:gap-3' : 'grid grid-cols-4 gap-1.5 sm:gap-3'}>
      {tiles.map((box) => (
        <div key={box.l} className="min-w-0 p-2.5 sm:p-4 rounded-xl border" style={{ backgroundColor: theme.primaryColor, borderColor: theme.secondaryColor }}>
          <span key={box.v} className="rv-cd-flip block text-xl sm:text-3xl font-bold leading-none" style={numberStyle}>{box.v}</span>
          <span style={labelStyle}>{box.l}</span>
        </div>
      ))}
    </div>
  );
}