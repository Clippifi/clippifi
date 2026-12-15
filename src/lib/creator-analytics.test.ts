import { describe, expect, it } from "vitest";
import { clipDays, creatorAnalytics, isApproved } from "@/lib/creator-analytics";
import { dayKey } from "@/lib/date-range";
import { SAMPLE_NOW, sampleClips } from "@/lib/sample-data";

const today = dayKey(SAMPLE_NOW);
const all = { range: "all" as const, from: null, to: null, platforms: null };

describe("clipDays", () => {
  it("adds up to the clip's own totals, to the view and the cent", () => {
    for (const c of sampleClips) {
      const days = clipDays(c, today);
      expect(days.reduce((t, d) => t + d.views, 0)).toBe(c.views);
      expect(days.reduce((t, d) => t + d.earnedCents, 0)).toBe(c.earnedCents);
    }
  });
  it("is the same every time", () => {
    expect(clipDays(sampleClips[0], today)).toEqual(clipDays(sampleClips[0], today));
  });
});

describe("creatorAnalytics", () => {
  it("all time matches My clips: views of every clip but rejected, earnings of approved clips", () => {
    const d = creatorAnalytics(sampleClips, all, today);
    expect(d.summary.views).toBe(sampleClips.filter((c) => c.status !== "rejected").reduce((t, c) => t + c.views, 0));
    expect(d.summary.earnedCents).toBe(sampleClips.filter((c) => isApproved(c.status)).reduce((t, c) => t + c.earnedCents, 0));
    expect(d.summary.sent).toBe(sampleClips.length);
    expect(d.summary.approved).toBe(sampleClips.filter((c) => isApproved(c.status)).length);
    expect(d.series.reduce((t, p) => t + p.views, 0)).toBe(d.summary.views);
  });
  it("follows the platform switch", () => {
    const d = creatorAnalytics(sampleClips, { ...all, platforms: ["instagram"] }, today);
    expect(d.clips.every((c) => c.platform === "instagram")).toBe(true);
  });
  it("is empty for a range before any clip", () => {
    const d = creatorAnalytics(sampleClips, { range: "custom", from: "2025-01-01", to: "2025-01-05", platforms: null }, today);
    expect(d.summary).toEqual({ views: 0, earnedCents: 0, sent: 0, approved: 0 });
    expect(d.clips).toHaveLength(0);
  });
});
