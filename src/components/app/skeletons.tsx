import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Building blocks for loading screens, for the parts of a page that have no loading-aware
// component yet (review cards, clip cards, rounds, the big chart). Prefer the real component inside
// <LoadingProvider> (components/app/loadable.tsx): headers, number tiles, hero cards, campaign rows
// and cards, rails and brand Home all draw their own skeleton at their exact size. One shimmer
// sweeps every block at once (globals.css → .skeleton-shimmer).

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
