"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCompact, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

export type TrendPoint = { day: string; value: number };
export type TrendUnit = "views" | "cents";

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const formatValue = (value: number, unit: TrendUnit) => (unit === "cents" ? formatUSD(value) : `${formatCompact(value)} views`);

// One number over time (views or money), as a soft area or as daily bars (the bar style follows
// Bionis's breakdown chart: a pale column with a solid cap). Loaded on demand (next/dynamic) so
// the chart library never slows the page.
export default function TrendChart({
  data,
  unit = "views",
  kind = "area",
  className,
}: {
  data: TrendPoint[];
  unit?: TrendUnit;
  kind?: "area" | "bar" | "spark";
  className?: string;
}) {
  const config = { value: { label: unit === "cents" ? "Spent" : "Views", color: "var(--color-brand-500)" } } satisfies ChartConfig;
  const tooltip = (
    <ChartTooltip
      cursor={false}
      content={
        <ChartTooltipContent
          indicator="line"
          labelFormatter={(_, payload) => dayLabel(String(payload?.[0]?.payload?.day ?? ""))}
          formatter={(value) => <span className="font-semibold tabular-nums">{formatValue(Number(value), unit)}</span>}
        />
      }
    />
  );
  if (kind === "spark") {
    // The shape over the range at a glance: no axes, grid or tooltip.
    return (
      <ChartContainer config={config} className={cn("aspect-auto h-9 w-20", className)}>
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={`spark-fill-${unit}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area isAnimationActive={false} dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={1.75} fill={`url(#spark-fill-${unit})`} />
        </AreaChart>
      </ChartContainer>
    );
  }
  if (kind === "bar") {
    return (
      <ChartContainer config={config} className={cn("aspect-auto h-48 w-full", className)}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--hairline)" strokeDasharray="3 4" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={48} tickFormatter={dayLabel} />
          {tooltip}
          <Bar dataKey="value" fill="var(--color-value)" fillOpacity={0.28} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    );
  }
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-48 w-full", className)}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id={`trend-fill-${unit}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-value)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--color-value)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--hairline)" strokeDasharray="3 4" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={48} tickFormatter={dayLabel} />
        {tooltip}
        <Area isAnimationActive={false} dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2.5} fill={`url(#trend-fill-${unit})`} />
      </AreaChart>
    </ChartContainer>
  );
}
