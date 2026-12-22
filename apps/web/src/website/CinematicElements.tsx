import { useState } from 'react';
import { Music, VolumeX, Menu, X, CalendarPlus, Sparkles } from 'lucide-react';
import type { Project, WebsiteContentConfig, WebsiteThemeConfig, WebsiteSectionId, WebsiteSectionMeta } from '@/types';

interface VeilIntroProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isLifted: boolean;
  isPreview?: boolean;
  onLift: () => void;
}

export function VeilIntroOverlay({
  project,
  theme,
  content,
  isLifted,
  isPreview = false,
  onLift,
}: VeilIntroProps) {
  const bride = project.bride_name || 'Bride';
  const groom = project.groom_name || 'Groom';
  const initials = `${bride.charAt(0).toUpperCase()} & ${groom.charAt(0).toUpperCase()}`;
  const gateStyle = content.animations?.openingGate || 'royal-doors';

  if (gateStyle === 'skip') return null;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onLift();
  };

  const skipButton = (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onLift();
      }}
      className="rv-skip-btn px-3 py-1.5 min-h-[36px] rounded-full text-[10px] uppercase tracking-[0.18em] font-semibold bg-black/45 hover:bg-black/65 text-[#F8EBD5] border border-[#C8A45D]/70 backdrop-blur-sm transition-colors"
      aria-label="Skip Intro"
    >
      Skip Intro
    </button>
  );

  const gatePos = `${isPreview ? 'absolute inset-0 z-30' : 'fixed inset-0 z-50 rv-hero-vh'} rv-veil-intro rv-safe-bottom ${
    isLifted ? 'rv-veil-intro--lifted' : ''
  }`;
  const previewAlign = isPreview ? 'items-start pt-16' : 'items-center';

  if (gateStyle === 'peacock-feather') {
    return (
      <div className={`${gatePos} flex ${previewAlign} justify-center overflow-hidden select-none`} style={{ background: 'radial-gradient(circle at 50% 45%, #0D4B5C 0%, #072936 65%, #03151C 100%)' }} onClick={handleClick} role="dialog" aria-label="Peacock Feather Unfurl invitation cover">
        {skipButton}
        {/* Radiating iridescent SVG peacock plume fan */}
        <svg viewBox="0 0 400 400" className="absolute w-[140%] max-w-[580px] h-auto opacity-85 pointer-events-none transition-transform duration-1000" style={{ transform: isLifted ? 'scale(1.6) rotate(12deg)' : 'scale(1) rotate(0deg)' }} aria-hidden="true">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <g key={deg} transform={`translate(200 200) rotate(${deg})`}>
              <path d="M0 -18 C-18 -70 -22 -125 0 -175 C22 -125 18 -70 0 -18 Z" fill="rgba(22,126,138,0.42)" stroke="#C8A45D" strokeWidth="1.2" />
              <ellipse cx="0" cy="-138" rx="11" ry="16" fill="#0B3B59" stroke="#E8CFA0" strokeWidth="1" />
              <ellipse cx="0" cy="-138" rx="5.5" ry="8" fill="#18A39A" />
              <circle cx="0" cy="-139" r="3" fill="#07192B" />
            </g>
          ))}
        </svg>
        <div className="relative z-20 text-center px-6 py-8 max-w-sm rounded-3xl bg-[#072936]/75 backdrop-blur-sm border border-[#C8A45D]/70 shadow-2xl">
          <p className="text-lg mb-1" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#E8CFA0' }}>{content.hindiBlessing || 'श्री गणेशाय नमः'}</p>
          <p className="text-[10px] uppercase tracking-[0.26em] font-semibold mb-3" style={{ color: '#C8A45D' }}>Peacock Feather Unfurl</p>
          <h2 className="text-3xl sm:text-4xl font-semibold mb-2" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#F8EBD5' }}>{bride} <span style={{ color: '#C8A45D' }}>&amp;</span> {groom}</h2>
          <p className="text-xs tracking-wider mb-5" style={{ color: '#B7DCE2' }}>{project.wedding_date || ''} {project.venue_name ? `· ${project.venue_name}` : ''}</p>
          <button type="button" onClick={(e) => { e.stopPropagation(); onLift(); }} className="px-6 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-lg active:scale-95" style={{ background: 'linear-gradient(135deg, #E8CFA0, #C8A45D)', color: '#072936' }}>Unfurl Invitation</button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'golden-curtain') {
    return (
      <div className={`${gatePos} flex flex-col items-center justify-center overflow-hidden select-none rv-opening-gate-overlay`} style={{ background: '#FBF7F0' }} onClick={handleClick} role="dialog" aria-label="Golden Curtain Reveal invitation cover">
        {skipButton}
        <div className="rv-door-left rv-curtain-panel absolute inset-y-0 left-0 border-r-2 transition-transform duration-1000" style={{ transform: isLifted ? 'translateX(-100%)' : 'translateX(0)', background: 'repeating-linear-gradient(90deg, #520D20 0px, #6D142C 18px, #3B0917 36px, #7A1A34 52px)', borderColor: '#E8CFA0', boxShadow: 'inset -12px 0 28px rgba(0,0,0,0.45)', opacity: 1 }} />
        <div className="rv-door-right rv-curtain-panel absolute inset-y-0 right-0 border-l-2 transition-transform duration-1000" style={{ transform: isLifted ? 'translateX(100%)' : 'translateX(0)', background: 'repeating-linear-gradient(90deg, #520D20 0px, #6D142C 18px, #3B0917 36px, #7A1A34 52px)', borderColor: '#E8CFA0', boxShadow: 'inset 12px 0 28px rgba(0,0,0,0.45)', opacity: 1 }} />
        <div className="relative z-20 text-center px-6 py-8 max-w-sm">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full border-2 border-[#E8CFA0] flex items-center justify-center bg-[#240B13]/85 shadow-xl">
            <span className="text-lg font-bold tracking-wider text-[#E8CFA0]" style={{ fontFamily: `'${theme.headingFont}', serif` }}>{initials}</span>
          </div>
          <p className="text-lg mb-1" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#E8CFA0' }}>{content.hindiBlessing || 'श्री गणेशाय नमः'}</p>
          <h2 className="text-3xl sm:text-4xl font-semibold mb-4" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#F8EBD5' }}>{bride} <span style={{ color: '#C8A45D' }}>&amp;</span> {groom}</h2>
          <button type="button" onClick={(e) => { e.stopPropagation(); onLift(); }} className="px-6 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-lg active:scale-95" style={{ background: 'linear-gradient(135deg, #F3D882, #C8A45D)', color: '#240B13' }}>Part the Curtains</button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'floral-gate' || gateStyle === 'marigold-arch') {
    return (
      <div className={`${gatePos} flex ${previewAlign} justify-center overflow-hidden select-none`} style={{ background: 'linear-gradient(180deg, #FDF6E9 0%, #F7E8CF 55%, #EED5AE 100%)' }} onClick={handleClick} role="dialog" aria-label="Floral Gate Opening invitation cover">
        {skipButton}
        {/* Ornamental floral garland arch */}
        <svg viewBox="0 0 400 220" className="absolute top-0 inset-x-0 w-full h-auto pointer-events-none" aria-hidden="true">
          <path d="M0 10 Q200 185 400 10" fill="none" stroke="#68765A" strokeWidth="6" strokeDasharray="8 6" />
          {[35, 75, 115, 155, 200, 245, 285, 325, 365].map((cx, i) => {
            const cy = 12 + Math.abs(Math.cos((i / 8) * Math.PI)) * 20;
            const fill = i % 2 === 0 ? '#E89B2D' : '#C94B5A';
            return (
              <g key={cx}>
                <circle cx={cx} cy={cy} r="14" fill={fill} opacity="0.92" />
                <circle cx={cx} cy={cy} r="7" fill={i % 2 === 0 ? '#F7D060' : '#F4A2AD'} />
              </g>
            );
          })}
        </svg>
        <div className="relative z-20 text-center px-6 py-8 max-w-sm mt-12">
          {/* Backdrop separates blessing & couple names from garland circles behind */}
          <div className="absolute inset-0 rounded-2xl bg-[#FDF6E9]/80 backdrop-blur-sm -z-1" />
          <p className="text-lg mb-1" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#520D20' }}>{content.hindiBlessing || 'श्री गणेशाय नमः'}</p>
          <p className="text-[10px] uppercase tracking-[0.26em] font-semibold mb-3" style={{ color: '#8A5A1E' }}>Floral Garland Welcome</p>
          <h2 className="text-3xl sm:text-4xl font-semibold mb-2" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#520D20' }}>{bride} <span style={{ color: '#C8A45D' }}>&amp;</span> {groom}</h2>
          <p className="text-xs mb-5" style={{ color: '#6E4C2E' }}>{project.wedding_date || ''} {project.venue_name ? `· ${project.venue_name}` : ''}</p>
          <button type="button" onClick={(e) => { e.stopPropagation(); onLift(); }} className="px-6 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-lg active:scale-95" style={{ backgroundColor: '#520D20', color: '#F8EBD5', border: '1.5px solid #C8A45D' }}>Enter the Celebration</button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'mandala-reveal' || gateStyle === 'lotus-bloom') {
    return (
      <div className={`${gatePos} flex ${previewAlign} justify-center overflow-hidden select-none`} style={{ background: 'radial-gradient(circle at center, #3A101E 0%, #1E0810 75%)' }} onClick={handleClick} role="dialog" aria-label="Mandala Reveal invitation cover">
        {skipButton}
        <svg viewBox="0 0 320 320" className="absolute w-[125%] max-w-[460px] h-auto pointer-events-none transition-transform duration-1000" style={{ transform: isLifted ? 'scale(1.8) rotate(45deg)' : 'scale(1) rotate(0deg)', opacity: isLifted ? 0 : 0.65 }} aria-hidden="true">
          {[140, 112, 84, 56].map((r, i) => (
            <circle key={r} cx="160" cy="160" r={r} fill="none" stroke="#C8A45D" strokeWidth={i % 2 === 0 ? '1.5' : '0.8'} strokeDasharray={i === 1 ? '6 5' : undefined} />
          ))}
          {Array.from({ length: 16 }, (_, i) => i * 22.5).map((deg) => (
            <path key={deg} d="M160 22 C172 58 172 78 160 98 C148 78 148 58 160 22 Z" fill="rgba(200,164,93,0.18)" stroke="#E8CFA0" strokeWidth="0.9" transform={`rotate(${deg} 160 160)`} />
          ))}
        </svg>
        <div className="relative z-20 text-center px-6 py-8 max-w-sm">
          <p className="text-lg mb-1" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#E8CFA0' }}>{content.hindiBlessing || 'श्री गणेशाय नमः'}</p>
          <div className="w-20 h-20 mx-auto my-3 rounded-full border-2 border-[#C8A45D] flex items-center justify-center bg-[#240B13]/85">
            <span className="text-lg font-bold text-[#E8CFA0]" style={{ fontFamily: `'${theme.headingFont}', serif` }}>{initials}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold mb-4" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#F8EBD5' }}>{bride} <span style={{ color: '#C8A45D' }}>&amp;</span> {groom}</h2>
          <button type="button" onClick={(e) => { e.stopPropagation(); onLift(); }} className="px-6 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-lg active:scale-95" style={{ background: 'linear-gradient(135deg, #E8CFA0, #C8A45D)', color: '#240B13' }}>Reveal Invitation</button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'soft-fade') {
    return (
      <div className={`${gatePos} flex ${previewAlign} justify-center overflow-hidden select-none transition-opacity duration-700`} style={{ background: 'radial-gradient(circle at 50% 45%, #FBF7F0 0%, #EFE4CF 100%)', opacity: isLifted ? 0 : 1 }} onClick={handleClick} role="dialog" aria-label="Soft Fade Opening invitation cover">
        {skipButton}
        <div className="relative z-20 text-center px-6 py-8 max-w-sm">
          <p className="text-lg mb-2" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#520D20' }}>{content.hindiBlessing || 'श्री गणेशाय नमः'}</p>
          <div className="w-16 h-px mx-auto bg-[#C8A45D] mb-4" />
          <h2 className="text-4xl font-semibold mb-2" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#520D20' }}>{bride} <span style={{ color: '#C8A45D' }}>&amp;</span> {groom}</h2>
          <p className="text-xs tracking-widest uppercase mb-6" style={{ color: '#7A5F3D' }}>{project.wedding_date || 'With Love & Blessings'}</p>
          <button type="button" onClick={(e) => { e.stopPropagation(); onLift(); }} className="px-6 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-sm active:scale-95" style={{ backgroundColor: '#520D20', color: '#F8EBD5' }}>Open Invitation</button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'royal-doors') {
    return (
      <div
        className={`${isPreview ? 'absolute inset-0 z-30' : 'fixed inset-0 z-50 rv-hero-vh'} rv-veil-intro rv-safe-bottom ${
          isLifted ? 'rv-veil-intro--lifted' : ''
        } flex ${previewAlign} justify-center overflow-hidden select-none`}
        onClick={handleClick}
        role="dialog"
        aria-label="Royal Palace Doors invitation cover"
      >
        {skipButton}
        {/* Left & Right Palace Doors */}
        <div
          className="rv-door-left absolute inset-y-0 left-0 w-1/2 border-r-2"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(197,160,89,0.08) 0px, rgba(197,160,89,0.08) 1px, transparent 1px, transparent 22px), linear-gradient(135deg, #0A3540 0%, #0F4C5C 65%, #146073 100%)',
            borderColor: '#C5A059',
          }}
        />
        <div
          className="rv-door-right absolute inset-y-0 right-0 w-1/2 border-l-2"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(197,160,89,0.08) 0px, rgba(197,160,89,0.08) 1px, transparent 1px, transparent 22px), linear-gradient(225deg, #0A3540 0%, #0F4C5C 65%, #146073 100%)',
            borderColor: '#C5A059',
          }}
        />
        <div className="relative z-20 text-center px-6 py-8 max-w-sm">
          <p className="text-lg mb-1" style={{ fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`, color: '#E8CFA0' }}>
            {content.hindiBlessing || 'श्री गणेशाय नमः'}
          </p>
          <p className="text-[10px] uppercase tracking-[0.26em] font-semibold mb-4" style={{ color: '#C5A059' }}>
            {bride} &amp; {groom} &mdash; Royal Wedding Invitation
          </p>
          <div
            className="w-24 h-24 mx-auto rounded-full flex items-center justify-center shadow-2xl mb-5 transition-transform duration-300 hover:scale-105"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #F7E49C, #C5A059 68%, #8E6B24 100%)',
              border: '3px solid #FBF7F0',
              boxShadow: '0 0 36px rgba(197, 160, 89, 0.45)',
            }}
          >
            <span className="text-xl font-bold tracking-wider" style={{ fontFamily: `'${theme.headingFont}', serif`, color: '#0A3540' }}>
              {initials}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold mb-2" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#FBF7F0' }}>
            {bride} <span style={{ color: '#C5A059' }}>&amp;</span> {groom}
          </h2>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLift();
            }}
            className="mt-5 px-6 py-3 min-h-[44px] rounded-full text-xs uppercase tracking-[0.2em] font-semibold shadow-lg transition-transform active:scale-95"
            style={{ backgroundColor: '#FBF7F0', color: '#0F4C5C', border: '1.5px solid #C5A059' }}
          >
            Open Palace Doors
          </button>
        </div>
      </div>
    );
  }

  if (gateStyle === 'wax-envelope') {
    return (
      <div
        className={`${isPreview ? 'absolute inset-0 z-30' : 'fixed inset-0 z-50 rv-hero-vh'} rv-veil-intro rv-safe-bottom ${
          isLifted ? 'rv-veil-intro--lifted' : ''
        } rv-wax-envelope-bg flex items-center justify-center overflow-hidden select-none rv-opening-gate-overlay`}
        style={{ background: '#FBF7F0' }}
        onClick={handleClick}
        role="dialog"
        aria-label="Wax Seal Envelope invitation cover"
      >
        {skipButton}
        <div
          className="rv-env-top absolute inset-x-0 top-0 h-1/2 border-b-2"
          style={{ background: 'linear-gradient(180deg, #FBF7F0 0%, #EFE5D3 100%)', borderColor: '#C5A059' }}
        />
        <div
          className="rv-env-bottom absolute inset-x-0 bottom-0 h-1/2 border-t-2"
          style={{ background: 'linear-gradient(0deg, #FBF7F0 0%, #EFE5D3 100%)', borderColor: '#C5A059' }}
        />
        <div className="relative z-20 text-center px-4 sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.26em] font-semibold mb-3" style={{ color: '#0F4C5C' }}>
            {bride} &amp; {groom} &mdash; You Are Cordially Invited
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLift();
            }}
            className="w-24 h-24 mx-auto rounded-full flex items-center justify-center shadow-2xl transition-transform hover:scale-105 active:scale-95"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #B91C1C, #7F1D1D 70%, #450A0A 100%)',
              border: '3px solid #E8CFA0',
            }}
            aria-label="Break wax seal to open"
          >
            <span className="text-lg font-bold tracking-wider" style={{ fontFamily: `'${theme.headingFont}', serif`, color: '#FBF7F0' }}>
              {initials}
            </span>
          </button>
          <h2 className="mt-4 text-3xl font-semibold" style={{ fontFamily: `'${theme.headingFont}', serif`, color: '#0F4C5C' }}>
            {bride} &amp; {groom}
          </h2>
          <p className="mt-2 text-xs uppercase tracking-widest opacity-75" style={{ color: '#0F4C5C' }}>
            Tap wax seal to open
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${isPreview ? 'absolute inset-0 z-30' : 'fixed inset-0 z-50 rv-hero-vh'} rv-veil-intro rv-safe-bottom ${
        isLifted ? 'rv-veil-intro--lifted' : ''
      } flex flex-col items-center justify-between overflow-hidden select-none`}
      style={{
        background: 'linear-gradient(180deg, #FBF7F0 0%, #E6F0F2 48%, #0F4C5C 100%)',
      }}
      onClick={handleClick}
      role="dialog"
      aria-label="Wedding invitation cover"
    >
      {/* Sheer translucent pleated peacock-teal fabric veil */}
      <div
        className="absolute inset-0 rv-veil-pleats pointer-events-none"
        style={{
          borderBottom: '4px solid #C5A059',
          boxShadow: 'inset 0 -18px 40px rgba(197, 160, 89, 0.25)',
        }}
      />

      {/* Outer antique gold frame - ensure visibility on hero section */}
      <div
        className="relative z-20 w-full h-full flex flex-col items-center justify-between p-5 sm:p-8"
        style={{
          border: '2px solid rgba(197, 160, 89, 0.7)',
          margin: '10px',
          width: 'calc(100% - 20px)',
          height: 'calc(100% - 20px)',
          borderRadius: '20px',
        }}
      >
        {/* Top regional blessing & couple header */}
        <div className="text-center pt-4 sm:pt-6 space-y-2 max-w-md">
          <p
            className="text-base sm:text-lg font-medium tracking-wide"
            style={{
              fontFamily: `'${theme.blessingFont || 'Tiro Devanagari Hindi'}', serif`,
              color: '#FBF7F0',
              textShadow: '0 1px 8px rgba(10,53,64,0.45)',
            }}
          >
            {content.hindiBlessing || 'श्री गणेशाय नमः'}
          </p>
          <p className="text-[11px] uppercase tracking-[0.26em] font-semibold" style={{ color: '#E8CFA0' }}>
            {bride} &amp; {groom} &mdash; Royal Wedding Invitation
          </p>
          <h2
            className="text-4xl sm:text-5xl font-semibold leading-tight"
            style={{
              fontFamily: `'${theme.headingFont}', Georgia, serif`,
              color: '#FBF7F0',
              textShadow: '0 2px 14px rgba(10,53,64,0.55)',
            }}
          >
            {bride} <span style={{ color: '#C5A059' }}>&amp;</span> {groom}
          </h2>
          <p className="text-xs sm:text-sm tracking-wider" style={{ color: '#E6F0F2' }}>
            {project.wedding_date || 'Date TBD'} · {project.venue_name || 'Udaipur, Rajasthan'}
          </p>
        </div>

        {/* Center horizontal peacock-teal satin ribbon bow + antique gold wax seal + draped ivory pearls */}
        <div className="relative w-full max-w-md flex flex-col items-center my-4">
          {/* Horizontal satin ribbon */}
          <div
            className="w-full h-9 sm:h-11 rounded-full flex items-center justify-center relative shadow-lg"
            style={{
              background: 'linear-gradient(180deg, #146073 0%, #0F4C5C 55%, #0A3540 100%)',
              borderTop: '1px solid #C5A059',
              borderBottom: '1px solid #C5A059',
            }}
          >
            {/* Satin bow loops */}
            <div
              className="w-10 h-10 -mr-2 rounded-full border"
              style={{ backgroundColor: '#0F4C5C', borderColor: '#C5A059', transform: 'rotate(-16deg)' }}
            />
            {/* Antique gold monogram wax seal */}
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center shadow-xl z-20 transition-transform duration-300 hover:scale-105"
              style={{
                background: 'radial-gradient(circle at 30% 30%, #E8CFA0, #C5A059 68%, #9A7732 100%)',
                border: '2px solid #FBF7F0',
                boxShadow: '0 8px 24px rgba(10, 53, 64, 0.5)',
              }}
            >
              <span
                className="text-base sm:text-lg font-bold tracking-wider"
                style={{ fontFamily: `'${theme.headingFont}', serif`, color: '#0A3540' }}
              >
                {initials}
              </span>
            </div>
            <div
              className="w-10 h-10 -ml-2 rounded-full border"
              style={{ backgroundColor: '#0F4C5C', borderColor: '#C5A059', transform: 'rotate(16deg)' }}
            />
          </div>

          {/* Draped ivory pearl strings SVG */}
          <svg
            viewBox="0 0 320 68"
            className="w-64 sm:w-72 -mt-2 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M20,6 Q90,54 160,18 Q230,54 300,6"
              fill="none"
              stroke="#FBF7F0"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="1 9"
            />
            <path
              d="M44,10 Q160,64 276,10"
              fill="none"
              stroke="#E8CFA0"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="1 10"
            />
          </svg>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLift();
            }}
            className="mt-1 px-5 py-2 rounded-full text-xs uppercase tracking-[0.22em] font-semibold shadow-md transition-transform hover:scale-105"
            style={{
              backgroundColor: 'rgba(251, 247, 240, 0.94)',
              color: '#0F4C5C',
              border: '1px solid #C5A059',
            }}
          >
            Pull the pearls to open
          </button>
        </div>

        {/* Bottom row: Skip opening pill */}
        <div className="w-full flex items-center justify-end pb-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLift();
            }}
            className="px-4 py-1.5 rounded-full text-xs font-medium shadow-md transition-colors"
            style={{
              backgroundColor: 'rgba(15, 76, 92, 0.88)',
              color: '#FBF7F0',
              border: '1px solid #C5A059',
            }}
          >
            Skip opening
          </button>
        </div>
      </div>
    </div>
  );
}

