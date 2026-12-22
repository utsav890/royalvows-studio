/**
 * Calendar utility helpers for Google Calendar links and .ics file generation
 * Used in both Studio React components and exported standalone HTML/ZIP
 */

import type { WebsiteEventItem } from '@/types';

/**
 * Format a date/time string to Google Calendar format (YYYYMMDDTHHMMSS)
 * Falls back to all-day format (YYYYMMDD) if time is invalid
 */
export function formatGoogleCalDate(dateStr: string, timeStr?: string): string {
  try {
    const date = new Date(`${dateStr}T${timeStr || '00:00'}:00`);
    if (isNaN(date.getTime())) {
      // Fallback to all-day
      const d = new Date(`${dateStr}T00:00:00`);
      if (isNaN(d.getTime())) return '';
      return d.toISOString().slice(0, 10).replace(/-/g, '');
    }
    return date.toISOString().replace(/[-:]/g, '').split('.')[0];
  } catch {
    return '';
  }
}

/**
 * Calculate end time: defaults to 2 hours after start if no end time provided
 */
export function formatGoogleCalEndDate(dateStr: string, timeStr?: string): string {
  try {
    const date = new Date(`${dateStr}T${timeStr || '00:00'}:00`);
    if (isNaN(date.getTime())) {
      const d = new Date(`${dateStr}T00:00:00`);
      if (isNaN(d.getTime())) return '';
      return d.toISOString().slice(0, 10).replace(/-/g, '');
    }
    const end = new Date(date.getTime() + 2 * 60 * 60 * 1000); // +2 hours
    return end.toISOString().replace(/[-:]/g, '').split('.')[0];
  } catch {
    return '';
  }
}

/**
 * Escape text for .ics fields (RFC 5545)
 * Escapes: \, ; , and newlines
 */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

/**
 * Generate a simple slug for filename
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 50);
}

/**
 * Build Google Calendar URL for an event
 */
export function buildGoogleCalendarUrl(
  event: WebsiteEventItem,
  coupleNames: string
): string {
  const start = formatGoogleCalDate(event.date, event.time);
  const end = formatGoogleCalEndDate(event.date, event.time);

  if (!start) return '';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${escapeIcsText(event.name)} – ${escapeIcsText(coupleNames)}`,
    dates: `${start}/${end}`,
    location: escapeIcsText(event.venue || ''),
    details: escapeIcsText([
      event.description,
      event.venue ? `\nVenue: ${event.venue}` : '',
      event.date ? `\nDate: ${event.date} at ${event.time || 'TBD'}` : '',
    ].filter(Boolean).join('\n')),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generate .ics file content for an event
 */
export function generateIcsContent(
  event: WebsiteEventItem,
  coupleNames: string
): string {
  const start = formatGoogleCalDate(event.date, event.time);
  const end = formatGoogleCalEndDate(event.date, event.time);
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
  const uid = `${slugify(event.name)}-${Date.now()}@royalvows.studio`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RoyalVows Studio//Wedding Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    start ? `DTSTART:${start}` : '',
    end ? `DTEND:${end}` : '',
    `SUMMARY:${escapeIcsText(event.name)} – ${escapeIcsText(coupleNames)}`,
    event.venue ? `LOCATION:${escapeIcsText(event.venue)}` : '',
    `DESCRIPTION:${escapeIcsText([
      event.description,
      event.venue ? `Venue: ${event.venue}` : '',
      event.date ? `Date: ${event.date} at ${event.time || 'TBD'}` : '',
      `Added via RoyalVows Studio`,
    ].filter(Boolean).join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return lines.join('\r\n');
}

/**
 * Trigger .ics file download in browser
 */
export function downloadEventIcs(
  event: WebsiteEventItem,
  coupleNames: string
): void {
  const icsContent = generateIcsContent(event, coupleNames);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(event.name)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Get couple names string from project data
 */
export function getCoupleNames(
  groomName?: string,
  brideName?: string
): string {
  const groom = groomName?.trim() || 'Groom';
  const bride = brideName?.trim() || 'Bride';
  return `${groom} & ${bride}`;
}

/**
 * Vanilla JS version for exported HTML (no React dependencies)
 * This string can be inlined in exported HTML
 */
export const calendarLinksVanillaJS = `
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
  window.RoyalVowsCalendar = {
    buildGoogleCalendarUrl: function(event, coupleNames) {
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
    },
    downloadEventIcs: function(event, coupleNames) {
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
    }
  };

  // Standalone vanilla functions for exported HTML (direct global access)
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
`;