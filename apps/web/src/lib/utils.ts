import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  if (!dateString || dateString === '1970-01-01' || dateString === '0000-00-00') {
    return 'Date TBD';
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return 'Date TBD';
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatTime(timeString: string): string {
  if (!timeString) return 'Time TBD';
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours, 10);
  if (isNaN(hour)) return 'Time TBD';
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function getFileExtension(filename: string): string {
  return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2).toLowerCase();
}

export function isValidImageFile(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  return validTypes.includes(file.type) && file.size <= maxSize;
}

export function isValidAudioFile(file: File): boolean {
  const validTypes = ['audio/mpeg', 'audio/wav', 'audio/mp3'];
  const maxSize = 50 * 1024 * 1024; // 50MB
  return validTypes.includes(file.type) && file.size <= maxSize;
}

export function createObjectUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function revokeObjectUrl(url: string): void {
  URL.revokeObjectURL(url);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length)}...`;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft: 'bg-champagne-100 text-champagne-700',
    ready: 'bg-emerald-100 text-emerald-700',
    rendering: 'bg-antique-gold-100 text-antique-gold-700 animate-pulse',
    completed: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-700',
    queued: 'bg-rv-primary-tint text-rv-primary-burgundy',
    preparing: 'bg-rv-primary-tint text-rv-primary-burgundy animate-pulse',
    encoding: 'bg-rv-gold-tint text-rv-antique-gold/80',
  };
  return colors[status] || 'bg-gray-100 text-gray-700';
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: 'Draft',
    ready: 'Ready',
    rendering: 'Rendering',
    completed: 'Completed',
    failed: 'Failed',
    queued: 'Queued',
    preparing: 'Preparing',
    encoding: 'Encoding',
  };
  return labels[status] || status;
}

/**
 * Returns a high-contrast text color (#1a1a1a or #ffffff) for the given hex
 * background color, based on relative luminance (ITU-R BT.601).
 */
export function getReadableTextColor(hex: string): string {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1a1a1a' : '#ffffff';
}

export function isValidDate(dateString: string): boolean {
  if (!dateString) return false;
  const date = new Date(dateString);
  return !isNaN(date.getTime()) && dateString !== '1970-01-01' && dateString !== '0000-00-00';
}