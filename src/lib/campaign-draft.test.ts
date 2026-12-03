import { describe, expect, it } from "vitest";
import { campaignRates } from "@/lib/campaign-math";
import { draftErrors, draftTerms, EMPTY_DRAFT, estimateViews, minBudgetCentsFor, minPayoutCentsFor, parseDrafts, previewCampaign, savedStep, type CampaignDraft } from "@/lib/campaign-draft";

const TODAY = "2026-11-24";
const good: CampaignDraft = {
  ...EMPTY_DRAFT,
  name: "Clip the Founders Podcast, season 5",
  types: ["clipping"],
  category: "Business",
  brief: "Cut the sharpest 30 to 60 second moments. Hook in the first second.",
  rules: "Captions on\nTag @studionine",
  tag: "@studionine",
  soundUrl: "https://www.tiktok.com/music/original-sound-123",
  referenceLinks: "https://drive.google.com/folder/abc",
  sourceLinks: "https://drive.google.com/folder/videos",
};

describe("campaign draft", () => {
  it("reads the typed money terms", () => {
    expect(draftTerms(good)).toEqual({ rateCents: 150, minViews: 1000, maxPerClipCents: 10_000, maxPerCreatorCents: null });
    expect(draftTerms({ ...good, rate: "abc", minViews: "1,000" })).toMatchObject({ rateCents: null, minViews: 1000 });
  });

  it("estimates the views a budget buys and the payout at the minimum", () => {
    expect(estimateViews(100_000, 150)).toBe(666_666);
    expect(estimateViews(100_000, 0)).toBe(0);
    expect(minPayoutCentsFor(150, 1000)).toBe(150);
    expect(minPayoutCentsFor(155, 999)).toBe(155); // rounds up to whole cents
  });

  it("passes a complete draft on every step", () => {
    for (const step of ["basics", "brief", "earn", "review"] as const) expect(draftErrors(good, step, TODAY)).toEqual({});
  });

  it("only checks the step being left, except Review, which checks everything", () => {
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "basics", TODAY)).sort()).toEqual(["category", "name", "types"]);
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "brief", TODAY)).sort()).toEqual(["brief"]);
    expect(draftErrors(EMPTY_DRAFT, "earn", TODAY)).toEqual({});
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "review", TODAY))).toContain("name");
  });

  it("asks for the field each picked type needs", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, sourceLinks: "", ...patch }, "brief", TODAY);
    expect(errs({ types: ["clipping"] }).sourceLinks).toMatch(/videos/);
    expect(errs({ types: ["ugc"] }).productInfo).toBeDefined();
    expect(errs({ types: ["ugc"], productInfo: "Show the send money button" }).productInfo).toBeUndefined();
    expect(errs({ types: ["sound"], soundUrl: "" }).soundUrl).toMatch(/sound/);
    expect(errs({ types: ["logo"] }).logoUrl).toBeDefined();
    expect(errs({ types: ["logo"], logoUrl: "https://drive.google.com/logo" }).logoUrl).toBeUndefined();
    // Several types: every one's field is needed.
    expect(Object.keys(errs({ types: ["clipping", "sound"], soundUrl: "" })).sort()).toEqual(["soundUrl", "sourceLinks"]);
  });

  it("reopens drafts saved with one type as a list", () => {
    const raw = JSON.stringify({ a: { draft: { ...EMPTY_DRAFT, types: undefined, type: "sound" }, step: "brief", updatedAt: "" } });
    expect(parseDrafts(raw).a.draft.types).toEqual(["sound"]);
    expect("type" in parseDrafts(raw).a.draft).toBe(false);
  });

  it("sets Fund's minimum from the caps, and reopens old drafts on step 1", () => {
    expect(minBudgetCentsFor(good)).toBe(20_000); // $100 per clip is under the $200 minimum
    expect(minBudgetCentsFor({ ...good, maxPerClip: "300", maxPerCreator: "500" })).toBe(50_000);
    expect(savedStep(2)).toBe("basics"); // an index from the old step list
    expect(savedStep("earn")).toBe("earn");
  });

  it("blocks money terms that can't work", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, ...patch }, "earn", TODAY);
    expect(errs({ rate: "0.05" }).rate).toMatch(/\$0\.10 to \$50/);
    // At $1.50 and 10,000 minimum views a clip has $15 when it starts earning: a $15 cap leaves nothing.
    expect(errs({ minViews: "10000", maxPerClip: "15" }).maxPerClip).toMatch(/more than the minimum views pay/);
    expect(errs({ maxPerCreator: "50" }).maxPerCreator).toMatch(/cap per clip/);
    expect(errs({ startDate: "2026-11-23" }).startDate).toBeDefined();
    expect(errs({ startDate: "2026-12-01", endDate: "2026-12-01" }).endDate).toBeDefined();
    expect(errs({ endDate: "2026-11-25" }).endDate).toBeUndefined();
  });

  it("checks the brief step's links, tag and sound", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, ...patch }, "brief", TODAY);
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
    expect(c.maxPerCreatorCents).toBe(0); // no per-creator limit set; the budget is chosen at Fund
  });
});
