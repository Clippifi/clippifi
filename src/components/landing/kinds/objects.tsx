"use client";
/* eslint-disable clippifi/radius-tokens -- drawn objects, not interface boxes: their corners are a share of
   their own size so they keep their shape at every scale. */

import { useEffect } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Logo from "@/components/Logo";

// One object per kind of campaign, all drawn by the same hand: charcoal, white and brand yellow, lit from
// the top left, soft shadow falling to the bottom right.
const SHADOW = "drop-shadow-[0_1.5rem_2rem_rgb(0_0_0/0.22)]";
const EASE = [0.6, 0, 0.15, 1] as const;

/** Sound: the arm swings over and the record plays. */
export function RecordPlayer() {
  const reduce = useReducedMotion();
  return (
    <div className={`relative aspect-[5/4] w-full ${SHADOW}`}>
      <div className="absolute inset-0 rounded-[7%/8.75%] bg-linear-to-br from-white via-[#f4f3ef] to-[#d9d7cf] ring-1 ring-black/5" />
      <div className="absolute inset-x-[1.2%] top-[1.5%] h-1/2 rounded-t-[6%] bg-linear-to-b from-white to-transparent" />
      {/* platter and record */}
      <div className="absolute top-[11%] left-[6%] aspect-square w-[62%] rounded-full bg-[conic-gradient(#8d8c87,#e9e8e4,#8d8c87,#c9c8c3,#7b7a76,#e9e8e4,#8d8c87)] shadow-[0_0.5rem_1.25rem_rgb(0_0_0/0.35)]" />
      <div className="absolute top-[13.4%] left-[7.9%] aspect-square w-[58.2%] overflow-hidden rounded-full bg-[#1c1c1b]">
        <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#2e2e2c_0_0.09rem,#191918_0.09rem_0.3rem)]" />
        <motion.div
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "linear", delay: 1.1 }}
          className="absolute inset-0"
        >
          <div className="absolute inset-[31%] rounded-full bg-linear-to-br from-[#ffe95c] to-brand shadow-[0_0_0_0.2rem_rgb(0_0_0/0.35)]" />
          <Logo tone="ink" className="absolute! top-[35.5%] left-[44%] size-[12%]" />
          <div className="absolute bottom-[36.5%] left-[42%] h-[1.6%] w-[16%] rounded-full bg-black/70" />
        </motion.div>
        {/* the light stays still while the record turns under it */}
        <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_20deg,transparent_0_8%,rgb(255_255_255/0.26)_13%,transparent_19%_56%,rgb(255_255_255/0.2)_63%,transparent_70%)]" />
        <div className="absolute inset-[48.7%] rounded-full bg-white shadow" />
      </div>
      {/* arm */}
      <div className="absolute top-[10%] left-[77%] aspect-square w-[14%] rounded-full bg-linear-to-br from-[#f7f6f3] to-[#aeada8] shadow-[0_0.25rem_0.75rem_rgb(0_0_0/0.3)]" />
      <motion.div
        initial={reduce ? false : { rotate: 0 }}
        animate={{ rotate: reduce ? 37 : [0, 33, 40] }}
        transition={{ duration: 4.2, times: [0, 0.25, 1], ease: ["easeInOut", "linear"], delay: 0.2 }}
        style={{ originX: 0.5, originY: 0 }}
        className="absolute top-[18.7%] left-[82.2%] h-[58%] w-[3.6%]"
      >
        <div className="absolute -top-[4%] left-1/2 aspect-square w-[150%] -translate-x-1/2 rounded-full bg-[#383836]" />
        <div className="mx-auto h-[86%] w-[42%] rounded-full bg-linear-to-r from-white via-[#c9c8c3] to-[#8d8c87] shadow-[0.35rem_0.35rem_0.5rem_rgb(0_0_0/0.35)]" />
        <div className="absolute bottom-0 left-1/2 h-[18%] w-[130%] -translate-x-1/2 rounded-[0.4rem] bg-linear-to-br from-[#55554f] to-[#262625] shadow-[0.35rem_0.35rem_0.5rem_rgb(0_0_0/0.35)]" />
      </motion.div>
      {/* controls */}
      <div className="absolute right-[5%] bottom-[8%] aspect-square w-[9%] rounded-full bg-linear-to-br from-[#55554f] to-[#262625] shadow-[0_0.25rem_0.5rem_rgb(0_0_0/0.3)]">
        <div className="absolute top-[12%] left-[46%] h-[30%] w-[8%] rounded-full bg-brand" />
      </div>
      <div className="absolute right-[18%] bottom-[10.5%] aspect-square w-[5%] rounded-full bg-brand shadow-[inset_0_0_0_0.15rem_rgb(0_0_0/0.12),0_0.15rem_0.35rem_rgb(0_0_0/0.25)]" />
    </div>
  );
}

