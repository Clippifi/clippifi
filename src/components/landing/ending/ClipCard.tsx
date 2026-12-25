"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion, useSpring } from "motion/react";
import DotField from "@/components/landing/texture/DotField";
import { Copy, Melt } from "./parts";

// The logo's own line. It is drawn twice, behind and in front of the paper; the front copy leaves out the long left side.
const LOGO = "M9.5 110.85L55.6 31C65.5 13.9 86.4 7.45 102.3 16.64C118.24 25.83 123.13 47.16 113.25 64.27L95.16 95.6C90.24 104.13 79.82 107.33 71.89 102.75C63.96 98.17 61.52 87.55 66.45 79.02L84.53 47.7";

function Wire({ front = false }: { front?: boolean }) {
  return (
    <svg viewBox="0 0 132 145" fill="none" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible">
      <clipPath id="clip-front">
        <path d="M102.5 -20H220V220H-32Z" />
      </clipPath>
      <g clipPath={front ? "url(#clip-front)" : undefined}>
        <path d={LOGO} stroke="#1f1f1e" strokeWidth="19" />
        <path d={LOGO} stroke="#383836" strokeWidth="15" />
        <path d={LOGO} stroke="#6d6d69" strokeWidth="4" transform="translate(-3 -3)" />
        <path d={LOGO} stroke="#b9b9b4" strokeWidth="1.2" transform="translate(-4 -4)" />
      </g>
    </svg>
  );
}

// Fine paper fibre, drawn by the browser: no picture to load.
const PAPER = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.15  0 0 0 1.1 -0.42"/></filter><rect width="240" height="240" filter="url(#p)"/></svg>')}")`;

/** Ending A: the logo is a paperclip, so it clips the invitation. */
export default function ClipCard({ privateBeta }: { privateBeta: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const on = seen || reduce;
  // The card leans a little towards the pointer, like a card on a desk being pressed.
  const rotateX = useSpring(0, { stiffness: 120, damping: 16 });
  const rotateY = useSpring(0, { stiffness: 120, damping: 16 });
  const lean = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -5);
    rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 6);
  };
  const rest = () => {
    rotateX.set(0);
    rotateY.set(0);
  };
  const slide = {
    initial: false as const,
    animate: on ? { x: 0, y: 0, opacity: 1 } : { x: 130, y: -225, opacity: 0 },
    transition: { type: "spring" as const, stiffness: 120, damping: 15, delay: 0.25, opacity: { duration: 0.2, delay: 0.25 } },
  };
  const place = "pointer-events-none absolute -top-14 right-2 h-44 w-40 sm:-top-24 sm:right-10 sm:h-72 sm:w-[16.4rem]";
  return (
    <section className="relative">
      <Melt />
      <div className="bg-brand px-4 pt-14 pb-section sm:px-6 sm:pt-24">
        <motion.div ref={ref} onPointerMove={lean} onPointerLeave={rest} style={{ rotateX, rotateY, transformPerspective: 1100 }} initial={false} animate={{ rotate: on ? [-2, -3.6, -1.6, -2] : -2 }} transition={{ duration: 0.7, delay: 0.55 }} className="relative mx-auto max-w-[46rem]">
          <motion.div aria-hidden {...slide} className={place}>
            <Wire />
          </motion.div>
          <div className="relative isolate rounded-card bg-linear-to-br from-white to-[#f7f5ee] px-6 pt-36 pb-10 shadow-[0_2.5rem_5rem_-1.5rem_rgb(90_70_0/0.45),0_0.25rem_0.75rem_rgb(90_70_0/0.15)] sm:p-16 sm:pt-20">
            <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-card">
              <div className="absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_100%,color-mix(in_oklab,var(--color-brand)_42%,transparent),transparent_70%)]" />
              <DotField touch from={[1, 1]} reach={0.78} color="#ffd400" />
              <div className="absolute inset-0 opacity-30 mix-blend-multiply" style={{ backgroundImage: PAPER, backgroundSize: "15rem" }} />
            </div>
            <Copy privateBeta={privateBeta} className="max-w-[30rem] [&_fieldset]:justify-start [&_fieldset_span]:bg-white [&_input[type=email]]:bg-[#efede6] [&_input[type=email]]:hover:bg-[#e9e7df]!" />
          </div>
          <motion.div aria-hidden {...slide} className={`${place} drop-shadow-[0.4rem_0.7rem_0.5rem_rgb(0_0_0/0.25)]`}>
            <Wire front />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
