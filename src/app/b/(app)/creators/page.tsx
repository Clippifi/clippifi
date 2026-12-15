import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";
import { CreatorsPage } from "@/components/app/creators-page";
import { analyticsPageData } from "@/lib/analytics-data";
import { creatorsSearchParams } from "@/lib/analytics-params";
import { reviewClips, sampleAnalyticsInput } from "@/lib/sample-brand";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Creators — Clippifi" };

// Creators (brand nav): everyone with clips in the brand's campaigns, for the filters in the address
// (all time by default). SAMPLE until E4: the analytics sample plus Submissions' clips for blocking.
export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await simulateLoading();
  const p = await creatorsSearchParams.parse(searchParams);
  const data = analyticsPageData(sampleAnalyticsInput({ campaign: p.campaign, paid: p.paid, platforms: p.platforms, range: p.range, from: p.from, to: p.to, compare: "off" }));
  const clips = reviewClips(SAMPLE_NOW).map((c) => ({ handle: c.handle, creatorName: c.creatorName, status: c.status, decidedAt: c.decidedAt ?? null, soFarCents: c.soFarCents }));
  return <CreatorsPage data={data} reviewClips={clips} now={SAMPLE_NOW.toISOString()} />;
}
