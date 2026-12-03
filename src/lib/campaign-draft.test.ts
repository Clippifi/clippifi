import { describe, expect, it } from "vitest";
import { campaignRates } from "@/lib/campaign-math";
import { draftErrors, draftFromCampaign, editDraftId, isTag, normalizeTag, viewsFor, draftTerms, EMPTY_DRAFT, estimateViews, minBudgetCentsFor, parseDrafts, previewCampaign, savedStep, type CampaignDraft } from "@/lib/campaign-draft";

const TODAY = "2026-11-24";
const good: CampaignDraft = {
  ...EMPTY_DRAFT,
  name: "Clip the Founders Podcast, season 5",
  types: ["clipping"],
  category: "Business",
  brief: "Cut the sharpest 30 to 60 second moments. Hook in the first second.",
  rules: "Captions on\nTag @studionine",
  tags: ["@studionine", "#founders"],
  soundUrl: "https://www.tiktok.com/music/original-sound-123",
  thumbnail: "data:image/jpeg;base64,AA",
  rate: "1.50",
  maxPerClip: "100",
  minPayout: "5",
  referenceLinks: [{ url: "https://drive.google.com/folder/abc", label: "" }],
  sourceLinks: [{ url: "https://drive.google.com/folder/videos", label: "" }],
};

