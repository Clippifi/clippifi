"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { NumberFlow } from "@/components/goodui/number-flow";
import { CLIPS, USD, earned } from "../money/clips";
import { ClipVideo } from "../money/clip-video";

const DECK = [CLIPS.creator, CLIPS.dance, CLIPS.skincare, CLIPS.mop, CLIPS.street, CLIPS.gym, CLIPS.talk];
const LAST = DECK.length - 1;

// How a clip rests, by its place in the queue: 0-2 wait in the creators' box, 4-6 have reached the brands'
// box (6 = just landed), 3 is out of sight on its way back. `dx` is a share of the clip's own width.
const REST = [
  { dx: 0, rotate: -4, scale: 1, opacity: 1 },
  { dx: -0.2, rotate: -11, scale: 0.94, opacity: 1 },
  { dx: 0.2, rotate: 7, scale: 0.9, opacity: 1 },
  { dx: 0, rotate: 0, scale: 0.8, opacity: 0 },
  { dx: -0.2, rotate: -8, scale: 0.9, opacity: 1 },
  { dx: 0.2, rotate: 10, scale: 0.94, opacity: 1 },
  { dx: 0, rotate: 3, scale: 1, opacity: 1 },
];

type Point = { x: number; y: number };
type Spots = { creators: Point; brands: Point; balance: Point; clip: number };

