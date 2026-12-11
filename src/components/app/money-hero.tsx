import { cn } from "@/lib/utils";

// The hero card of Home and Earnings: a label, the big money figure (always USD; local
// amounts appear only inside Withdraw, once the payout method is known), its action on
// the right, and supporting stats below.
export function MoneyHero({
  label,
  amount,
  estimate,
  action,
  children,
  className,
}: {
  label: string;
  amount: string;
  estimate?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-5 rounded-card bg-surface p-4 sm:p-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-4 [&>*:last-child:not(:first-child)]:shrink-0">
        <div className="min-w-0">
          <p className="text-small font-medium text-muted">{label}</p>
          <p className="mt-1 text-hero leading-[2.5rem] font-semibold tabular-nums sm:text-hero sm:leading-[2.75rem]">{amount}</p>
          {estimate && <p className="mt-1 text-caption text-muted tabular-nums">{estimate}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
