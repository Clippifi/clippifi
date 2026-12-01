import { describe, expect, it } from "vitest";
import { reviewHoursLeft } from "./clip-status";

describe("reviewHoursLeft", () => {
  const reached = new Date("2026-11-20T10:00:00Z");
  const at = (iso: string) => new Date(iso);

  it("counts down the brand's 72 hours from the minimum, rounding up", () => {
    expect(reviewHoursLeft(reached, reached)).toBe(72);
    expect(reviewHoursLeft(reached, at("2026-11-21T05:00:00Z"))).toBe(53);
    expect(reviewHoursLeft(reached, at("2026-11-23T09:30:00Z"))).toBe(1);
  });

  it("has no deadline before the clip reaches the minimum views", () => {
    expect(reviewHoursLeft(undefined, reached)).toBeNull();
  });

  it("is 0 once the window has passed", () => {
    expect(reviewHoursLeft(reached, at("2026-11-23T10:00:00Z"))).toBe(0);
    expect(reviewHoursLeft(reached, at("2026-11-25T10:00:00Z"))).toBe(0);
  });
});
