"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import DotField from "@/components/landing/texture/DotField";
import { FilmStrip, FriendChat, RecordPlayer, Sticker } from "./objects";

/** Landing section 4: a bento of objects, one per kind of campaign. No clips here; they belong to the wall and section 3. */
export default function CampaignKinds({ dots = false }: { dots?: boolean }) {
  const grid = useRef<HTMLDivElement>(null);
  const inView = useInView(grid, { amount: 0.2 });
  const reduce = useReducedMotion();
  // The boxes take turns, so only one of them replays at a time. The record simply keeps spinning.
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const timer = setTimeout(() => setTurn((t) => t + 1), 4200);
    return () => clearTimeout(timer);
  }, [inView, reduce, turn]);
  const plays = (place: number) => Math.floor((turn + 2 - place) / 3);

  return (
    <section id="campaigns" className="scroll-mt-20 overflow-hidden py-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-title font-semibold text-foreground">
          Four kinds
          <br />
          of campaigns.
        </h2>
        <div ref={grid} className="mt-head grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[22.5rem_22.5rem]">
          <Tile
            title="Clipping"
            text="They cut your podcast or stream into the moments people actually watch."
            play={plays(0)}
            className="bg-[radial-gradient(120%_140%_at_100%_100%,color-mix(in_oklab,var(--color-brand)_60%,white),color-mix(in_oklab,var(--color-brand)_22%,white)_55%,color-mix(in_oklab,var(--color-brand)_12%,white))] text-black md:col-span-2"
            texture={dots && <DotField from={[1, 1]} reach={0.62} color="rgb(255 200 0 / 0.55)" />}
            object="max-w-[18rem] pt-8 sm:mr-4 sm:ml-auto sm:max-w-[25rem] sm:pt-12"
          >
            <FilmStrip />
          </Tile>
          <Tile
            title="UGC"
            text="They film your product the way they'd tell a friend about it."
            play={plays(1)}
            className="bg-[linear-gradient(200deg,#f6f4ec,#e6e3d9)] text-black md:col-span-2 lg:col-span-1 lg:row-span-2"
            object="max-w-[20rem]"
          >
            <FriendChat />
          </Tile>
          <Tile
            title="Sound"
            text="They put your song under their videos."
            play={0}
            className="bg-[linear-gradient(140deg,color-mix(in_oklab,var(--color-brand)_75%,white),var(--color-brand)_60%)] text-black"
            texture={dots && <DotField rings from={[0.44, 0.7]} reach={0.62} color="rgb(0 0 0 / 0.2)" />}
            object="max-w-[13.5rem]"
          >
            <RecordPlayer />
          </Tile>
          <Tile
            title="Logo"
            text="They put your logo where people are already looking."
            play={plays(2)}
            className="bg-[radial-gradient(110%_130%_at_100%_0%,#666663,var(--color-ink)_62%)] text-white"
            texture={dots && <DotField from={[1, 0]} reach={0.8} color="rgb(255 255 255 / 0.12)" />}
            object="max-w-[14rem]"
          >
            <Sticker />
          </Tile>
        </div>
      </div>
    </section>
  );
}

type TileProps = { title: string; text: string; play: number; className: string; object: string; texture?: React.ReactNode; children: React.ReactNode };

/** The object starts when its box is first seen, and starts over each time `play` goes up. */
function Tile({ title, text, play, className, object, texture, children }: TileProps) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.35, once: true });
  return (
    <div ref={ref} className={`relative isolate flex min-h-[20rem] flex-col overflow-hidden rounded-card p-5 sm:p-8 ${className}`}>
      {texture && <div className="absolute inset-0 -z-10">{texture}</div>}
      <h3 className="text-2xl leading-tight font-semibold tracking-tight lg:text-[1.75rem]">{title}</h3>
      <p className="mt-2 max-w-[24rem] text-base text-pretty opacity-75 sm:text-lede">{text}</p>
      <div aria-hidden className="flex flex-1 items-center justify-center pt-6">
        <div className={`w-full ${object}`}>
          <AnimatePresence mode="wait">
            {seen && (
              <motion.div key={play} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: "easeOut" }}>
                {children}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
