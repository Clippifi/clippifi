import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";
import { BrandAnalyticsView } from "@/components/app/brand-analytics-view";
import { analyticsPageData } from "@/lib/analytics-data";
import { analyticsSearchParams } from "@/lib/analytics-params";
import { sampleAnalyticsInput } from "@/lib/sample-brand";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Analytics — Clippifi" };

// Brand Analytics (docs/designs/brand-analytics.md): what the brand's money bought, sliced the way a
// marketer wants. The server computes only the slice the address asks for. SAMPLE until E4.
export default async function BrandAnalyticsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await simulateLoading();
  const p = await analyticsSearchParams.parse(searchParams);
  const data = analyticsPageData(
    sampleAnalyticsInput({
      campaign: p.campaign,
      paid: p.paid,
      platforms: p.platforms,
      range: p.range,
      from: p.from,
      to: p.to,
      compare: p.compare,
    }),
  );
  return <BrandAnalyticsView data={data} />;
}