/** Landing section 3 (user's pick, 2026-12-24): a bento where the clip jumps to the brand and the money flies back. */
export default function TwoSides() {
  const grid = useRef<HTMLDivElement>(null);
  const creators = useRef<HTMLDivElement>(null);
  const brands = useRef<HTMLDivElement>(null);
  const wallet = useRef<HTMLDivElement>(null);
  const inView = useInView(grid, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [spots, setSpots] = useState<Spots | null>(null);
  const [step, setStep] = useState(0);
  const [views, setViews] = useState(1_104_200);
  const [balance, setBalance] = useState(128.4);
  const [pay, setPay] = useState<number | null>(null);

  // The clips fly above the boxes, so they need to know where each pile sits at every screen size.
  useEffect(() => {
    const box = grid.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      const from = box.getBoundingClientRect();
      const middle = (el: HTMLElement | null): Point => {
        const r = el!.getBoundingClientRect();
        return { x: r.left - from.left + r.width / 2, y: r.top - from.top + r.height / 2 };
      };
      setSpots({
        creators: middle(creators.current),
        brands: middle(brands.current),
        balance: middle(wallet.current),
        clip: creators.current!.offsetWidth,
      });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduce) return;
    const timer = setTimeout(() => setStep(step + 1), step === 0 ? 1000 : 3000);
    return () => clearTimeout(timer);
  }, [inView, reduce, step]);

  // The clip lands, its views count for the brand, and its money flies home to the creator.
  useEffect(() => {
    if (step === 0) return;
    const sent = DECK[(step - 1) % DECK.length];
    const amount = earned(sent.views);
    const timers = [
      setTimeout(() => setViews((v) => v + sent.views), 850),
      setTimeout(() => setPay(amount), 1150),
      setTimeout(() => {
        setPay(null);
        setBalance((b) => b + amount);
      }, 2150),
    ];
    return () => timers.forEach(clearTimeout);
  }, [step]);

  const pile = "aspect-9/16 h-[clamp(12.5rem,24vw,19rem)] shrink-0";

  return (
    <section id="how-it-works" className="overflow-hidden py-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-display font-semibold text-foreground">
          One place,
          <br />
          two sides.
        </h2>
        <div ref={grid} className="relative mt-head grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
          <Box id="creators" className="col-span-2 flex items-center justify-between gap-10 bg-[radial-gradient(120%_130%_at_100%_100%,var(--color-brand),color-mix(in_oklab,var(--color-brand)_38%,white)_45%,color-mix(in_oklab,var(--color-brand)_14%,white)_85%)] lg:col-span-7">
            <Side title="Creators">Make clips for brands you like. Get paid for every real view.</Side>
            <div ref={creators} className={`${pile} mr-4 sm:mr-14 lg:mr-16`} />
          </Box>
          <Box id="brands" className="order-last col-span-2 flex items-center justify-between gap-10 bg-[radial-gradient(130%_120%_at_0%_100%,color-mix(in_oklab,var(--color-brand)_55%,white),#f6f4ec_50%,#efeeea)] lg:order-none lg:col-span-5 lg:flex-col lg:items-start lg:gap-8">
            <Side title="Brands">Creators post about you on their own accounts. You only pay for real views.</Side>
            <div ref={brands} className={`${pile} mr-4 sm:mr-14 lg:mr-0 lg:self-center`} />
          </Box>
          <Box className="bg-[linear-gradient(120deg,var(--color-brand),color-mix(in_oklab,var(--color-brand)_60%,white))] text-brand-foreground lg:col-span-5">
            <Figure label="Available">
              <span ref={wallet}>
                <NumberFlow value={balance} format={USD} />
              </span>
            </Figure>
          </Box>
          <Box className="bg-[radial-gradient(110%_180%_at_100%_0%,#666663,var(--color-ink)_62%)] text-white lg:col-span-7">
            <Figure label="Views delivered">
              <NumberFlow value={views} />
            </Figure>
          </Box>

          {spots && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {DECK.map((clip, i) => {
                const slot = (((i - step) % DECK.length) + DECK.length) % DECK.length;
                const landing = slot === LAST;
                const { dx, ...rest } = REST[slot];
                const at = slot > 3 ? spots.brands : spots.creators;
                return (
                  <motion.div
                    key={clip.id}
                    initial={false}
                    animate={{ ...rest, x: at.x + dx * spots.clip, y: at.y }}
                    transition={
                      slot === 3
                        ? { opacity: { duration: 0.25 }, default: { duration: 0, delay: 0.3 } }
                        : { duration: landing ? 0.95 : 0.6, ease: [0.45, 0, 0.15, 1] }
                    }
                    style={{ zIndex: landing ? 20 : slot < 3 ? 10 - slot : slot }}
                    className="absolute top-0 left-0 flex size-0 items-center justify-center"
                  >
                    <div className={`relative overflow-hidden rounded-card bg-muted shadow-lg ring-4 ring-white ${pile}`}>
                      <ClipVideo clip={clip} play={inView && (slot === 0 || landing)} />
                    </div>
                  </motion.div>
                );
              })}
              <AnimatePresence>
                {pay !== null && (
                  <motion.div
                    key={step}
                    initial={{ ...spots.brands, scale: 0.5, opacity: 0 }}
                    animate={{ ...spots.balance, scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 1, ease: [0.45, 0, 0.15, 1], y: { duration: 1, ease: [0.7, 0, 0.6, 1] }, opacity: { duration: 0.2 } }}
                    className="absolute top-0 left-0 z-30 flex size-0 items-center justify-center"
                  >
                    <span className="shrink-0 rounded-full bg-white px-4 py-2 text-lede font-semibold whitespace-nowrap text-black tabular-nums shadow-lg">
                      +{pay.toLocaleString("en-US", USD)}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Box({ id, className, children }: { id?: string; className: string; children: React.ReactNode }) {
  return <div id={id} className={`scroll-mt-32 rounded-card p-5 sm:p-8 lg:p-10 ${className}`}>{children}</div>;
}

function Side({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="max-w-[22rem] min-w-0 self-start">
      <h3 className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-semibold tracking-tight text-brand-foreground">{title}</h3>
      <p className="mt-2 text-base sm:text-lede text-pretty text-black/70">{children}</p>
    </div>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <p className="text-sm font-medium opacity-75 sm:text-lede">{label}</p>
      <p className="mt-1 text-[clamp(1.5rem,5vw,3.75rem)] leading-tight font-semibold tracking-tight tabular-nums">{children}</p>
    </>
  );
}
