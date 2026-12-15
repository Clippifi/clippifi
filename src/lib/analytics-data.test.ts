import { describe, expect, it } from "vitest";
import { type AnalyticsInput, analyticsPageData, waitingOnly } from "@/lib/analytics-data";
import { sampleAnalyticsInput } from "@/lib/sample-brand";

const base: AnalyticsInput["filters"] = { campaign: "all", paid: "paid", platforms: null, range: "30d", from: null, to: null, compare: "previous" };
const page = (f: Partial<AnalyticsInput["filters"]> = {}) => analyticsPageData(sampleAnalyticsInput({ ...base, ...f }));

describe("the Analytics page's data", () => {
  it("lists live campaigns first and ended ones after, without drafts", () => {
    const p = page();
    expect(p.campaigns.map((c) => c.status)).toEqual(["live", "ended"]);
  });

  it("falls back to all campaigns for an unknown or other brand's campaign", () => {
    const p = page({ campaign: "someone-elses" });
    expect(p.filters.campaign).toBe("all");
    expect(p.byCampaign).not.toBeNull();
  });

  it("shows the By campaign table only for all campaigns", () => {
    expect(page({ campaign: "studio-nine-s4" }).byCampaign).toBeNull();
  });

  it("matches brand Home's numbers for the same range", () => {
    const p = page();
    expect(p.summary.views).toBe(1_100_000);
    expect(p.summary.spentCents).toBe(161_590);
  });

  it("compares with the period before, and says so when there's nothing earlier", () => {
    expect(page().compare).not.toBeNull();
    const lastYear = page({ compare: "year" });
    expect(lastYear.compare).toBeNull();
    expect(lastYear.compareNote).toBe("Nothing to compare yet");
    expect(page({ range: "all" }).compare).toBeNull();
  });

  it("counts waiting clips past 72 hours as overdue", () => {
    expect(page().overdue).toBeGreaterThanOrEqual(1);
  });

  it("puts budget pace on live campaigns only, whatever the range", () => {
    expect(page({ range: "7d" }).pace?.runsOutOn).toBe(page({ range: "all" }).pace?.runsOutOn);
    expect(page({ campaign: "studio-nine-s3" }).pace).toBeNull();
  });

  it("adds Paid + pending's waiting clips to views but never rejected ones", () => {
    const paid = page();
    const pending = page({ paid: "pending" });
    expect(pending.summary.views).toBeGreaterThan(paid.summary.views);
    expect(pending.videos.some((v) => v.outcome === "rejected")).toBe(false);
  });

  it("keeps a bad custom range from breaking the page", () => {
    const p = page({ range: "custom", from: "2026-13-40", to: "nope" });
    expect(p.range.allTime).toBe(true);
  });
});

describe("waitingOnly", () => {
  const sum = (views: number, approved: number, waiting: number) => ({ views, submissionsSplit: { approved, waiting } });
  it("counts waiting clips when nothing is approved and only paid views count", () => {
    expect(waitingOnly(sum(0, 0, 3), "paid")).toBe(3);
  });
  it("doesn't apply with Paid + pending, any views, or any approval", () => {
    expect(waitingOnly(sum(0, 0, 3), "pending")).toBe(0);
    expect(waitingOnly(sum(10, 0, 3), "paid")).toBe(0);
    expect(waitingOnly(sum(0, 1, 3), "paid")).toBe(0);
    expect(waitingOnly(sum(0, 0, 0), "paid")).toBe(0);
  });
});
