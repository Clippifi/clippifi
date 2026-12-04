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
    <div className={cn("relative flex min-w-0 flex-col gap-1 px-4 first:pl-0 sm:px-5", className)}>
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
 * The strip under a hero figure (Origin UI's divided stats grid): one surface, split by hairlines,
 * nothing boxed. Two columns on phones, four from lg.
 */
export function StatTiles({ children }: { children: React.ReactNode }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-y-5 border-t border-hairline pt-5 lg:grid-cols-4",
        // A hairline between columns: after the 1st of each pair on phones, after all but the last on lg.
        "*:before:absolute *:before:inset-y-1 *:before:left-0 *:before:w-px *:before:bg-hairline",
        "*:odd:before:hidden *:odd:pl-0 lg:*:not-first:pl-5 lg:*:not-first:before:block",
      )}
    >
      {children}
    </dl>
  );
}
