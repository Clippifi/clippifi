import { createLoader, parseAsStringLiteral } from "nuqs/server";
import { analyticsPageData } from "@/lib/analytics-data";
import { creatorsCsv, creatorsCsvName } from "@/lib/analytics-export";
import { dataParams } from "@/lib/analytics-params";
import { RANGE_PRESETS } from "@/lib/date-range";
import { sampleAnalyticsInput } from "@/lib/sample-brand";
import { requireSession } from "@/server/session";

const loadFilters = createLoader({ ...dataParams, range: parseAsStringLiteral(RANGE_PRESETS).withDefault("all") });

// The Creators page as a CSV, for the same filters (all time by default). SAMPLE until E4.
export async function GET(request: Request) {
  await requireSession();
  const p = loadFilters(request);
  const data = analyticsPageData(sampleAnalyticsInput({ campaign: p.campaign, paid: p.paid, platforms: p.platforms, range: p.range, from: p.from, to: p.to, compare: "off" }));
  return new Response(creatorsCsv(data), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${creatorsCsvName(data)}"`,
      "Cache-Control": "no-store",
    },
  });
}
