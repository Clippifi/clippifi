"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

// A progress ring with the value in the middle: Bionis's ScoreDonut (Watermelon UI), on our
// tokens. A faint double track, then the value arc with rounded ends. Loaded on demand.
export default function ScoreRing({
  value,
  max = 100,
  label,
  display,
  className,
}: {
  value: number;
  max?: number;
  label: string;
  display?: string;
  className?: string;
}) {
  const progress = Math.min(Math.max(value / max, 0), 1);
  const color = "var(--color-brand-500)";
  const ring = { cx: "50%", cy: "50%", startAngle: 90, endAngle: -270, dataKey: "value", stroke: "none", isAnimationActive: false } as const;
  return (
    <div className={cn("relative size-28 shrink-0", className)} role="img" aria-label={`${label}: ${display ?? value}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <Pie {...ring} data={[{ value: 1 }]} innerRadius="90%" outerRadius="100%">
            <Cell fill={color} fillOpacity={0.08} />
          </Pie>
          <Pie {...ring} data={[{ value: 1 }]} innerRadius="80%" outerRadius="90%">
            <Cell fill={color} fillOpacity={0.16} />
          </Pie>
          <Pie {...ring} data={[{ value: progress }, { value: 1 - progress }]} innerRadius="80%" outerRadius="90%" cornerRadius={10}>
            <Cell fill={color} />
            <Cell fill="transparent" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-fine text-muted-foreground">{label}</span>
        <span className="text-[1.625rem] leading-8 font-semibold tracking-[-0.02em] tabular-nums">{display ?? value}</span>
      </div>
    </div>
  );
}
