const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns today's calendar date in UTC formatted as YYYY-MM-DD.
 * ApplyFlow uses UTC calendar dates consistently across frontend validation,
 * backend persistence, and follow-up categorization to prevent timezone shifts.
 */
export function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Adds (or subtracts) calendar days to a YYYY-MM-DD date string in UTC.
 */
export function addDaysToDateString(dateStr, days) {
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + days));
  return date.toISOString().slice(0, 10);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date (e.g., rejects 2026-02-30).
 */
export function isValidCalendarDate(value) {
  if (typeof value !== 'string') return false;
  const match = DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Difference in whole calendar days between two YYYY-MM-DD strings (target - base).
 */
export function diffCalendarDays(targetDateStr, baseDateStr = getTodayDateString()) {
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const [by, bm, bd] = baseDateStr.split('-').map(Number);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const baseUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((targetUtc - baseUtc) / 86_400_000);
}