export function RibbonDivider() {
  return (
    <div className="w-full flex flex-col items-center justify-center py-2 select-none" style={{ margin: '16px auto', display: 'flex', justifyContent: 'center', width: '100%' }} aria-hidden="true">
      {/* Vertical peacock-teal satin ribbon bookmark */}
      <div
        className="w-3 h-7 rounded-t-sm"
        style={{
          background: 'linear-gradient(90deg, #0A3540 0%, #0F4C5C 50%, #0A3540 100%)',
          borderLeft: '1px solid #C5A059',
          borderRight: '1px solid #C5A059',
        }}
      />
      {/* Antique gold wax seal */}
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center -my-1.5 z-10 shadow-sm"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #E8CFA0, #C5A059 75%)',
          border: '1.5px solid #FBF7F0',
        }}
      >
        <span className="text-[10px]" style={{ color: '#0A3540' }}>✦</span>
      </div>
      {/* Hanging pearl / gold lantern charm */}
      <div className="w-px h-2.5" style={{ backgroundColor: '#C5A059' }} />
      <div
        className="w-2.5 h-2.5 rounded-full shadow-sm"
        style={{ backgroundColor: '#FBF7F0', border: '1.5px solid #C5A059' }}
      />
    </div>
  );
}

import type { AmbientParticlesStyle } from '@/types';

