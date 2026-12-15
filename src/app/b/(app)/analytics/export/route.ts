import { createLoader } from "nuqs/server";
import { analyticsPageData } from "@/lib/analytics-data";
import { analyticsCsv, analyticsCsvName } from "@/lib/analytics-export";
import { dataParams } from "@/lib/analytics-params";
import { sampleAnalyticsInput } from "@/lib/sample-brand";
import { requireSession } from "@/server/session";

const loadFilters = createLoader(dataParams);

// The Analytics page as a CSV, one row per clip, following the same filters as the screen
// (campaign, paid, platforms, range, from, to). SAMPLE until E4: the brand's own clips only.
export async function GET(request: Request) {
  await requireSession();
  const p = loadFilters(request);
  const data = analyticsPageData(sampleAnalyticsInput({ campaign: p.campaign, paid: p.paid, platforms: p.platforms, range: p.range, from: p.from, to: p.to, compare: "off" }));
  return new Response(analyticsCsv(data), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${analyticsCsvName(data)}"`,
      "Cache-Control": "no-store",
    },
  });
}
