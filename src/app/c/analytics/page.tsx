import type { Metadata } from "next";
import { CreatorAnalyticsView } from "@/components/app/creator-analytics-view";
import { dayKey } from "@/lib/date-range";
import { SAMPLE_NOW, sampleCampaigns, sampleClips } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Analytics — Clippifi" };

// Creator Analytics: how the creator's own clips are doing over time. SAMPLE until the engine (E4)
// reads views daily; the screen works it out from the clips (creator-analytics.ts).
export default async function CreatorAnalyticsPage() {
  await simulateLoading();
  const campaignTitles = Object.fromEntries(sampleCampaigns.map((c) => [c.id, c.title]));
  return <CreatorAnalyticsView clips={sampleClips} campaignTitles={campaignTitles} today={dayKey(SAMPLE_NOW)} />;
}