export function FloatingPetals({
  enabled = true,
  variant = 'gold-sparkles',
}: {
  enabled?: boolean;
  variant?: AmbientParticlesStyle;
}) {
  if (!enabled || variant === 'off') return null;
  const paletteMap: Record<AmbientParticlesStyle, string[]> = {
    'gold-sparkles': ['#C5A059', '#E8CFA0', '#D4AF37'],
    'marigold-petals': ['#f58220', '#fbbf24', '#ea580c'],
    'rose-petals': ['#e11d48', '#fb7185', '#fda4af'],
    'jasmine-blossoms': ['#FAF6EE', '#FEF3C7', '#E2E8F0'],
    'royal-confetti': ['#286fd1', '#f58220', '#d4af37'],
    'lotus-petals': ['#e0f2f1', '#80cbc4', '#4db6ac'],
    'peacock-feathers': ['#006064', '#00acc1', '#4dd0e1'],
    'diya-lights': ['#ffd600', '#ffea00', '#ffd54f'],
    'henna-dots': ['#4e342e', '#6d4c41', '#8d6e63'],
    'mandala-sparkles': ['#6a1b9a', '#ab47bc', '#ce93d8'],
    'elephant-dust': ['#6d4c41', '#8d6e63', '#a1887f'],
    'rangoli-dust': ['#ff7043', '#ff8a65', '#ffab91'],
    'silk-threads': ['#f5f5f5', '#eeeeee', '#e0e0e0'],
    'monsoon-drops': ['#4fc3f7', '#29b6f6', '#039be5'],
    'off': [],
  };
  const colors = paletteMap[variant] || paletteMap['gold-sparkles'];
  const isSparkle = variant === 'gold-sparkles' || variant === 'mandala-sparkles' || variant === 'jasmine-blossoms';
  const isConfetti = variant === 'royal-confetti' || variant === 'diya-lights';
  const isLeaf = variant === 'peacock-feathers';
  const petals = [
    { left: '7%', dur: '5.8s', delay: '0s', color: colors[0] },
    { left: '19%', dur: '7.1s', delay: '0.8s', color: colors[1] },
    { left: '34%', dur: '6.4s', delay: '0.3s', color: colors[2] },
    { left: '51%', dur: '7.6s', delay: '1.2s', color: colors[0] },
    { left: '67%', dur: '6.2s', delay: '0.5s', color: colors[1] },
    { left: '81%', dur: '7.4s', delay: '1.5s', color: colors[2] },
    { left: '92%', dur: '6.0s', delay: '0.9s', color: colors[0] },
  ];
  return (
    <div className="absolute inset-x-0 top-0 h-56 overflow-hidden pointer-events-none z-1" aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className={`rv-petal absolute top-0 block opacity-0 ${
            isSparkle ? 'w-2.5 h-2.5 rounded-full' :
            isConfetti ? 'w-2.5 h-3.5 rounded-sm' :
            isLeaf ? 'w-2.5 h-4 rounded-l-full' :
            'w-3 h-4'
          }`}
          style={
            {
              left: p.left,
              backgroundColor: p.color,
              borderRadius: isSparkle ? '9999px' : isConfetti ? '2px' : isLeaf ? '100% 0 100% 0' : '60% 40% 70% 30%',
              boxShadow: isSparkle ? `0 0 8px ${p.color}` : undefined,
              '--petal-dur': p.dur,
              '--petal-delay': p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function SaveTheDateCalendarCard({
  project,
  theme,
}: {
  project: Project;
  theme: WebsiteThemeConfig;
}) {
  const rawDate = project.wedding_date || '2027-02-14';
  const parsed = new Date(`${rawDate}T00:00:00`);
  const validDate = Number.isNaN(parsed.getTime()) ? new Date(2027, 1, 14) : parsed;
  const year = validDate.getFullYear();
  const month = validDate.getMonth();
  const weddingDay = validDate.getDate();

  const monthName = validDate.toLocaleString('en-US', { month: 'long' });
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handleDownloadIcs = () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${year}${pad(month + 1)}${pad(weddingDay)}`;
    const [hh = '18', mm = '30'] = (project.wedding_time || '18:30').split(':');
    const dtStart = `${dateCompact}T${pad(Number(hh) || 18)}${pad(Number(mm) || 30)}00`;
    const dtEnd = `${dateCompact}T233000`;
    const bride = project.bride_name || 'Bride';
    const groom = project.groom_name || 'Groom';
    const venue = `${project.venue_name || 'Wedding Venue'}${
      project.venue_address ? `, ${project.venue_address}` : ''
    }`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RoyalVows Studio//Wedding Invitation//EN',
      'BEGIN:VEVENT',
      `UID:royalvows-${project.id || 'invite'}@royalvows.studio`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${bride} & ${groom} Wedding Celebration`,
      `LOCATION:${venue}`,
      `DESCRIPTION:Together with their families, ${bride} and ${groom} invite you to celebrate their wedding.`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bride}-${groom}-wedding.ics`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="max-w-xs mx-auto mt-8 pt-7 pb-6 px-6 shadow-md relative text-center"
      style={{
        backgroundColor: '#FBF7F0',
        border: '1.5px solid #C5A059',
        borderRadius: '140px 140px 20px 20px',
      }}
    >
      {/* Antique gold wax seal crown */}
      <div
        className="w-11 h-11 rounded-full mx-auto -mt-12 mb-3 flex items-center justify-center shadow-md"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #E8CFA0, #C5A059 75%)',
          border: '2px solid #FBF7F0',
        }}
      >
        <Sparkles className="w-4 h-4" style={{ color: '#0F4C5C' }} />
      </div>

      <p className="text-[10px] uppercase tracking-[0.24em] font-semibold" style={{ color: '#0F4C5C' }}>
        Save the Date
      </p>
      <h3
        className="text-xl font-semibold mt-0.5 mb-3"
        style={{ fontFamily: `'${theme.headingFont}', Georgia, serif`, color: '#0F4C5C' }}
      >
        {monthName} {year}
      </h3>

      <div className="grid grid-cols-7 gap-1 text-[10px] font-semibold mb-1.5" style={{ color: '#C5A059' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <span key={idx}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs">
        {cells.map((day, idx) => {
          const isWedding = day === weddingDay;
          return (
            <div
              key={idx}
              className="h-7 flex items-center justify-center relative"
              style={{
                color: isWedding ? '#0F4C5C' : '#291711',
                fontWeight: isWedding ? 700 : 400,
              }}
            >
              {isWedding && (
                <svg
                  viewBox="0 0 32 32"
                  className="absolute inset-0 w-7 h-7 m-auto pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M16 27s-10-6.2-10-13.2C6 9.8 9.2 7 12.4 7c2 0 3.1 1 3.6 2 .5-1 1.6-2 3.6-2C22.8 7 26 9.8 26 13.8 26 20.8 16 27 16 27z"
                    fill="rgba(197, 160, 89, 0.22)"
                    stroke="#0F4C5C"
                    strokeWidth="1.6"
                  />
                </svg>
              )}
              <span className="relative z-10">{day ?? ''}</span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDownloadIcs();
        }}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-transform hover:scale-105"
        style={{
          backgroundColor: '#0F4C5C',
          color: '#FBF7F0',
          border: '1px solid #C5A059',
        }}
      >
        <CalendarPlus className="w-3.5 h-3.5" style={{ color: '#C5A059' }} />
        Add to calendar
      </button>
    </div>
  );
}

export function FloatingCornerControls({
  hasMusic,
  isPlaying,
  onToggleMusic,
  sections,
  isPreview = false,
  onJumpToSection,
}: {
  hasMusic: boolean;
  isPlaying: boolean;
  onToggleMusic: () => void;
  sections: { id: WebsiteSectionId; label: string }[];
  isPreview?: boolean;
  onJumpToSection: (id: WebsiteSectionId) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const posClass = isPreview ? 'sticky bottom-3' : 'fixed bottom-4 inset-x-4';

  return (
    <div className={`${posClass} z-20 pointer-events-none flex items-end justify-between px-3 pb-2`}>
      {/* Bottom-left: Music Play/Mute toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMusic();
        }}
        aria-label={isPlaying ? 'Mute background music' : 'Play background music'}
        title={
          hasMusic
            ? isPlaying
              ? 'Mute background music'
              : 'Play background music'
            : 'Add a music URL in Music & Media tab'
        }
        className={`pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${
          isPlaying ? 'animate-pulse' : ''
        }`}
        style={{
          backgroundColor: '#0F4C5C',
          color: '#C5A059',
          border: '1.5px solid #C5A059',
        }}
      >
        {isPlaying ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      </button>

      {/* Bottom-right: Quick Section Menu drawer */}
      <div className="relative pointer-events-auto">
        {menuOpen && (
          <div
            className="absolute bottom-12 right-0 w-52 rounded-2xl shadow-xl p-2 space-y-1"
            style={{
              backgroundColor: '#FBF7F0',
              border: '1.5px solid #C5A059',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold" style={{ color: '#0F4C5C' }}>
              Jump to Section
            </p>
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onJumpToSection(s.id);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-[#E6F0F2]"
                style={{ color: '#0F4C5C' }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          aria-label="Toggle section menu"
          title="Section menu"
          className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105"
          style={{
            backgroundColor: '#0F4C5C',
            color: '#C5A059',
            border: '1.5px solid #C5A059',
          }}
        >
          {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export function getSectionBackgroundStyle(
  section: WebsiteSectionMeta,
  fallbackBg: string
): React.CSSProperties {
  const bg = section.background?.trim();
  if (!bg) return { background: fallbackBg };
  if (bg.startsWith('url(')) {
    return {
      backgroundImage: bg,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }
  if (bg.startsWith('/') || bg.startsWith('http') || bg.startsWith('data:image')) {
    return {
      backgroundImage: `url('${bg}')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }
  return { background: bg };
}

/** Lightweight HTML sanitizer to strip scripts, iframes, and inline event handlers */
export function sanitizeCustomHtml(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|applet|form)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(['"])\s*javascript:[^'"]*\1/gi, 'href="#"');
}

/** Scope custom CSS rules to a specific section selector when not already using @rules */
export function scopeSectionCss(sectionId: string, css: string): string {
  const trimmed = css.trim();
  if (!trimmed) return '';
  const scope = `[data-rv-section="${sectionId}"]`;
  if (trimmed.includes(scope)) return trimmed;
  // Simple declaration-only or selector block handling
  if (!trimmed.includes('{')) {
    return `${scope} { ${trimmed} }`;
  }
  return trimmed.replace(/(^|\})\s*([^{}@]+)\{/g, (match, brace, selector) => {
    const sel = String(selector).trim();
    if (!sel || sel.startsWith('@') || sel === 'from' || sel === 'to' || /^\d+%$/.test(sel)) {
      return match;
    }
    const scoped = sel
      .split(',')
      .map((s) => {
        const part = s.trim();
        if (!part) return part;
        if (part.includes(scope)) return part;
        return part.startsWith(':') || part === '&' ? `${scope}${part === '&' ? '' : part}` : `${scope} ${part}`;
      })
      .join(', ');
    return `${brace} ${scoped} {`;
  });
}

export function CustomThemeSection({
  section,
  theme,
  padClass,
  isSelected,
  onSelect,
}: {
  section: WebsiteSectionMeta;
  theme: WebsiteThemeConfig;
  padClass: string;
  isSelected?: boolean;
  onSelect?: () => void;
}) {
  const secPad =
    section.padding === 'compact' ? 'py-8' : section.padding === 'spacious' ? 'py-16 sm:py-20' : padClass;
  const alignClass =
    section.contentAlign === 'left'
      ? 'text-left'
      : section.contentAlign === 'right'
        ? 'text-right'
        : 'text-center';
  const layoutClass =
    section.layoutMode === 'horizontal'
      ? 'flex flex-col sm:flex-row items-center gap-6'
      : section.layoutMode === 'grid'
        ? 'grid grid-cols-1 sm:grid-cols-2 gap-6 items-center'
        : '';
  const secBorder =
    section.borderStyle === 'gold-double'
      ? 'border-y-4 border-double'
      : section.borderStyle === 'subtle'
        ? 'border-y'
        : '';
  const headingStyle = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const isUdaipur = theme.templateId === 'udaipur-blue-city';
  const fallbackBg = isUdaipur ? '#faf6ef' : theme.backgroundColor;
  const accentPrimary = isUdaipur ? '#286fd1' : theme.primaryColor;
  const accentBorder = isUdaipur ? '#d4af37' : theme.secondaryColor;
  const textColor = section.textColor || (isUdaipur ? '#0f1c30' : theme.textColor || '#291711');
  const bgStyle = getSectionBackgroundStyle(section, fallbackBg);
  const kind = section.componentKind || 'card';
  const isDarkBg = Boolean(
    section.textColor === '#faf6ef' ||
    section.textColor === '#FAF6EF' ||
    section.textColor === '#f7f4ec'
  );

  return (
    <section
      data-rv-section={section.id}
      onClick={(e) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect();
      }}
      className={`relative rv-reveal ${secPad} ${secBorder} px-6 ${alignClass} ${
        onSelect
          ? `cursor-pointer transition-all ${
              isSelected
                ? 'ring-2 ring-inset ring-antique-gold-950 shadow-inner'
                : 'hover:ring-1 hover:ring-inset hover:ring-antique-gold-950/40'
            }`
          : ''
      }`}
      style={{
        ...bgStyle,
        color: textColor,
        borderColor: accentBorder,
      }}
    >
      {(section.overlayOpacity ?? 0) > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: `rgba(10, 14, 24, ${section.overlayOpacity})` }}
        />
      )}
      {section.customCss?.trim() && (
        <style>{scopeSectionCss(section.id, section.customCss)}</style>
      )}
      {section.customHtml?.trim() ? (
        <div
          className="relative z-10 w-full max-w-4xl mx-auto"
          dangerouslySetInnerHTML={{ __html: sanitizeCustomHtml(section.customHtml) }}
        />
      ) : kind === 'divider' ? (
        <div className="relative z-10 max-w-xl mx-auto py-4 space-y-2">
          <div className="flex items-center justify-center gap-3">
            <span className="h-px flex-1" style={{ backgroundColor: accentBorder }} />
            <span data-rv-drag={`${section.id}-subtitle`} className="text-xs uppercase tracking-[0.26em] font-semibold" style={{ color: accentPrimary }}>
              {section.subtitle || '✦'}
            </span>
            <span className="h-px flex-1" style={{ backgroundColor: accentBorder }} />
          </div>
          <h2 data-rv-drag={`${section.id}-title`} className="text-2xl font-semibold italic" style={{ ...headingStyle, color: textColor }}>
            {section.label}
          </h2>
          {section.body && (
            <p data-rv-drag={`${section.id}-body`} className="text-xs opacity-80">
              {section.body}
            </p>
          )}
        </div>
      ) : (
        <div
          className={`relative z-10 max-w-2xl mx-auto p-8 rounded-2xl border shadow-sm ${
            kind === 'highlight' || isDarkBg ? 'bg-black/25 backdrop-blur-sm' : 'bg-white/92'
          } ${kind === 'timeline' ? 'border-l-4 text-left' : ''} ${layoutClass}`}
          style={{ borderColor: accentBorder }}
        >
          {section.badgeText && (
            <span
              data-rv-drag={`${section.id}-badge`}
              className="inline-block mb-3 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{
                backgroundColor: isDarkBg ? 'rgba(212,175,55,0.22)' : `${accentPrimary}18`,
                color: isDarkBg ? '#f7e5b0' : accentPrimary,
              }}
            >
              {section.badgeText}
            </span>
          )}
          {section.subtitle && (
            <p
              data-rv-drag={`${section.id}-subtitle`}
              className="text-xs uppercase tracking-[0.22em] font-semibold mb-1"
              style={{ color: isDarkBg ? '#f7e5b0' : accentPrimary }}
            >
              {section.subtitle}
            </p>
          )}
          <h2
            data-rv-drag={`${section.id}-title`}
            className={`text-3xl font-semibold mb-4 ${kind === 'quote' ? 'italic' : ''}`}
            style={{ ...headingStyle, color: isDarkBg ? '#faf6ef' : accentPrimary }}
          >
            {section.label}
          </h2>
          {section.imageUrl && (
            <img
              data-rv-drag={`${section.id}-image`}
              src={section.imageUrl}
              alt={section.label}
              className="w-full max-w-md mx-auto h-56 object-cover rounded-xl mb-5 border"
              style={{ borderColor: accentBorder }}
            />
          )}
          {section.body && (
            <p
              data-rv-drag={`${section.id}-body`}
              className={`leading-relaxed opacity-90 mb-4 ${kind === 'quote' ? 'text-base sm:text-lg italic' : 'text-sm'}`}
            >
              {section.body}
            </p>
          )}
          {section.ctaLabel && section.ctaUrl && (
            <a
              data-rv-drag={`${section.id}-cta`}
              href={section.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold text-white shadow-md"
              style={{ backgroundColor: accentPrimary }}
            >
              {section.ctaLabel}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
