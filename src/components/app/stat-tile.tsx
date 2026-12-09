import { cn } from "@/lib/utils";

// One figure in a stats strip: label first, then the number, then one line of context (the
// order every dashboard library uses: shadcn section cards, Tremor KPI cards, Origin UI stats grid).
// No tinted icon chips: a small muted icon beside the label is enough to scan by.
export function StatTile({
  icon,
  label,
  value,
  hint,
  className,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 rounded-inner bg-muted p-4", className)}>
      <dt className="flex min-w-0 items-center gap-1.5 text-small text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:opacity-70">
        {icon}
        <span className="truncate">{label}</span>
      </dt>
      <dd className="text-stat font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums">{value}</dd>
      {hint && <dd className="truncate text-caption text-muted-foreground">{hint}</dd>}
    </div>
  );
}

/**
 * The figures under a hero number: each in its own soft box (inner shade), with a small gap
 * between them, never split by lines (user, 2026-12-09). Two columns on phones, four from lg.
 */
export function StatTiles({ children }: { children: React.ReactNode }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4",
      )}
    >
      {children}
    </dl>
  );
}