describe("campaign draft", () => {
  it("reads the typed money terms", () => {
    expect(draftTerms(good)).toEqual({ rateCents: 150, minPayoutCents: 500, maxPerClipCents: 10_000, maxPerCreatorCents: null, maxPosts: null });
    expect(draftTerms({ ...good, rate: "abc", minPayout: "", maxPosts: "3" })).toMatchObject({ rateCents: null, minPayoutCents: null, maxPosts: 3 });
  });

  it("estimates the views a budget buys and the payout at the minimum", () => {
    expect(estimateViews(100_000, 150)).toBe(666_666);
    expect(estimateViews(100_000, 0)).toBe(0);
    expect(viewsFor(500, 150)).toBe(3334); // $5 at $1.50/1K, rounded up
    expect(viewsFor(500, 0)).toBe(0);
  });

  it("passes a complete draft on every step", () => {
    for (const step of ["basics", "brief", "earn", "review"] as const) expect(draftErrors(good, step, TODAY)).toEqual({});
  });

  it("only checks the step being left, except Review, which checks everything", () => {
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "basics", TODAY)).sort()).toEqual(["category", "name", "thumbnail", "types"]);
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "brief", TODAY)).sort()).toEqual(["brief", "referenceLinks"]);
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "earn", TODAY))).toEqual(["minPayout"]); // no pre-filled min payout
    expect(Object.keys(draftErrors(EMPTY_DRAFT, "review", TODAY))).toContain("name");
  });

  it("asks for the field each picked type needs", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, sourceLinks: [], ...patch }, "brief", TODAY);
    expect(errs({ types: ["clipping"] }).sourceLinks).toMatch(/videos/);
    expect(errs({ types: ["ugc"] }).productInfo).toBeDefined();
    expect(errs({ types: ["ugc"], productInfo: "Show the send money button" }).productInfo).toBeUndefined();
    expect(errs({ types: ["sound"], soundUrl: "" }).soundUrl).toMatch(/sound/);
    expect(errs({ types: ["logo"] }).logoUrl).toBeDefined();
    expect(errs({ types: ["logo"], logoUrl: "https://drive.google.com/logo" }).logoUrl).toBeUndefined();
    // Several types: every one's field is needed.
    expect(Object.keys(errs({ types: ["clipping", "sound"], soundUrl: "" })).sort()).toEqual(["soundUrl", "sourceLinks"]);
  });

  it("reopens older drafts: one type, links as text, a minimum in views", () => {
    const old = { ...EMPTY_DRAFT, types: undefined, type: "sound", sourceLinks: "https://a.com\nhttps://b.com", referenceLinks: "", minPayout: undefined, minViews: "2000", rate: "1.50" };
    const d = parseDrafts(JSON.stringify({ a: { draft: old, step: "brief", updatedAt: "" } })).a.draft;
    expect(d.types).toEqual(["sound"]);
    expect("type" in d).toBe(false);
    expect(d.sourceLinks).toEqual([{ url: "https://a.com", label: "" }, { url: "https://b.com", label: "" }]);
    expect(d.referenceLinks).toEqual([]);
    expect(d.minPayout).toBe("3.00"); // 2,000 views at $1.50/1K
    expect("minViews" in d).toBe(false);
  });

  it("reads tags the way creators must type them", () => {
    expect(normalizeTag(" founders ")).toBe("#founders");
    expect(normalizeTag("@studionine")).toBe("@studionine");
    expect(isTag("#ÀfricaRising")).toBe(true);
    expect(isTag("#a b")).toBe(false);
    const old = parseDrafts(JSON.stringify({ a: { draft: { name: "x", tag: "studionine" }, step: "brief", updatedAt: "" } })).a.draft;
    expect(old.tags).toEqual(["#studionine"]);
    expect("tag" in old).toBe(false);
  });

  it("edits an existing campaign: filled in, money locked when live, artwork kept", () => {
    const c = previewCampaign(good, { name: "Studio Nine", verified: true, hue: 262 }, new Date(TODAY));
    const d = draftFromCampaign({ ...c, id: "studio-nine-s4", rates: { tiktok: { rateCents: 150, minPayoutCents: 500, maxPerClipCents: 10_000 } } }, { category: "Business", tags: ["#ad"], links: [{ url: "https://drive.google.com/x", label: "" }], live: true });
    expect(d).toMatchObject({ editOf: "studio-nine-s4", moneyLocked: true, rate: "1.50", minPayout: "5", maxPerClip: "100", tags: ["#ad"] });
    expect(draftErrors({ ...d, thumbnail: "" }, "basics", TODAY).thumbnail).toBeUndefined();
    expect(editDraftId("studio-nine-s4")).toBe("edit-studio-nine-s4");
  });

  it("fills in fields added after a draft was saved, so no page crashes on it", () => {
    const saved = { name: "Old draft", rate: "1.50", maxPerClip: "100", maxPerCreator: "" }; // no maxPosts, minPayout, links…
    const d = parseDrafts(JSON.stringify({ a: { draft: saved, step: "earn", updatedAt: "" } })).a.draft;
    expect(d.maxPosts).toBe("");
    expect(d.minPayout).toBe("");
    expect(d.referenceLinks).toEqual([]);
    expect(() => draftErrors(d, "review", TODAY)).not.toThrow();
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
    expect(errs({ minPayout: "15", maxPerClip: "10" }).minPayout).toMatch(/less than the max payout/);
    // The brand picks $1 to $20; empty isn't allowed (no pre-filled default).
    expect(errs({ minPayout: "" }).minPayout).toMatch(/\$1 to \$20/);
    expect(errs({ minPayout: "0.50" }).minPayout).toMatch(/\$1 to \$20/);
    expect(errs({ minPayout: "25", maxPerClip: "300" }).minPayout).toMatch(/\$1 to \$20/);
    expect(errs({ minPayout: "1" }).minPayout).toBeUndefined();
    expect(errs({ minPayout: "20" }).minPayout).toBeUndefined();
    expect(errs({ maxPosts: "0" }).maxPosts).toBeDefined();
    expect(errs({ maxPosts: "5" }).maxPosts).toBeUndefined();
    expect(errs({ maxPerCreator: "50" }).maxPerCreator).toMatch(/cap per clip/);
    expect(errs({ startDate: "2026-11-23" }).startDate).toBeDefined();
    expect(errs({ startDate: "2026-12-01", endDate: "2026-12-01" }).endDate).toBeDefined();
    expect(errs({ endDate: "2026-11-25" }).endDate).toBeUndefined();
  });

  it("checks the brief step's links, tag and sound", () => {
    const errs = (patch: Partial<CampaignDraft>) => draftErrors({ ...good, ...patch }, "brief", TODAY);
    expect(errs({ tags: ["@x"] }).tags).toBeDefined(); // too short
    expect(errs({ tags: ["#no-dashes"] }).tags).toBeDefined();
    expect(errs({ tags: Array.from({ length: 11 }, (_, i) => `#tag${i}`) }).tags).toMatch(/10/);
    expect(errs({ tags: ["@studio.nine", "#ad"] }).tags).toBeUndefined();
    expect(errs({ soundUrl: "https://example.com/sound" }).soundUrl).toBeDefined();
    expect(errs({ soundUrl: "https://vm.tiktok.com/ZMabc/" }).soundUrl).toBeUndefined();
    expect(errs({ soundUrl: "https://m.tiktok.com/music/x-1" }).soundUrl).toBeUndefined();
    expect(errs({ soundUrl: "https://tiktok.com.evil.io/music" }).soundUrl).toBeDefined();
    expect(errs({ referenceLinks: [{ url: "drive folder", label: "" }] }).referenceLinks).toBeDefined();
    expect(errs({ referenceLinks: [] }).referenceLinks).toMatch(/at least one/);
    expect(errs({ rules: Array.from({ length: 11 }, (_, i) => `Rule ${i}`).join("\n") }).rules).toBeDefined();
  });

  it("previews the draft as creators see it: TikTok only, take-home rates", () => {
    const c = previewCampaign(good, { name: "Studio Nine", verified: true, hue: 262 }, new Date(TODAY));
    expect(c.platforms).toEqual(["tiktok"]);
    expect(campaignRates(c)).toEqual([{ platform: "tiktok", rate: { rateCents: 135, minPayoutCents: 450, maxPerClipCents: 9000 } }]);
    expect(c.rules).toEqual(["Captions on", "Tag @studionine", "Put @studionine #founders in the caption"]);
    expect(c.maxPerCreatorCents).toBe(0); // no per-creator limit set; the budget is chosen at Fund
  });
});
