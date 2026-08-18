// Shared month-bucketing helpers for the Finance dashboard — used both
// server-side (API routes, converting an "YYYY-MM" form field into the
// stored `entryDate`) and client-side (grouping entries into the monthly
// bar chart / month selector). Pure functions only, safe in either bundle.

/** "YYYY-MM" (from an <input type="month">) -> the 1st of that month, UTC. Falls back to the current month if omitted. */
export function entryMonthToDate(entryMonth?: string): Date {
  if (entryMonth) {
    const [year, month] = entryMonth.split('-').map(Number);
    if (year && month) return new Date(Date.UTC(year, month - 1, 1));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/** A sortable "YYYY-MM" bucket key for a given entryDate. */
export function monthKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Short display label, e.g. "Jul" (or "Jul 2025" when a year is given explicitly). */
export function monthLabel(date: Date | string, withYear = false): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return withYear ? `${month} ${d.getUTCFullYear()}` : month;
}

/** "YYYY-MM" -> an <input type="month"> compatible value (same format, just a passthrough for clarity at call sites). */
export function monthKeyToInputValue(key: string): string {
  return key;
}
