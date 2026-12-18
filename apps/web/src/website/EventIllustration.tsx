interface EventStyle {
  accent: string;
  bgTint: string;
  kind: 'haldi' | 'mehendi' | 'sangeet' | 'wedding' | 'reception';
}

export function getEventStyle(name: string): EventStyle {
  const lower = (name || '').toLowerCase();
  if (lower.includes('haldi')) {
    return { accent: '#D97706', bgTint: '#FEF3C7', kind: 'haldi' };
  }
  if (lower.includes('mehendi') || lower.includes('mehndi')) {
    return { accent: '#2E5E4E', bgTint: '#E6F0EC', kind: 'mehendi' };
  }
  if (lower.includes('sangeet') || lower.includes('music')) {
    return { accent: '#0F4C5C', bgTint: '#E6F0F2', kind: 'sangeet' };
  }
  if (lower.includes('reception') || lower.includes('dinner')) {
    return { accent: '#475569', bgTint: '#F1F5F9', kind: 'reception' };
  }
  return { accent: '#0F4C5C', bgTint: '#FBF7F0', kind: 'wedding' };
}

export function EventIllustration({ name }: { name: string }) {
  const { accent, bgTint, kind } = getEventStyle(name);

  return (
    <div
      className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border shadow-sm"
      style={{ backgroundColor: bgTint, borderColor: '#C5A059' }}
      aria-hidden="true"
    >
      {kind === 'haldi' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <path d="M10 26C10 34 16 39 24 39C32 39 38 34 38 26H10Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
          <path d="M14 26C16 20 20 18 24 18C28 18 32 20 34 26" fill="#F59E0B" fillOpacity="0.45" stroke={accent} strokeWidth="1.8" />
          <circle cx="18" cy="13" r="3" fill="#F59E0B" />
          <circle cx="24" cy="10" r="3.5" fill={accent} />
          <circle cx="30" cy="13" r="3" fill="#F59E0B" />
        </svg>
      )}

      {kind === 'mehendi' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <path
            d="M24 8C17 14 14 22 16 31C18 37 24 40 24 40C24 40 30 37 32 31C34 22 31 14 24 8Z"
            fill={accent}
            fillOpacity="0.16"
            stroke={accent}
            strokeWidth="2"
          />
          <path d="M24 12V36M19 22L24 26L29 22M18 29L24 33L30 29" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="16" r="2" fill="#C5A059" />
        </svg>
      )}

      {kind === 'sangeet' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <ellipse cx="24" cy="28" rx="13" ry="8" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="2" />
          <path d="M15 22L18 34M24 20V36M33 22L30 34" stroke="#C5A059" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 14V8L28 6V12" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="14" r="2" fill={accent} />
          <circle cx="26" cy="12" r="2" fill={accent} />
        </svg>
      )}

      {kind === 'wedding' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <path d="M10 18L24 8L38 18" stroke="#C5A059" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 18V38M34 18V38M8 38H40" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 22C21 26 21 31 24 34C27 31 27 26 24 22Z" fill="#C5A059" fillOpacity="0.5" stroke={accent} strokeWidth="1.6" />
          <circle cx="24" cy="14" r="2.2" fill="#C5A059" />
        </svg>
      )}

      {kind === 'reception' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <path d="M15 12H22L20 22C19.5 24 17.5 25 16.5 25C15.5 25 14 23.5 14 21L15 12Z" fill="#C5A059" fillOpacity="0.28" stroke={accent} strokeWidth="1.8" />
          <path d="M27 12H34L33 21C33 23.5 31.5 25 30.5 25C29.5 25 27.5 24 27 22L27 12Z" fill="#C5A059" fillOpacity="0.28" stroke={accent} strokeWidth="1.8" />
          <path d="M17 25V36M13 36H21M30 25V36M26 36H34" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M24 7L25 10L28 11L25 12L24 15L23 12L20 11L23 10L24 7Z" fill="#C5A059" />
        </svg>
      )}
    </div>
  );
}
