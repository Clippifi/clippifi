"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { NumberFlow } from "@/components/goodui/number-flow";
import { Eye } from "@/components/icons";
import { Marquee } from "@/components/ui/marquee";
import { CLIPS, USD, earned, type LandingClip } from "./clips";
import { ClipVideo } from "./clip-video";

const TOP = [CLIPS.creator, CLIPS.mop, CLIPS.skincare, CLIPS.ramen, CLIPS.gym, CLIPS.street, CLIPS.talk];
const BOTTOM = [CLIPS.dance, CLIPS.mic, CLIPS.dessert, CLIPS.phone, CLIPS.ladle, CLIPS.drums, CLIPS.ringlight];

/** Landing section 2 (user's pick, 2026-12-24): a wall of clips drifting past, all earning at once. */
export default function ClipWall() {
  return (
    <section className="overflow-hidden pt-[calc(var(--spacing-section)*0.7)] pb-section">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16 lg:px-8">
        <h2 className="text-display font-semibold text-foreground">
          Views in.
          <br />
          Money out.
        </h2>
        <p className="max-w-[25rem] text-lede text-pretty text-muted-foreground lg:pb-1.5">
          Pick a campaign, post your clip, and every real view adds to what you&apos;ve earned.
        </p>
      </div>
      {/* Both ends melt into the page, so the wall reads narrower than the screen. */}
      <div className="mt-head flex flex-col gap-4 mask-x-from-90% mask-x-to-100% lg:mask-x-from-72% lg:mask-x-to-94%">
        <Marquee className="[--duration:80s]">
          {TOP.map((clip, i) => (
            <WallClip key={clip.id} clip={clip} order={i} />
          ))}
        </Marquee>
        <Marquee reverse className="[--duration:95s]">
          {BOTTOM.map((clip, i) => (
            <WallClip key={clip.id} clip={clip} order={i + 3} />
          ))}
        </Marquee>
      </div>
    </section>
  );
}

function WallClip({ clip, order }: { clip: LandingClip; order: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [views, setViews] = useState(clip.views);

  // Each clip keeps its own pace, so the wall never ticks all at once. Bigger clips climb faster.
  useEffect(() => {
    if (!inView || reduce) return;
    const timer = setInterval(() => setViews((v) => v + Math.round(clip.views * (0.002 + Math.random() * 0.004))), 1300 + (order % 5) * 370);
    return () => clearInterval(timer);
  }, [inView, reduce, clip.views, order]);

  return (
    <div ref={ref} className="relative aspect-9/16 h-[clamp(20rem,31svh,26rem)] shrink-0 overflow-hidden rounded-card bg-muted">
      <ClipVideo clip={clip} play={inView} />
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-linear-to-t from-black/70 to-transparent p-3 pt-14 text-sm font-semibold text-white">
        <span className="flex items-center gap-1.5">
          <Eye className="size-4" />
          <NumberFlow value={views} />
        </span>
        <span className="rounded-full bg-brand px-2 py-0.5 text-brand-foreground">
          <NumberFlow value={earned(views)} format={USD} />
        </span>
      </div>
    </div>
  );
}
