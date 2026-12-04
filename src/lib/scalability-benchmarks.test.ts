import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT, parseDrafts, type CampaignDraft } from "@/lib/campaign-draft";
import { brandPerformance, reviewClips, sampleBrandCampaigns } from "@/lib/sample-brand";
import { SAMPLE_NOW } from "@/lib/sample-data";

describe("scalability & performance characteristics", () => {
  it("keeps sample performance and review generation deterministic across repeated calls", () => {
    const firstPerf = brandPerformance("all", SAMPLE_NOW);
    const secondPerf = brandPerformance("all", SAMPLE_NOW);
    const firstClips = reviewClips(SAMPLE_NOW);
    const secondClips = reviewClips(SAMPLE_NOW);

    expect(secondPerf).toEqual(firstPerf);
    expect(secondClips).toEqual(firstClips);
    expect(sampleBrandCampaigns.length).toBeGreaterThanOrEqual(4);
  });

  it("quantifies localStorage quota pressure when thumbnails are embedded inside one monolithic JSON key", () => {
    // Realistic compressed 1280x720 JPEG base64 thumbnail ~180 KB.
    const fakeJpegDataUrl = `data:image/jpeg;base64,${"A".repeat(180 * 1024)}`;
    const drafts: Record<string, { draft: CampaignDraft; step: "review"; updatedAt: string }> = {};
    for (let i = 0; i < 30; i++) {
      drafts[`d-${i}`] = {
        draft: { ...EMPTY_DRAFT, name: `Campaign ${i}`, thumbnail: fakeJpegDataUrl },
        step: "review",
        updatedAt: "2026-12-04T12:00:00.000Z",
      };
    }

    const serialized = JSON.stringify(drafts);
    const reparsed = parseDrafts(serialized);

    // 30 drafts * ~180KB = ~5.4MB, which already exceeds the typical 5MB browser localStorage origin limit.
    expect(serialized.length).toBeGreaterThan(5 * 1024 * 1024);
    expect(Object.keys(reparsed)).toHaveLength(30);
  });
});
