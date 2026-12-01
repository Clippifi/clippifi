import { describe, expect, it } from "vitest";
import { campaignRates } from "@/lib/campaign-math";
import { draftErrors, draftTerms, EMPTY_DRAFT, estimateViews, minPayoutCentsFor, previewCampaign, type CampaignDraft } from "@/lib/campaign-draft";

const TODAY = "2026-11-24";
const good: CampaignDraft = {
  ...EMPTY_DRAFT,
  name: "Clip the Founders Podcast, season 5",
  category: "Business",
  brief: "Cut the sharpest 30 to 60 second moments. Hook in the first second.",
  rules: "Captions on\nTag @studionine",
  tag: "@studionine",
  soundUrl: "https://www.tiktok.com/music/original-sound-123",
  referenceLinks: "https://drive.google.com/folder/abc",
};

describe("campaign draft", () => {
  it("reads the typed money terms", () => {
    expect(draftTerms(good)).toEqual({ rateCents: 150, minViews: 1000, maxPerClipCents: 10_000, maxPerCreatorCents: null, budgetCents: 100_000 });
    expect(draftTerms({ ...good, rate: "abc", minViews: "1,000" })).toMatchObject({ rateCents: null, minViews: 1000 });
  });

  it("estimates the views a budget buys and the payout at the minimum", () => {
    expect(estimateViews(100_000, 150)).toBe(666_666);
    expect(estimateViews(100_000, 0)).toBe(0);
    expect(minPayoutCentsFor(150, 1000)).toBe(150);
    expect(minPayoutCentsFor(155, 999)).toBe(155); // rounds up to whole cents
  });

  it("passes a complete draft on every step", () => {
    for (const step of ["brief", "rules", "terms", "preview"] as const) expect(draftErrors(good, step, TODAY)).toEqual({});
  });

  it("only checks the step being left, except the preview, which checks everything", () => {
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "brief", TODAY)).sort()).toEqual(["brief", "category", "name"]);
    expect(draftErrors(EMPTY_DRAFT, "rules", TODAY)).toEqual({});
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "preview", TODAY))).toContain("name");
  });

  it("blocks money terms that can't work", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, ...patch }, "terms", TODAY);
    expect(errs({ budget: "199.99" }).budget).toBe("The minimum budget is $200.");
    expect(errs({ rate: "0.05" }).rate).toMatch(/between/);
    // At $1.50 and 10,000 minimum views a clip has $15 when it starts earning: a $15 cap leaves nothing.
    expect(errs({ minViews: "10000", maxPerClip: "15" }).maxPerClip).toMatch(/above what a clip earns/);
    expect(errs({ maxPerClip: "2000" }).maxPerClip).toMatch(/whole budget/);
    expect(errs({ maxPerCreator: "50" }).maxPerCreator).toMatch(/cap per clip/);
    expect(errs({ startDate: "2026-11-23" }).startDate).toBeDefined();
    expect(errs({ startDate: "2026-12-01", endDate: "2026-12-01" }).endDate).toBeDefined();
    expect(errs({ endDate: "2026-11-25" }).endDate).toBeUndefined();
  });

  it("checks the rules step's links, tag and sound", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, ...patch }, "rules", TODAY);
    expect(errs({ tag: "studionine" }).tag).toBeDefined();
    expect(errs({ soundUrl: "https://example.com/sound" }).soundUrl).toBeDefined();
    expect(errs({ soundUrl: "https://vm.tiktok.com/ZMabc/" }).soundUrl).toBeUndefined();
    expect(errs({ soundUrl: "https://m.tiktok.com/music/x-1" }).soundUrl).toBeUndefined();
    expect(errs({ soundUrl: "https://tiktok.com.evil.io/music" }).soundUrl).toBeDefined();
    expect(errs({ referenceLinks: "drive folder" }).referenceLinks).toBeDefined();
    expect(errs({ rules: Array.from({ length: 11 }, (_, i) => `Rule ${i}`).join("\n") }).rules).toBeDefined();
  });

  it("previews the draft as creators see it: TikTok only, take-home rates", () => {
    const c = previewCampaign(good, { name: "Studio Nine", verified: true, hue: 262 }, new Date(TODAY));
    expect(c.platforms).toEqual(["tiktok"]);
    expect(campaignRates(c)).toEqual([{ platform: "tiktok", rate: { rateCents: 135, minPayoutCents: 135, maxPerClipCents: 9000 } }]);
    expect(c.rules).toEqual(["Captions on", "Tag @studionine"]);
    expect(c.maxPerCreatorCents).toBe(100_000); // no per-creator limit: the budget is the limit
  });
});