/** Logo: a die-cut sticker whose corner peels up and presses back down. */
export function Sticker() {
  const reduce = useReducedMotion();
  // The fold runs along x + y = fold (in sticker widths): 2 = flat, 1 = folded corner to corner.
  const fold = useMotionValue(1.9);
  const near = useTransform(fold, (k) => `${(k - 1) * 100}%`);
  const shift = useTransform(fold, (k) => `${k * 100}%`);
  const front = useMotionTemplate`polygon(0 0, 100% 0, 100% ${near}, ${near} 100%, 0 100%)`;
  const corner = useMotionTemplate`polygon(100% ${near}, 100% 100%, ${near} 100%)`;
  const flip = useMotionTemplate`translate(${shift}, ${shift}) matrix(0, -1, -1, 0, 0, 0)`;

  useEffect(() => {
    if (reduce) {
      fold.set(1.66);
      return;
    }
    const peel = animate(fold, [2, 1.54, 1.64, 1.54, 2], { duration: 4, times: [0, 0.35, 0.55, 0.72, 1], ease: "easeInOut", delay: 0.7 });
    return () => peel.stop();
  }, [reduce, fold]);

  return (
    <motion.div initial={reduce ? false : { rotate: -14, scale: 1.12 }} animate={{ rotate: -7, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }} className="relative mx-auto aspect-square w-[74%]">
      <div className={`absolute inset-0 ${SHADOW}`}>
        <motion.div style={{ clipPath: front }} className="absolute inset-0 rounded-[24%] bg-white">
          <div className="absolute inset-[5.5%] overflow-hidden rounded-[20%] bg-linear-to-br from-[#ffe95c] via-brand to-[#f5cf00]">
            <Logo tone="ink" className="absolute! inset-[21%] size-auto!" />
            <motion.div
              animate={reduce ? undefined : { x: ["-120%", "160%"] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 2.6, ease: "easeInOut" }}
              className="absolute -inset-y-1/4 left-0 w-1/2 rotate-[20deg] bg-linear-to-r from-transparent via-white/55 to-transparent"
            />
          </div>
        </motion.div>
      </div>
      {/* the back of the lifted corner, mirrored over the fold */}
      <div className="absolute inset-0 drop-shadow-[-0.35rem_-0.35rem_0.6rem_rgb(0_0_0/0.22)]">
        <motion.div style={{ clipPath: corner, transform: flip, transformOrigin: "0 0" }} className="absolute inset-0 rounded-[24%] bg-[linear-gradient(135deg,#a8a7a2_45%,#ffffff_72%,#dddcd6)]" />
      </div>
    </motion.div>
  );
}

const WAVE = [22, 34, 28, 44, 30, 20, 36, 26, 40, 58, 82, 96, 74, 90, 100, 86, 94, 70, 88, 62, 40, 28, 36, 24, 32, 46, 30, 22, 38, 26, 18, 30];
const FROM = 28;
const TO = 65;

function Film({ bright = false }: { bright?: boolean }) {
  const holes = (
    <div className="flex h-[13%] justify-between px-[1%]">
      {Array.from({ length: 20 }, (_, i) => (
        <span key={i} className="h-full w-[2.6%] rounded-[0.2rem] bg-white" />
      ))}
    </div>
  );
  return (
    <div className="absolute inset-0 flex flex-col justify-between bg-linear-to-br from-[#4a4a47] to-[#232322] py-[1.8%]">
      {holes}
      <div className={`flex h-[54%] items-center justify-between px-[1.5%] ${bright ? "bg-brand" : "bg-[#5a5a56]"}`}>
        {WAVE.map((h, i) => (
          <span key={i} style={{ height: `${h * 0.82}%` }} className={`w-[1.5%] rounded-full ${bright ? "bg-black" : "bg-white/45"}`} />
        ))}
      </div>
      {holes}
    </div>
  );
}

