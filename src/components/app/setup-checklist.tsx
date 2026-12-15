import Link from "next/link";
import { LoadingButton, LoadingText } from "@/components/app/loadable";
import { CheckCircle } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SetupStep = { label: string; done: boolean; action?: { href: string; label: string } };

/**
 * "Finish setting up" on creator Home: the steps to a first payout, done ones ticked (green = done).
 * Only the first open step gets a button, so there's always one obvious next thing to do. Gone once
 * every step is done.
 */
export function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);
  return (
    <section aria-labelledby="setup-title" className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <header className="flex items-baseline justify-between gap-3">
        <LoadingText as="h2" id="setup-title" className="text-subhead font-semibold">
          Finish setting up
        </LoadingText>
        <LoadingText className="text-small text-muted tabular-nums">
          {doneCount} of {steps.length}
        </LoadingText>
      </header>
      <ol className="flex flex-col">
        {steps.map((s, i) => (
          <li key={s.label} className="flex min-h-12 items-center gap-3 py-1.5">
            {s.done ? (
              // The icon says "done" to screen readers (no hidden words, so copying gives just the step).
              <span role="img" aria-label="Done" className="flex shrink-0">
                <CheckCircle weight="fill" className="size-6 text-success" />
              </span>
            ) : (
              <span role="img" aria-label="To do" className={cn("size-6 shrink-0 rounded-full border-2", i === next ? "border-foreground" : "border-separator")} />
            )}
            <LoadingText className={cn("min-w-0 flex-1 text-body", s.done ? "text-muted" : "font-medium")}>
              {s.label}
            </LoadingText>
            {i === next && s.action && (
              <LoadingButton>
                <Button variant="brand" size="sm" asChild>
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
