import { diffCalendarDays, getTodayDateString } from '@applyflow/shared/utils/date.js';

const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
  'bg-teal-100 text-teal-700',
];

export function getCompanyInitial(company = '') {
  const trimmed = company.trim();
  return trimmed ? trimmed[0].toUpperCase() : '?';
}

export function getAvatarTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

/**
 * Formats a YYYY-MM-DD calendar date string without timezone shifts.
 */
export function formatCalendarDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortCalendarDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getFollowUpLabel(followUpAt, today = getTodayDateString()) {
  if (!followUpAt) return null;
  const diff = diffCalendarDays(followUpAt, today);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return {
      urgency: 'OVERDUE',
      text: `${abs}d overdue`,
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
    };
  }
  if (diff === 0) {
    return {
      urgency: 'TODAY',
      text: 'Due today',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  return {
    urgency: 'UPCOMING',
    text: diff === 1 ? 'Tomorrow' : `In ${diff}d`,
    badgeClass: 'bg-slate-50 text-slate-600 border-slate-200',
  };
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
