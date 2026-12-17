/**
 * Centralized date/time helpers for training.
 * Stored procedures return dates as dd/mm/yyyy. Parsing is for comparisons only.
 * Also accepts Microsoft ASMX /Date(ms)/ and leftover ISO datetimes.
 */

const MS_DATE_RE = /\/Date\((-?\d+)(?:[+-]\d+)?\)\//;

export function parseTrainingDate(value: string | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const s = String(value).trim();
  const msMatch = MS_DATE_RE.exec(s);
  if (msMatch) {
    const d = new Date(Number(msMatch[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const hours = dmy[4] != null ? Number(dmy[4]) : 0;
    const minutes = dmy[5] != null ? Number(dmy[5]) : 0;
    const seconds = dmy[6] != null ? Number(dmy[6]) : 0;
    const parsed = new Date(year, month - 1, day, hours, minutes, seconds);
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  // yyyy-MM-dd (date only) — parse as local midnight. ISO datetimes fall through to Date.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const parts = s.split('-').map((p) => Number(p));
    const isoDate = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isNaN(isoDate.getTime()) ? null : isoDate;
  }

  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Display label for session StartTime/EndTime — always 24h `HH:mm`.
 * Accepts `HH:mm`, `HH:mm:ss`, Date, or datetime strings.
 */
export function formatTrainingTimeLabel(value: string | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return '';
    }
    const hh = String(value.getHours()).padStart(2, '0');
    const mm = String(value.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  const s = String(value).trim();
  const timeOnly = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (timeOnly) {
    const hh = String(Number(timeOnly[1])).padStart(2, '0');
    const mm = timeOnly[2];
    return `${hh}:${mm}`;
  }

  const d = parseTrainingDate(s);
  if (d) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  return s;
}

/** Regex for 24h clock time `HH:mm` (00:00–23:59). */
export const TRAINING_TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Normalize form/API time values to `HH:mm` for wire + display. */
export function normalizeTrainingTimeOfDay(value: string | null | undefined): string {
  return formatTrainingTimeLabel(value);
}
