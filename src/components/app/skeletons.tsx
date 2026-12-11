import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Loading shapes built from the real surfaces (DESIGN.md → Loading): white card shells and grey inner
// boxes, with placeholder lines where text and numbers go. Every route's loading.tsx is assembled from
// these, so each section of a page shows its own placeholder in its own place, and nothing jumps when
// the content arrives. One shimmer sweeps every block at once (globals.css → .skeleton-shimmer).

/** The page frame while it loads: announces "Loading" once, stacks sections like the real page. */
export function SkeletonPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy aria-label="Loading" className={cn("flex flex-col gap-6", className)}>
      {children}
    </div>
  );
}

/** A text or number placeholder. Height follows the text it stands in for (h-3 ≈ 12px text, h-4 ≈ 14px). */
export function SkeletonLine({ className }: { className?: string }) {
  return <Skeleton className={cn("h-3.5 w-24 rounded-md", className)} />;
}

/** PageHeader: the title, then the sample-data chip most pages show under it. */
export function SkeletonHeader({ chip = true, action = false }: { chip?: boolean; action?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 pt-2">
      <div className="flex flex-col gap-2.5">
        <SkeletonLine className="h-7 w-44" />
        {chip && <SkeletonLine className="h-6 w-44 rounded-full" />}
      </div>
      {action && <SkeletonLine className="h-9 w-32 rounded-full" />}
    </div>
  );
}

/** A section title above a card ("Your campaigns", "Credits and withdrawals"), with an optional link. */
export function SkeletonSectionTitle({ link = false }: { link?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <SkeletonLine className="h-5 w-36" />
      {link && <SkeletonLine className="h-3.5 w-16" />}
    </div>
  );
}

/** The white card itself (real surface, real shadow); placeholders go inside. */
export function SkeletonCard({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3 rounded-card bg-surface p-4", className)}>{children}</div>;
}

/** A grey box inside a card, as the real stat boxes and rows are. */
export function SkeletonBox({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-2 rounded-inner bg-surface-secondary p-4", className)}>{children}</div>;
}

/** A stat box: label, number, one supporting line. */
export function SkeletonStat({ className }: { className?: string }) {
  return (
    <SkeletonBox className={className}>
      <SkeletonLine className="h-3 w-16" />
      <SkeletonLine className="h-5 w-20" />
      <SkeletonLine className="h-3 w-24" />
    </SkeletonBox>
  );
}

/** The one main number of a card (balance, lifetime earned) with its label and button. */
export function SkeletonHero({ button = true }: { button?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-2.5">
        <SkeletonLine className="h-3.5 w-28" />
        <SkeletonLine className="h-9 w-40" />
      </div>
      {button && <SkeletonLine className="h-9 w-32 rounded-full max-sm:hidden" />}
    </div>
  );
}

/** A list row inside a card: thumbnail or icon, two lines, a value on the right. */
export function SkeletonRow({ thumb = "size-10", value = true }: { thumb?: string; value?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-inner bg-surface-secondary px-3 py-2.5">
      <Skeleton className={cn("shrink-0 rounded-xl", thumb)} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <SkeletonLine className="h-3.5 w-3/5" />
        <SkeletonLine className="h-3 w-2/5" />
      </div>
      {value && <SkeletonLine className="h-3.5 w-14 shrink-0" />}
    </div>
  );
}

/** Tabs: a segmented track of pills, or underline tabs over a rule. */
export function SkeletonTabs({ count = 4, variant = "segmented" }: { count?: number; variant?: "segmented" | "underline" }) {
  if (variant === "underline") {
    return (
      <div className="flex gap-6 border-b border-border pb-2.5">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonLine key={i} className="h-4 w-16" />
        ))}
      </div>
    );
  }
  return (
    <div className="flex w-fit gap-1 rounded-3xl bg-fill p-1">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-8 w-16 rounded-3xl" />
      ))}
    </div>
  );
}

/** A chart area: a headline number over a plot. */
export function SkeletonChart({ className }: { className?: string }) {
  return (
    <SkeletonCard className={className}>
      <div className="flex items-center justify-between gap-3">
        <SkeletonLine className="h-5 w-24" />
        <SkeletonLine className="h-8 w-40 rounded-full" />
      </div>
      <Skeleton className="h-56 w-full rounded-inner sm:h-64" />
    </SkeletonCard>
  );
}

/** A campaign as a wide row (brand Campaigns, creator Home): artwork, title, amounts, budget bar. */
export function SkeletonCampaignRow({ actions = true }: { actions?: boolean }) {
  return (
    <SkeletonCard className="flex-row items-center gap-4 p-2 pr-4">
      <Skeleton className="aspect-video w-28 shrink-0 rounded-2xl sm:w-24" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <SkeletonLine className="h-3 w-32" />
        <SkeletonLine className="h-4 w-3/5" />
        <SkeletonLine className="h-3 w-20" />
        <Skeleton className="h-1.5 w-full max-w-56 rounded-full" />
      </div>
      {actions && <SkeletonLine className="h-9 w-24 shrink-0 rounded-full max-sm:hidden" />}
    </SkeletonCard>
  );
}
