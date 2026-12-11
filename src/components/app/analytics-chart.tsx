"use client";

import { Area, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCompact, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AnalyticsChartPoint = { day: string; value: number; before?: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (day: string) => (day ? `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}` : "");

// The Analytics chart: one number over time as a soft area, with the comparison period drawn as a
// faint dashed line on the same days (day N against day N before). Loaded on demand (next/dynamic).
export default function AnalyticsChart({
  data,
  label,
  money = false,
  compare = false,
  kind = "area",
  className,
}: {
  data: AnalyticsChartPoint[];
  label: string;
  money?: boolean;
  compare?: boolean;
  /** Bars suit small whole counts (posts per day); the area suits views and money. */
  kind?: "area" | "bar";
  className?: string;
}) {
  const format = (v: number) => (money ? formatUSD(v) : formatCompact(v));
  const config = {
    value: { label, color: "var(--foreground)" },
    before: { label: "Before", color: "var(--muted-foreground)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-64 w-full sm:h-72", className)}>
      <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="analytics-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.32} />
            <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--hairline)" strokeDasharray="3 4" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={40} tickFormatter={dayLabel} />
        <YAxis orientation="right" tickLine={false} axisLine={false} width={48} allowDecimals={money || kind === "area"} tickFormatter={(v) => format(Number(v))} />
        <ChartTooltip
          cursor={{ stroke: "var(--hairline)" }}
          content={
            <ChartTooltipContent
              indicator="line"
              labelFormatter={(_, payload) => dayLabel(String(payload?.[0]?.payload?.day ?? ""))}
              formatter={(value, name) => (
                <span className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">{name === "before" ? "Before" : label}</span>
                  <span className="font-semibold tabular-nums">{format(Number(value))}</span>
                </span>
              )}
            />
          }
        />
        {compare && <Line dataKey="before" type="monotone" stroke="var(--color-before)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />}
        {kind === "bar" ? (
          <Bar dataKey="value" fill="var(--color-value)" fillOpacity={0.75} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
        ) : (
          <Area dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2.25} fill="url(#analytics-fill)" isAnimationActive={false} />
        )}
      </ComposedChart>
    </ChartContainer>
  );
}
