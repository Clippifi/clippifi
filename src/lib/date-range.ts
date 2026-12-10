// Date ranges as brands pick them (Analytics, Home, Billing, Submissions). Days are calendar days in
// the launch time zone (Lagos) until brands choose their own; every day is a "YYYY-MM-DD" string so it
// never shifts in a browser west of UTC. Presets resolve at request time, so a shared link to
// "last 30 days" stays relative.

import { LAUNCH_TIME_ZONE } from "@/lib/site";

export const RANGE_PRESETS = ["today", "yesterday", "7d", "30d", "90d", "this-month", "last-month", "all", "custom"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];
export type CompareMode = "previous" | "year" | "off";

/** A resolved range: first and last day, both included. `from` null = all time (from the first day with data). */
export type DayRange = { from: string | null; to: string };

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    formatters.set(timeZone, f);
  }
  return f;
}

/** The calendar day an instant falls on in the brand's time zone. */
export function dayKey(at: Date, timeZone = LAUNCH_TIME_ZONE): string {
  return formatter(timeZone).format(at);
}

/** A real calendar day written as YYYY-MM-DD. */
export function isDay(s: string | null | undefined): s is string {
  if (!s || !DAY_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

const toUtc = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  return fromUtc(toUtc(day) + n * DAY_MS);
}

/** Days from `a` to `b` (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
}

/** Every day from `from` to `to`, both included. */
export function eachDay(from: string, to: string): string[] {
  const n = daysBetween(from, to);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => addDays(from, i));
}

const startOfMonth = (day: string) => `${day.slice(0, 7)}-01`;

/**
 * What a preset means today. Custom takes `from`/`to`: swapped when back to front, clamped to today,
 * and treated as all time when either is missing or not a real day.
 */
export function resolveRange(preset: RangePreset, today: string, custom?: { from?: string | null; to?: string | null }): DayRange {
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const y = addDays(today, -1);
      return { from: y, to: y };
    }
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
      return { from: addDays(today, -29), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "this-month":
      return { from: startOfMonth(today), to: today };
    case "last-month": {
      const end = addDays(startOfMonth(today), -1);
      return { from: startOfMonth(end), to: end };
    }
    case "custom": {
      if (!isDay(custom?.from) || !isDay(custom?.to)) return { from: null, to: today };
      let [a, b] = [custom.from, custom.to];
      if (a > b) [a, b] = [b, a];
      if (b > today) b = today;
      if (a > today) a = today;
      return { from: a, to: b };
    }
    case "all":
      return { from: null, to: today };
  }
}

/**
 * The period a range is compared with: the same number of days just before it, or the same days a
 * year earlier. None for all time or when comparing is off.
 */
export function comparisonRange(range: DayRange, mode: CompareMode): { from: string; to: string } | null {
  if (mode === "off" || range.from === null) return null;
  if (mode === "year") {
    const shift = (d: string) => `${Number(d.slice(0, 4)) - 1}${d.slice(4) === "-02-29" ? "-02-28" : d.slice(4)}`;
    return { from: shift(range.from), to: shift(range.to) };
  }
  const length = daysBetween(range.from, range.to) + 1;
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}

/** Parses an address value into a preset, falling back when it isn't one. */
export function parsePreset(value: string | null | undefined, fallback: RangePreset = "30d"): RangePreset {
  return (RANGE_PRESETS as readonly string[]).includes(value ?? "") ? (value as RangePreset) : fallback;
}
