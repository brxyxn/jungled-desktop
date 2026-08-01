// Day-granularity date helpers. All dates are local-time "YYYY-MM-DD" strings.

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

/** Parse "YYYY-MM-DD" as local midnight. */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function diffDays(a: string, b: string): number {
  const ms = parseISO(b).getTime() - parseISO(a).getTime();
  return Math.round(ms / 86400000);
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

/** "Aug 1" style label. */
export function formatShort(iso: string): string {
  const d = parseISO(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "Aug 1, 2026" style label. */
export function formatLong(iso: string): string {
  const d = parseISO(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Format an RFC3339 timestamp as a friendly local date. */
export function formatTimestamp(rfc3339: string): string {
  const d = new Date(rfc3339);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
}

/**
 * Build the 7-column grid for a month view (Sunday-first), padded with
 * adjacent-month days so every week is complete.
 */
export function monthGrid(year: number, month: number): CalendarCell[] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const cells: CalendarCell[] = [];
  const cursor = new Date(start);
  do {
    cells.push({
      iso: toISO(cursor),
      day: cursor.getDate(),
      inMonth: cursor.getMonth() === month,
    });
    cursor.setDate(cursor.getDate() + 1);
  } while (cursor.getMonth() === month || cells.length % 7 !== 0);
  return cells;
}
