import { HomeworkItem, PortalData } from '../types/portal';
import { createSeedData } from '../data/seedData';

const STORAGE_KEY = 'muallim_defteri_portal_v1';
const LAST_QUOTE_KEY = 'muallim_defteri_last_quote_id';
const ADMIN_SESSION_KEY = 'muallim_defteri_admin_session';

export function loadPortalData(): PortalData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedData();
    }
    const parsed = JSON.parse(raw) as Partial<PortalData>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) {
      return createSeedData();
    }
    const seed = createSeedData();
    return {
      ...seed,
      ...parsed,
      students: parsed.students ?? seed.students,
      weeklyTracking: parsed.weeklyTracking ?? seed.weeklyTracking,
      homeworks: Array.isArray(parsed.homeworks) ? parsed.homeworks : seed.homeworks,
      games: Array.isArray(parsed.games) ? parsed.games : seed.games,
      lessonPlans: Array.isArray(parsed.lessonPlans) ? parsed.lessonPlans : seed.lessonPlans,
      resources: Array.isArray(parsed.resources) ? parsed.resources : seed.resources,
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : seed.announcements,
      customQuotes: Array.isArray(parsed.customQuotes) ? parsed.customQuotes : [],
    };
  } catch {
    return createSeedData();
  }
}

export function savePortalData(data: PortalData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Tarayıcı depolama alanı dolu. Büyük ekli dosyaları kaldırıp tekrar deneyin.',
    };
  }
}

export function loadAdminSession(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminSession(isAdmin: boolean): void {
  try {
    if (isAdmin) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage restriction errors in private iframes
  }
}

export function getLastQuoteId(): string | null {
  try {
    return localStorage.getItem(LAST_QUOTE_KEY);
  } catch {
    return null;
  }
}

export function saveLastQuoteId(id: string): void {
  try {
    localStorage.setItem(LAST_QUOTE_KEY, id);
  } catch {
    // Ignore storage error
  }
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatTurkishDate(isoOrDate: string | Date): string {
  try {
    const date = typeof isoOrDate === 'string'
      ? (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)
          ? new Date(`${isoOrDate}T12:00:00`)
          : new Date(isoOrDate))
      : isoOrDate;
    if (Number.isNaN(date.getTime())) return String(isoOrDate);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return String(isoOrDate);
  }
}

export function formatShortTurkishDate(dateStr: string): string {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? new Date(`${dateStr}T12:00:00`)
      : new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      weekday: 'short',
    });
  } catch {
    return dateStr;
  }
}

export function maskSurnameInput(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '***';
  if (clean.includes('*')) return clean;
  return `${clean.charAt(0).toLocaleUpperCase('tr-TR')}***`;
}

export function buildGoogleCalendarUrl(hw: HomeworkItem): string {
  const datePart = hw.dueDate.replace(/-/g, '');
  const timeClean = (hw.dueTime || '18:00').replace(':', '').padEnd(4, '0').slice(0, 4);
  const hourNum = Number(timeClean.slice(0, 2));
  const minNum = Number(timeClean.slice(2, 4));
  const startStr = `${datePart}T${String(hourNum).padStart(2, '0')}${String(minNum).padStart(2, '0')}00`;

  const endHour = Math.min(hourNum + 1, 23);
  const endStr = `${datePart}T${String(endHour).padStart(2, '0')}${String(minNum).padStart(2, '0')}00`;

  const detailsParts = [
    `Ders: ${hw.subject}`,
    hw.description,
    hw.reminderNote ? `Not: ${hw.reminderNote}` : '',
    'Muallim Defteri — Sınıf ve Ödev Portalı',
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[${hw.subject}] ${hw.title}`,
    dates: `${startStr}/${endStr}`,
    details: detailsParts.join('\n\n'),
    ctz: 'Europe/Istanbul',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(hw: HomeworkItem): void {
  const datePart = hw.dueDate.replace(/-/g, '');
  const timeClean = (hw.dueTime || '18:00').replace(':', '').padEnd(4, '0').slice(0, 4);
  const hourNum = Number(timeClean.slice(0, 2));
  const minNum = Number(timeClean.slice(2, 4));
  const startStr = `${datePart}T${String(hourNum).padStart(2, '0')}${String(minNum).padStart(2, '0')}00`;
  const endHour = Math.min(hourNum + 1, 23);
  const endStr = `${datePart}T${String(endHour).padStart(2, '0')}${String(minNum).padStart(2, '0')}00`;

  const escapeIcs = (str: string) =>
    str.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Muallim Defteri//TR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${hw.id}@muallim-defteri`,
    `DTSTART;TZID=Europe/Istanbul:${startStr}`,
    `DTEND;TZID=Europe/Istanbul:${endStr}`,
    `SUMMARY:${escapeIcs(`[${hw.subject}] ${hw.title}`)}`,
    `DESCRIPTION:${escapeIcs(`${hw.description}${hw.reminderNote ? `\nNot: ${hw.reminderNote}` : ''}`)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`Ödev Hatırlatması: ${hw.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `odev-${hw.dueDate}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
