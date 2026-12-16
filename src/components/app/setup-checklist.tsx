import Link from "next/link";
import { LoadingButton, LoadingText } from "@/components/app/loadable";
import { Check } from "@/components/icons";
import { Button } from "@/components/ui/button";

export type SetupStep = { label: string; helper: string; done: boolean; action?: { href: string; label: string } };

/**
 * "Finish setting up" on creator Home: the steps to a first payout. Done steps get a check in a
 * success-tinted circle and muted text; open steps a helper line and their action on the right.
 * Gone once every step is done.
 */
// Not shown until the engine stores joins and clips (E2/E3); then it goes back on creator Home.
export function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  return (
    <section aria-labelledby="setup-title" className="flex flex-col gap-1 rounded-card bg-surface p-4">
      <header className="flex items-baseline justify-between gap-3 pb-1">
        <LoadingText as="h2" id="setup-title" className="text-subhead font-semibold">
          Finish setting up
        </LoadingText>
        <LoadingText className="text-small text-muted tabular-nums">
          {doneCount} of {steps.length} done
        </LoadingText>
      </header>
      <ol className="flex flex-col divide-y divide-separator">
        {steps.map((s) => (
          <li key={s.label} className="flex min-h-14 items-center gap-3 py-2.5">
            {s.done ? (
              <span role="img" aria-label="Done" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground">
                <Check className="size-4" />
              </span>
            ) : (
              <span role="img" aria-label="To do" className="size-7 shrink-0 rounded-full border-2 border-separator" />
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <LoadingText className={s.done ? "text-body text-muted" : "text-body font-medium"}>{s.label}</LoadingText>
              {!s.done && <LoadingText className="text-small text-muted">{s.helper}</LoadingText>}
            </span>
            {!s.done && s.action && (
              <LoadingButton>
                <Button variant="brand" size="sm" asChild className="shrink-0">
                  <Link href={s.action.href}>{s.action.label}</Link>
                </Button>
              </LoadingButton>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
