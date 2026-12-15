import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";
import { AnalyticsListPage } from "@/components/app/analytics-list-page";
import { analyticsPageData } from "@/lib/analytics-data";
import { analyticsSearchParams } from "@/lib/analytics-params";
import { sampleAnalyticsInput } from "@/lib/sample-brand";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "All creators — Clippifi" };

// All creators for the Analytics filters in the address (same keys as /b/analytics). SAMPLE until E4.
export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await simulateLoading();
  const p = await analyticsSearchParams.parse(searchParams);
  const data = analyticsPageData(sampleAnalyticsInput({ campaign: p.campaign, paid: p.paid, platforms: p.platforms, range: p.range, from: p.from, to: p.to, compare: p.compare }));
  return <AnalyticsListPage data={data} kind="creators" />;
}
