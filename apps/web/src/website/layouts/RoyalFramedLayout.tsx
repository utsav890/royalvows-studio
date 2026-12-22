import { useEffect, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { MapPin, Calendar, ArrowDown, Download } from 'lucide-react';
import { EventIllustration, getEventStyle } from '@/website/EventIllustration';
import { SaveTheDateCalendarCard, FloatingPetals, CustomThemeSection } from '@/website/CinematicElements';
import { buildGoogleCalendarUrl, downloadEventIcs, getCoupleNames } from '@/website/calendarLinks';

interface LayoutProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
}

const bride = (project: Project) => project.bride_name || 'Bride';
const groom = (project: Project) => project.groom_name || 'Groom';

function renderDivider(theme: WebsiteThemeConfig) {
  return (
    <div className="flex items-center justify-center gap-4 my-5">
      <span className="h-px w-20" style={{ backgroundColor: theme.secondaryColor }} />
      <span className="w-3 h-3 rounded-full border-2" style={{ borderColor: theme.primaryColor, backgroundColor: theme.secondaryColor }} />
      <span className="h-px w-20" style={{ backgroundColor: theme.secondaryColor }} />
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
    ? { onClick: (e: React.MouseEvent) => { e.stopPropagation(); onSelectSection(id); }, className: `relative cursor-pointer transition-all ${isSelected ? 'ring-2 ring-inset ring-antique-gold-950 shadow-inner' : 'hover:ring-1 hover:ring-inset hover:ring-antique-gold-950/40'}` }
    : {};
  return { secPad, secBorder, wrapStyle, clickProps };
}

export function RoyalFramedLayout({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  selectedSection = null,
  onSelectSection,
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
        const heroBg = customBg || `radial-gradient(circle at top, ${theme.primaryColor}, #0A3540)`;
        return (
          <section key="hero" data-rv-section="hero" {...clickProps} className={`relative min-h-[580px] flex flex-col items-center justify-center px-6 py-16 text-center overflow-hidden ${clickProps.className || ''}`} style={{ background: heroBg, color: theme.accentColor }}>
            {/* Preview scrim for hero text readability */}
            {isPreview && (
              <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.45) 100%)' }} />
            )}
            <div className="rv-hero-card max-w-lg w-full px-8 py-12 rounded-full border-4 border-double shadow-2xl" style={{ borderColor: theme.secondaryColor, backgroundColor: 'rgba(0,0,0,0.25)' }}>
              <p className="font-hindi text-xl mb-2" style={{ color: theme.secondaryColor }}>ॐ शुभ विवाह</p>
              <p className="text-xs uppercase tracking-[0.2em] mb-3 opacity-90">{content.announcement}</p>
              <h1 className="text-4xl sm:text-5xl font-semibold leading-tight mb-2" style={{ ...headingStyle, color: '#FBF7F0' }}>{bride(project)} <span style={{ color: theme.secondaryColor }}>&amp;</span> {groom(project)}</h1>
              {renderDivider(theme)}
              <p className="text-lg font-medium" style={{ ...headingStyle, color: theme.secondaryColor }}>{project.wedding_date || 'Date TBD'} {project.wedding_time ? `· ${project.wedding_time}` : ''}</p>
              <p className="text-sm mt-1 opacity-90">{project.venue_name || 'Venue TBD'}</p>
            </div>
            <div className="mt-6 flex items-center gap-1 text-xs uppercase tracking-widest opacity-80" style={{ color: theme.secondaryColor }}><span>Scroll</span><ArrowDown className="w-3.5 h-3.5 animate-bounce" /></div>
          </section>
        );
      }

      case 'blessings':
        return (
          <section key="blessings" data-rv-section="blessings" {...clickProps} className={`${secPad} ${secBorder} ${clickProps.className || ''} px-6 text-center`} style={{ ...wrapStyle, borderColor: theme.secondaryColor }}>
            <div className="max-w-2xl mx-auto">
              {content.blessingImageUrl ? (
                <img src={content.blessingImageUrl} alt="Blessings" className="w-24 h-24 rounded-full object-cover mx-auto mb-4 border-4 border-double" style={{ borderColor: theme.secondaryColor }} />
              ) : (
                <div className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl border-4 border-double" style={{ ...blessingStyle, borderColor: theme.secondaryColor, color: theme.primaryColor }}>ॐ</div>
              )}
              <h2 className="text-3xl font-semibold mb-2" style={{ ...blessingStyle, color: theme.primaryColor }}>{content.hindiBlessing}</h2>
              {renderDivider(theme)}
              <p className="text-sm opacity-80">{content.blessingSubtitle}</p>
            </div>
          </section>
        );

      case 'couple':
        return (
          <section key="couple" data-rv-section="couple" {...clickProps} className={`${padClass} px-6 text-center`} style={wrapStyle}>
            {/* Preview scrim for couple text readability */}
            {isPreview && (
              <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(250,245,226,0.75) 0%, rgba(250,245,226,0.45) 50%, rgba(250,245,226,0.75) 100%)' }} />
            )}
            <div className="max-w-2xl mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>The Couple</p>
              <h2 className="text-3xl font-semibold mb-6" style={{ ...headingStyle, color: theme.primaryColor }}>{bride(project)} &amp; {groom(project)}</h2>
              <div className="space-y-6">
                {[{ name: bride(project), photo: content.bridePhotoUrl, intro: content.brideIntro }, { name: groom(project), photo: content.groomPhotoUrl, intro: content.groomIntro }].map((person, i) => (
                  <div key={i} className="bg-white p-6 border-4 border-double shadow-sm rounded-2xl" style={{ borderColor: theme.secondaryColor }}>
                    {person.photo ? (
                      <img src={person.photo} alt={person.name} className="w-28 h-28 object-cover mx-auto mb-4 rounded-full border-4" style={{ borderColor: theme.secondaryColor, boxShadow: `0 0 0 4px ${theme.backgroundColor}, 0 0 0 8px ${theme.secondaryColor}` }} />
                    ) : (
                      <div className="w-28 h-28 rounded-full mx-auto mb-4 border-4 border-double flex items-center justify-center text-3xl font-semibold" style={{ ...headingStyle, borderColor: theme.secondaryColor, backgroundColor: theme.primaryColor, color: theme.accentColor }}>{person.name[0] || '❤'}</div>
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
        return (
          <section key="events" data-rv-section="events" {...clickProps} className={`rv-reveal relative overflow-hidden ${secPad} ${secBorder} ${clickProps.className || ''} px-6 text-center`} style={{ ...wrapStyle, borderColor: theme.secondaryColor }}>
            <FloatingPetals
              enabled={content.enableFloatingPetals !== false}
              variant={content.animations?.ambientParticles || 'gold-sparkles'}
            />
            <div className="relative z-10 max-w-2xl mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Wedding Festivities</p>
              <h2 className="text-3xl font-semibold mb-2" style={{ ...headingStyle, color: theme.primaryColor }}>Celebration Schedule</h2>
              {renderDivider(theme)}
              <div className="space-y-6 mt-8">
                {content.events.map((ev, idx) => {
                  const evStyle = getEventStyle(ev.name);
                  return (
                    <article key={ev.id} className="rv-event-card rv-reveal relative overflow-hidden p-7 rounded-2xl border-4 border-double shadow-sm transition-all duration-300 flex flex-col items-center text-center" style={{ borderColor: theme.secondaryColor, background: ev.background || '#FFFFFF', '--rv-delay': `${idx * 120}ms` } as React.CSSProperties}>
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
                        <div className="w-[88px] h-[88px] rounded-xl overflow-hidden mb-3 shadow-sm mx-auto" style={{ border: `2px solid ${theme.secondaryColor}` }}><img src={ev.imageUrl} alt={ev.name} className="w-full h-full object-cover" /></div>
                      ) : (
                        <EventIllustration name={ev.name} />
                      )}
                      <h3 className="text-2xl font-semibold mb-3" style={{ ...headingStyle, color: theme.primaryColor }}>{ev.name}</h3>
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium mb-3 border-2" style={{ backgroundColor: '#FBF7F0', borderColor: theme.secondaryColor, color: evStyle.accent }}><Calendar className="w-3.5 h-3.5" />{ev.date} · {ev.time}</span>
                      <p className="text-sm font-medium text-dark-brown-800 flex items-center justify-center gap-1.5"><MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: theme.secondaryColor }} /><span>{ev.venue}</span></p>
                      {ev.description && <p className="text-xs italic text-dark-brown-600 mt-3 max-w-xs leading-relaxed">{ev.description}</p>}
                      <div className="mt-4 pt-3 border-t flex flex-wrap items-center gap-2 justify-center" style={{ borderColor: `${theme.secondaryColor}66` }}>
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
            </div>
          </section>
        );
      }

      case 'venue':
        return (
          <section key="venue" data-rv-section="venue" {...clickProps} className={`${padClass} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl border-4 border-double shadow-sm" style={{ borderColor: theme.secondaryColor }}>
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Venue &amp; Location</p>
              <h2 className="text-3xl font-semibold mb-2" style={{ ...headingStyle, color: theme.primaryColor }}>{project.venue_name || 'Wedding Venue'}</h2>
              <p className="text-sm text-dark-brown-600 mb-5">{project.venue_address || 'Address TBD'}</p>
              {content.mapUrl && <a href={content.mapUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-ivory-50" style={{ backgroundColor: theme.primaryColor }}><MapPin className="w-4 h-4" />Get Directions</a>}
            </div>
          </section>
        );

      case 'countdown':
        return (
          <section key="countdown" data-rv-section="countdown" {...clickProps} className={`${padClass} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-lg mx-auto">
              <p className="text-xs uppercase tracking-[0.22em] font-semibold mb-1" style={{ color: theme.primaryColor }}>Counting Down</p>
              <h2 className="text-3xl font-semibold mb-6" style={{ ...headingStyle, color: theme.primaryColor }}>Until We Say I Do</h2>
              <CountdownBanner theme={theme} headingStyle={headingStyle} content={content} />
              <SaveTheDateCalendarCard project={project} theme={theme} />
            </div>
          </section>
        );

      case 'family':
        return (
          <section key="family" data-rv-section="family" {...clickProps} className={`${padClass} px-6 text-center`} style={wrapStyle}>
            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl border-4 border-double shadow-sm" style={{ borderColor: theme.secondaryColor }}>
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
          <footer key="footer" data-rv-section="footer" {...clickProps} className={`py-12 px-6 text-center border-t-4 border-double ${clickProps.className || ''}`} style={{ backgroundColor: theme.primaryColor, borderColor: theme.secondaryColor, color: theme.accentColor }}>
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

  const pageFrameStyle: React.CSSProperties = {
    border: `4px double ${theme.secondaryColor}`,
    boxShadow: `0 0 0 8px ${theme.backgroundColor}, 0 0 0 12px ${theme.secondaryColor}`,
  };

  return (
    <div className="w-full min-h-full relative" style={{ ...bodyStyle, backgroundColor: theme.backgroundColor, color: textColor }}>
      <div className="absolute inset-0 -m-8 pointer-events-none" style={pageFrameStyle} aria-hidden="true" />
      <div className="relative z-10">
        {content.sections.filter((s) => s.enabled).map((s) => renderSection(s.id, s.background))}
      </div>
    </div>
  );
}

function CountdownBanner({ theme, headingStyle: _headingStyle, content }: { theme: WebsiteThemeConfig; headingStyle: React.CSSProperties; content: WebsiteContentConfig }) {
  const [countdown, setCountdown] = useState({ d: '00', h: '00', m: '00', s: '00' });
  useEffect(() => {
    const targetMs = (() => {
      const raw = content.events?.[0]?.date || '2027-02-14';
      const time = content.events?.[0]?.time || '18:30';
      const d = new Date(`${raw}T${time}:00`);
      return isNaN(d.getTime()) ? new Date('2027-02-14T18:30:00').getTime() : d.getTime();
    })();
    const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0');
    const tick = () => { const diff = Math.max(0, targetMs - Date.now()); setCountdown({ d: pad(Math.floor(diff / 86400000)), h: pad(Math.floor((diff / 3600000) % 24)), m: pad(Math.floor((diff / 60000) % 60)), s: pad(Math.floor((diff / 1000) % 60)) }); };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [content.events?.[0]?.date, content.events?.[0]?.time]);
  const countdownSection = content.sections.find((s) => s.id === 'countdown');
  const numberFont = countdownSection?.countdownNumberFont || 'Cormorant Garamond';
  const numberSize = countdownSection?.countdownNumberSize || '32px';
  const numberColor = countdownSection?.countdownNumberColor || '#163055';
  const labelFont = countdownSection?.countdownLabelFont || 'DM Sans';
  const labelSize = countdownSection?.countdownLabelSize || '10px';
  const labelColor = countdownSection?.countdownLabelColor || '#6B532E';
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
    <div className="px-6 py-4 rounded-xl border-4 border-double" style={{ backgroundColor: theme.primaryColor, borderColor: theme.secondaryColor }}>
      <div className={layout === 'inline' ? 'flex flex-wrap justify-center gap-2' : 'grid grid-cols-4 gap-2'}>
        {tiles.map((box) => (
          <div key={box.l} className="px-3 py-2">
            <span key={box.v} className="rv-cd-flip block" style={numberStyle}>{box.v}</span>
            <span style={labelStyle}>{box.l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}