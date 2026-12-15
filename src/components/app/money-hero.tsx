import { isValidElement } from "react";
import { LoadingButton, LoadingText } from "@/components/app/loadable";
import { DOLLARS, RollingNumber } from "@/components/app/stat-tile";
import { cn } from "@/lib/utils";

// The hero card of Home, Earnings and Billing: a label, the big money figure (the screen's one 36px
// number, always USD; local amounts appear only inside Withdraw), its action on the right, and its
// supporting numbers as a hairline-split band along the bottom (StatTiles, variant "band").
const fullOnPhone = (node: React.ReactNode) =>
  isValidElement<{ className?: string }>(node) && /(^|\s)w-full(\s|$)/.test(node.props.className ?? "");

export function MoneyHero({
  label,
  amount,
  cents,
  estimate,
  action,
  children,
  className,
}: {
  label: string;
  /** The figure as text; pass `cents` instead to have it roll in. */
  amount?: string;
  cents?: number;
  estimate?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col overflow-hidden rounded-card bg-surface", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-4 p-4 [&>*:last-child:not(:first-child)]:shrink-0">
        <div className="min-w-0">
          <LoadingText as="p" className="text-small font-medium text-muted">{label}</LoadingText>
          <p className="mt-1 text-hero leading-[2.5rem] font-semibold tabular-nums sm:leading-[2.75rem]">
            {cents === undefined ? amount : <RollingNumber value={cents / 100} format={DOLLARS} />}
          </p>
          {estimate && <p className="mt-1 text-caption text-muted tabular-nums">{estimate}</p>}
        </div>
        {/* Loading: the pill takes the action's own width (full width on phones when the button is). */}
        {action && <LoadingButton className={fullOnPhone(action) ? "w-full sm:w-fit" : undefined}>{action}</LoadingButton>}
      </div>
      {children}
    </section>
  );
}
