import Link from "next/link";
import { InfoLabel } from "@/components/app/info-tip";
import { LoadingText } from "@/components/app/loadable";
import { ChevronRight, Warning } from "@/components/icons";
import { cn } from "@/lib/utils";

/** A Home card: icon and title on a hairline header, then its content. */
export function HomeCard({ icon, title, aside, flush, className, children }: { icon: React.ReactNode; title: string; aside?: React.ReactNode; flush?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col overflow-hidden rounded-card bg-surface", className)}>
      <header className="flex items-center justify-between gap-3 border-b border-separator px-4 py-3">
        <LoadingText as="h2" className="flex items-center gap-2 text-small font-medium [&_svg]:size-4 [&_svg]:text-muted">
          {icon}
          {title}
        </LoadingText>
        {typeof aside === "string" ? <LoadingText className="text-caption text-muted">{aside}</LoadingText> : aside}
      </header>
      <div className={cn("flex flex-1 flex-col", !flush && "p-4")}>{children}</div>
    </section>
  );
}

export type Need = { label: string; n: number; href: string; info: string };

/**
 * What needs this person now, on both Homes: each count links to the place that clears it; zero is
 * muted. Four sit 2 × 2; three are rows on phones and one line of three on wider screens.
 */
export function NeedsAttention({ needs, className }: { needs: Need[]; className?: string }) {
  const three = needs.length === 3;
  return (
    <HomeCard icon={<Warning />} title="Needs attention" flush className={className}>
      <ul className={cn("grid flex-1 gap-px bg-separator", three ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2")}>
        {needs.map((c) => (
          <li
            key={c.label}
            className={cn("relative flex justify-between gap-2 bg-surface p-4", three ? "items-center sm:min-h-22 sm:flex-col sm:items-stretch" : "min-h-22 flex-col")}
          >
            <LoadingText className="relative z-10 w-fit text-small text-muted">
              <InfoLabel label={c.label}>{c.info}</InfoLabel>
            </LoadingText>
            {c.n > 0 ? (
              <Link href={c.href} aria-label={`${c.label}: ${c.n}`} className="flex items-center justify-between gap-2 outline-none after:absolute after:inset-0 hover:after:bg-foreground/3 focus-visible:after:ring-2 focus-visible:after:ring-focus/50 focus-visible:after:ring-inset">
                <LoadingText className="text-page leading-none font-semibold tabular-nums">{c.n}</LoadingText>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            ) : (
              <LoadingText className="text-page leading-none font-semibold text-muted/60 tabular-nums">0</LoadingText>
            )}
          </li>
        ))}
      </ul>
    </HomeCard>
  );
}
