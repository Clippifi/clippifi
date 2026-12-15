import { describe, expect, it } from "vitest";
import { inRange, rangeDays } from "@/lib/range-params";

describe("rangeDays", () => {
  it("resolves presets against today", () => {
    expect(rangeDays({ range: "7d", from: null, to: null }, "2026-12-15")).toEqual({ from: "2026-12-09", to: "2026-12-15" });
    expect(rangeDays({ range: "all", from: null, to: null }, "2026-12-15")).toEqual({ from: null, to: "2026-12-15" });
  });
  it("uses custom days, and treats bad ones as all time", () => {
    expect(rangeDays({ range: "custom", from: "2026-12-01", to: "2026-12-05" }, "2026-12-15")).toEqual({ from: "2026-12-01", to: "2026-12-05" });
    expect(rangeDays({ range: "custom", from: "nope", to: "2026-12-05" }, "2026-12-15")).toEqual({ from: null, to: "2026-12-15" });
  });
});

describe("inRange", () => {
  it("includes both ends; all time takes everything up to today", () => {
    const r = { from: "2026-12-01", to: "2026-12-05" };
    expect(inRange("2026-12-01", r) && inRange("2026-12-05", r)).toBe(true);
    expect(inRange("2026-11-30", r) || inRange("2026-12-06", r)).toBe(false);
    expect(inRange("2020-01-01", { from: null, to: "2026-12-15" })).toBe(true);
  });
});
