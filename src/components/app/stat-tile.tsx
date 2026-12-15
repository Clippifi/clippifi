"use client";

import * as React from "react";
import { InfoLabel } from "@/components/app/info-tip";
import { LOADING_GHOST, LoadingText, useLoading } from "@/components/app/loadable";
import { KpiTrend } from "@/components/goodui/kpi-trend";
import { NumberFlow } from "@/components/goodui/number-flow";
import { cn } from "@/lib/utils";

// The app's number tiles (DESIGN.md → Charts and number tiles): every stats group in the app uses
// these, so Analytics, Home, Earnings and Billing read the same. Tiles sit side by side split by
// hairlines (no grey boxes); numbers roll in when they come into view and the change badge pops
// (GoodUI KpiTrend). One job per tile (user, 2026-12-15): a label and its number, nothing written
// under it; the definition sits behind the label's dotted underline. A small trend line only where
// the page has no big chart (brand Home); Analytics' chart shows its trends.

export const DOLLARS: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
export const COMPACT: Intl.NumberFormatOptions = { notation: "compact", maximumFractionDigits: 1 };

function useInView<T extends Element>(ref: React.RefObject<T | null>) {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** A number that rolls up from zero the first time it is seen (screen readers get the final value). */
export function RollingNumber({ value, format, suffix, className }: { value: number; format?: Intl.NumberFormatOptions; suffix?: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(ref);
  const loading = useLoading();
  const text = `${new Intl.NumberFormat("en-US", format).format(value)}${suffix ?? ""}`;
  // Loading: the same markup (so the same height), painted over by the shimmer.
  return (
    <span ref={ref} className={cn("tabular-nums", className, loading && LOADING_GHOST)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        <NumberFlow value={seen || loading ? value : 0} format={format} locale="en-US" suffix={suffix} />
      </span>
    </span>
  );
}

export type StatTileProps = {
  label: string;
  /** Plain-words definition, behind the label's dotted underline. */
  info?: string;
  icon?: React.ReactNode;
  /** A large faded icon behind the right side of the tile (decoration only; stays while loading). */
  backdrop?: React.ReactNode;
  /** Text colour class for the backdrop icon, from the theme tokens (e.g. "text-viz-blue"). */
  backdropColor?: string;
  /** A soft corner glow (bottom right) in the backdrop colour, or neutral grey without one. Decoration only. */
  glow?: boolean;
  /** Icon chip colours, e.g. "bg-viz-blue/12 text-viz-blue"; neutral by default. */
  tone?: string;
  /** A number rolls in; words (a date, an account ending) or null ("—") show as they are. */
  value: number | string | null;
  format?: Intl.NumberFormatOptions;
  suffix?: string;
  /** Change vs the earlier period, in percent (12 = +12%). */
  delta?: number;
  /** The change badge beside the number (thin tiles, e.g. the Analytics top row). */
  deltaInline?: boolean;
  lowerIsBetter?: boolean;
  /** The change is neither good nor bad (spend): grey badge. */
  neutral?: boolean;
  /** A small trend line beside the number, for pages without a big chart (brand Home). */
  trend?: number[];
  /** The trend line's colour. */
  color?: string;
  /** md: the headline row (24px); sm: everything else (18px). */
  size?: "sm" | "md";
  className?: string;
};

export function StatTile({ label, info, icon, backdrop, backdropColor, glow, tone, value, format, suffix, delta, deltaInline, lowerIsBetter, neutral, trend, color, size = "sm", className }: StatTileProps) {
  const loading = useLoading();
  const head = (
    <>
      {icon && <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-lg [&_svg]:size-3.5", tone ?? "bg-default text-muted")}>{icon}</span>}
      {info ? <InfoLabel label={label}>{info}</InfoLabel> : <span className="truncate">{label}</span>}
    </>
  );
  return (
    <div className={cn("relative flex min-w-0 flex-col overflow-hidden bg-surface", className)}>
      {(glow || backdrop) && (
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0", backdropColor ?? "text-muted")}
          style={{ backgroundImage: "radial-gradient(circle 8rem at 100% 100%, color-mix(in oklab, currentColor 18%, transparent), transparent 70%)" }}
        />
      )}
      {backdrop && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 right-0 aspect-square h-[85%] max-w-[30%] translate-x-1/3 -translate-y-1/2 opacity-20 [mask-image:linear-gradient(to_left,black_30%,transparent_95%)] [&_svg]:size-full",
            backdropColor ?? "text-muted",
          )}
        >
          {backdrop}
        </span>
      )}
      {typeof value === "number" ? (
        <KpiTrend
          label={head}
          value={value}
          format={format}
          suffix={suffix}
          delta={delta}
          deltaInline={deltaInline}
          deltaDecimals={Math.abs(delta ?? 0) >= 10 ? 0 : 1}
          invertDelta={lowerIsBetter}
          neutralDelta={neutral}
          loading={loading}
          data={trend && trend.length > 1 ? trend : undefined}
          color={color}
          layout="stack"
          size={size}
          className="relative rounded-none bg-transparent!"
        />
      ) : (
        <div className={cn("relative flex min-w-0 flex-col p-4", size === "sm" ? "gap-1" : "gap-1.5")}>
          <LoadingText className="flex min-w-0 items-center gap-1.5 text-sm text-muted">{head}</LoadingText>
          <LoadingText className={cn("truncate leading-none font-semibold tabular-nums", size === "sm" ? "text-section" : "text-page")}>{value ?? "—"}</LoadingText>
        </div>
      )}
    </div>
  );
}

/** Two numbers that belong together (eCPM beside CPM) in one cell of a group, split by a hairline. */
export function StatPair({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid min-w-0 grid-cols-2 gap-px bg-separator", className)}>{children}</div>;
}

const COLS = { 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4" } as const;

/**
 * A group of tiles split by hairlines. "card": its own white card (Analytics). "band": the bottom
 * band of a card such as MoneyHero, edge to edge under a hairline. "inset": inside a card or
 * dialog, drawn with a soft outline. A lone last tile in an odd row
 * spans the row instead of leaving a hole.
 */
export function StatTiles({ children, columns = 4, variant = "band", className }: { children: React.ReactNode; columns?: 2 | 3 | 4; variant?: "card" | "band" | "inset"; className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-px overflow-hidden bg-separator",
        COLS[columns],
        columns !== 2 && "[&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1",
        variant === "card" ? "rounded-card shadow-surface" : variant === "inset" ? "rounded-inner ring-1 ring-separator" : "border-t border-separator",
        className,
      )}
    >
      {children}
    </div>
  );
}