/** Clipping: handles close in on the loud part of a long strip, and that piece lifts out. */
export function FilmStrip() {
  const reduce = useReducedMotion();
  const piece = `inset(0 ${100 - TO}% 0 ${FROM}%)`;
  return (
    <div className={`relative aspect-[3/1] w-full -rotate-6 ${SHADOW}`}>
      <motion.div initial={reduce ? false : { opacity: 1 }} animate={{ opacity: 0.55 }} transition={{ duration: 0.5, delay: 1.9 }} className="absolute inset-0 overflow-hidden rounded-card">
        <Film />
      </motion.div>
      <motion.div
        initial={reduce ? false : { y: 0, scale: 1 }}
        animate={{ y: "-34%", scale: 1.12 }}
        transition={{ type: "spring", stiffness: 170, damping: 15, delay: 2 }}
        style={{ originX: (FROM + TO) / 200 }}
        className="absolute inset-0"
      >
        <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 1.8 }} style={{ clipPath: piece }} className="absolute inset-0">
          <Film bright />
        </motion.div>
        <motion.div
          initial={reduce ? false : { left: "0%", right: "0%" }}
          animate={{ left: `${FROM - 2.5}%`, right: `${100 - TO - 2.5}%` }}
          transition={{ duration: 1.3, delay: 0.4, ease: EASE }}
          className="absolute -inset-y-[3%] rounded-inner border-x-[1.1rem] border-y-[0.35rem] border-brand shadow-[0_1rem_2rem_rgb(0_0_0/0.3)]"
        >
          <span className="absolute top-1/2 -left-[0.7rem] h-1/4 w-1 -translate-y-1/2 rounded-full bg-black/60" />
          <span className="absolute top-1/2 -right-[0.7rem] h-1/4 w-1 -translate-y-1/2 rounded-full bg-black/60" />
        </motion.div>
      </motion.div>
    </div>
  );
}

/** UGC: a friend sends the product, and a heart lands on it. */
export function FriendChat() {
  const reduce = useReducedMotion();
  const pop = (delay: number) => ({
    initial: reduce ? (false as const) : { opacity: 0, y: 24, scale: 0.8 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { type: "spring" as const, stiffness: 260, damping: 19, delay },
  });
  return (
    <div className={`mx-auto flex w-full max-w-[27rem] flex-col gap-3 text-base font-medium sm:text-lg ${SHADOW}`}>
      <motion.div {...pop(0.15)} style={{ originX: 0, originY: 1 }} className="relative w-[56%] self-start lg:w-[72%]">
        <div className="overflow-hidden rounded-3xl rounded-bl-lg bg-linear-to-br from-[#ffe95c] to-brand">
          <svg viewBox="0 0 240 230" className="block w-full" aria-hidden>
            <defs>
              <linearGradient id="tube" x1="0" x2="1">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.6" stopColor="#f1f0ec" />
                <stop offset="1" stopColor="#c6c4bc" />
              </linearGradient>
              <linearGradient id="cap" x1="0" x2="1">
                <stop offset="0" stopColor="#5a5a56" />
                <stop offset="1" stopColor="#242423" />
              </linearGradient>
            </defs>
            <ellipse cx="136" cy="206" rx="62" ry="9" fill="#000" opacity="0.16" />
            <path d="M78 30h84l-9 140H87z" fill="url(#tube)" />
            <rect x="76" y="20" width="88" height="15" rx="4" fill="#e2e0d9" />
            <rect x="90" y="168" width="60" height="36" rx="7" fill="url(#cap)" />
            <rect x="99" y="78" width="42" height="7" rx="3.5" fill="#383836" />
            <rect x="105" y="93" width="30" height="5" rx="2.5" fill="#383836" opacity="0.45" />
          </svg>
        </div>
        <motion.div
          initial={reduce ? false : { scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: -8 }}
          transition={{ type: "spring", stiffness: 330, damping: 12, delay: 2.5 }}
          className="absolute -right-6 -bottom-3 flex size-13 items-center justify-center rounded-full bg-white shadow-lg"
        >
          <svg viewBox="0 0 24 24" className="size-6 fill-[#ff3b5c]" aria-hidden>
            <path d="M12 21C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6.5 5.3 5.3 0 0 1 22 8.5C22 12.5 19 16 12 21Z" />
          </svg>
        </motion.div>
      </motion.div>
      <motion.p {...pop(0.9)} style={{ originX: 0, originY: 1 }} className="self-start rounded-3xl rounded-tl-lg bg-white px-5 py-3 text-black ring-1 ring-black/5">
        You need to try this
      </motion.p>
      <motion.p {...pop(1.7)} style={{ originX: 1, originY: 1 }} className="self-end rounded-3xl rounded-br-lg bg-linear-to-br from-[#4a4a47] to-[#2b2b2a] px-5 py-3 text-white">
        Okay, where do I get it?
      </motion.p>
    </div>
  );
}
