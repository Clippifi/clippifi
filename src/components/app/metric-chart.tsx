"use client";

import { Line, LineChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCompact } from "@/lib/format";
import { LAUNCH_TIME_ZONE } from "@/lib/site";
import { cn } from "@/lib/utils";

export type ClipPoint = { day: string; views: number };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", hour12: true, timeZone: LAUNCH_TIME_ZONE });

// One clip's view curve since it was submitted: a single calm line (the shadcn line chart
// pattern). A dashed line marks the campaign's minimum and a dot marks where the clip started
// earning. Likes, comments and shares are plain numbers beside it. Loaded on demand (next/dynamic).
export default function MetricChart({
  data,
  threshold,
  interactive = true,
  className,
}: {
  data: ClipPoint[];
  /** The minimum views a clip needs before it earns. */
  threshold?: number;
  /** Tooltip on hover (desktop); phones get none. */
  interactive?: boolean;
  className?: string;
}) {
  const config = { views: { label: "Views", color: "var(--foreground)" } } satisfies ChartConfig;
  const line = threshold;
  const crossed = line === undefined ? undefined : data.find((p) => p.views >= line);
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-40 w-full", className)}>
      <LineChart data={data} margin={{ top: 10, right: 6, left: 6, bottom: 4 }}>
        <XAxis dataKey="day" hide />
        <YAxis hide domain={[0, (max: number) => Math.max(max, line ? line * 1.15 : 0, 1)]} />
        {interactive && (
          <ChartTooltip
            cursor={{ stroke: "var(--hairline)" }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, payload) => when(String(payload?.[0]?.payload?.day ?? ""))}
                formatter={(value) => (
                  <span className="font-semibold tabular-nums">
                    {formatCompact(Number(value))} views
                  </span>
                )}
              />
            }
          />
        )}
        {line !== undefined && <ReferenceLine y={line} stroke="var(--muted-foreground)" strokeOpacity={0.55} strokeDasharray="4 4" />}
        <Line
          dataKey="views"
          type="monotone"
          stroke="var(--color-views)"
          strokeOpacity={0.72}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 3.5 }}
          isAnimationActive={false}
        />
        {crossed && <ReferenceDot x={crossed.day} y={crossed.views} r={4} fill="var(--foreground)" stroke="var(--card)" strokeWidth={2} />}
      </LineChart>
    </ChartContainer>
  );
}
