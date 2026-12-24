import { cn } from "@/lib/utils";

/**
 * A row that drifts sideways for ever (21st.dev: shadcnspace/fashion-video-marquee). The children repeat
 * so there is never a gap; only the first set is read out. It holds still under the pointer, and turns
 * into a row you scroll by hand for people who switch motion off.
 */
export function Marquee({
  children,
  reverse = false,
  repeat = 3,
  className,
}: {
  children: React.ReactNode;
  reverse?: boolean;
  repeat?: number;
  className?: string;
}) {
  return (
    <div className={cn("group overflow-hidden [--duration:60s] [--gap:1rem] motion-reduce:overflow-x-auto", className)}>
      {/* One moving track, not one per set: separate animations can start a moment apart and leave uneven gaps. */}
      <div
        style={{ "--sets": repeat } as React.CSSProperties}
        className={cn(
          "flex w-max gap-(--gap) animate-[marquee-loop_var(--duration)_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none",
          reverse && "[animation-direction:reverse]",
        )}
      >
        {Array.from({ length: repeat }, (_, i) => (
          <div key={i} aria-hidden={i > 0} className="flex shrink-0 gap-(--gap)">
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
