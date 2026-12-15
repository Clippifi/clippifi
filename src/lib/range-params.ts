// The date range a page is showing lives in the address (CLAUDE.md state rule), with the same keys
// everywhere: range (a preset), from and to (custom days, YYYY-MM-DD). Each page picks its default.

import { parseAsString, parseAsStringLiteral } from "nuqs/server";
import { isDay, RANGE_PRESETS, type RangePreset, resolveRange } from "@/lib/date-range";

export const rangeParams = (fallback: RangePreset) => ({
  range: parseAsStringLiteral(RANGE_PRESETS).withDefault(fallback),
  from: parseAsString,
  to: parseAsString,
});

/** The days a range covers (from is null for all time). Bad custom days fall back to the preset's. */
export function rangeDays(v: { range: RangePreset; from: string | null; to: string | null }, today: string) {
  return resolveRange(v.range, today, { from: isDay(v.from) ? v.from : null, to: isDay(v.to) ? v.to : null });
}

/** True when a day falls inside the range. */
export const inRange = (day: string, r: { from: string | null; to: string }) => (r.from === null || day >= r.from) && day <= r.to;
