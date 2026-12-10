import { describe, expect, it } from "vitest";
import { addDays, comparisonRange, dayKey, daysBetween, eachDay, isDay, parsePreset, resolveRange } from "@/lib/date-range";

describe("days in the brand's time zone", () => {
  it("puts a view at 23:30 UTC on the next Lagos day", () => {
    expect(dayKey(new Date("2026-11-16T23:30:00Z"))).toBe("2026-11-17");
    expect(dayKey(new Date("2026-11-16T22:30:00Z"))).toBe("2026-11-16");
  });

  it("follows a zone with summer time when one is given", () => {
    expect(dayKey(new Date("2026-07-01T23:30:00Z"), "Europe/London")).toBe("2026-07-02");
    expect(dayKey(new Date("2026-12-01T23:30:00Z"), "Europe/London")).toBe("2026-12-01");
  });

  it("does day arithmetic across months and leap days", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-11-01", "2026-11-30")).toBe(29);
    expect(eachDay("2026-11-29", "2026-12-02")).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(eachDay("2026-12-02", "2026-11-29")).toEqual([]);
  });

  it("only accepts real days", () => {
    expect(isDay("2026-02-29")).toBe(false);
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2026-13-01")).toBe(false);
    expect(isDay("26-1-1")).toBe(false);
    expect(isDay(null)).toBe(false);
  });
});

describe("presets", () => {
  const today = "2026-12-10";

  it("resolves every preset, both ends included", () => {
    expect(resolveRange("today", today)).toEqual({ from: today, to: today });
    expect(resolveRange("yesterday", today)).toEqual({ from: "2026-12-09", to: "2026-12-09" });
    expect(resolveRange("7d", today)).toEqual({ from: "2026-12-04", to: today });
    expect(resolveRange("30d", today)).toEqual({ from: "2026-11-11", to: today });
    expect(resolveRange("90d", today)).toEqual({ from: "2026-09-12", to: today });
    expect(resolveRange("this-month", today)).toEqual({ from: "2026-12-01", to: today });
    expect(resolveRange("last-month", today)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(resolveRange("last-month", "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(resolveRange("all", today)).toEqual({ from: null, to: today });
  });

  it("cleans up a custom range: swaps, clamps to today, falls back to all time", () => {
    expect(resolveRange("custom", today, { from: "2026-12-05", to: "2026-11-20" })).toEqual({ from: "2026-11-20", to: "2026-12-05" });
    expect(resolveRange("custom", today, { from: "2026-12-01", to: "2027-01-01" })).toEqual({ from: "2026-12-01", to: today });
    expect(resolveRange("custom", today, { from: "2027-01-01", to: "2027-02-01" })).toEqual({ from: today, to: today });
    expect(resolveRange("custom", today, { from: "nope", to: "2026-12-01" })).toEqual({ from: null, to: today });
  });

  it("falls back on a bad address value", () => {
    expect(parsePreset("90d")).toBe("90d");
    expect(parsePreset("forever")).toBe("30d");
    expect(parsePreset(null, "7d")).toBe("7d");
  });
});

describe("comparison periods", () => {
  it("compares with the same number of days just before", () => {
    expect(comparisonRange({ from: "2026-12-01", to: "2026-12-10" }, "previous")).toEqual({ from: "2026-11-21", to: "2026-11-30" });
    expect(comparisonRange({ from: "2026-12-10", to: "2026-12-10" }, "previous")).toEqual({ from: "2026-12-09", to: "2026-12-09" });
    expect(comparisonRange({ from: "2026-11-01", to: "2026-11-30" }, "previous")).toEqual({ from: "2026-10-02", to: "2026-10-31" });
  });

  it("compares with the same days last year", () => {
    expect(comparisonRange({ from: "2026-12-01", to: "2026-12-10" }, "year")).toEqual({ from: "2025-12-01", to: "2025-12-10" });
    expect(comparisonRange({ from: "2028-02-29", to: "2028-02-29" }, "year")).toEqual({ from: "2027-02-28", to: "2027-02-28" });
  });

  it("has nothing to compare for all time or when off", () => {
    expect(comparisonRange({ from: null, to: "2026-12-10" }, "previous")).toBeNull();
    expect(comparisonRange({ from: "2026-12-01", to: "2026-12-10" }, "off")).toBeNull();
  });
});
