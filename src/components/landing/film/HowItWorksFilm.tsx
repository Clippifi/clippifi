"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { Pause, Play } from "@/components/icons";
import { FilmStage } from "./FilmStage";
import { STEPS, STILL, createFilm, type Film } from "./film";
import s from "./film.module.css";

/** Landing section (user's pick, 2026-12-26): one podcast, from campaign to clip to views and money, as a silent film. */
export default function HowItWorksFilm() {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const film = useRef<Film | null>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const near = useInView(box, { once: true, margin: "800px 0px" }); // pictures and videos load just before it's reached
  const inView = useInView(box, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null); // what the person asked for, if they did
  const playing = choice ?? (near && !reduce); // `near` starts false, so the server and the browser agree

  useEffect(() => {
    if (!near || !box.current || !stage.current) return;
    const made = createFilm(box.current, stage.current, (now, progress) => {
      setStep(now);
      bars.current.forEach((bar, i) => {
        if (bar) bar.style.transform = `scaleX(${i === now ? progress : 0})`;
      });
    });
    made.seek(reduce ? STILL : 0);
    film.current = made;
    return () => {
      made.destroy();
      film.current = null;
    };
  }, [near, reduce]);

  useEffect(() => {
    if (playing && inView) film.current?.play();
    else film.current?.pause();
  }, [near, reduce, playing, inView]);

  return (
    <section id="how-it-works" className="py-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-title font-semibold text-foreground">
          One podcast,
          <br />
          from upload to payday.
        </h2>
        <div className="mt-head grid items-center gap-6 lg:grid-cols-[15rem_1fr] lg:gap-10">
          <div ref={box} className={`${s.box} rounded-3xl lg:order-last`}>
            {near && <FilmStage ref={stage} />}
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => setChoice(!playing)}
              className="absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-white/85 text-black transition-colors hover:bg-white sm:top-4 sm:right-4"
            >
              {playing ? <Pause weight="fill" className="size-4" /> : <Play weight="fill" className="size-4" />}
            </button>
          </div>
          <ol className="grid gap-1">
            {STEPS.map(({ name, at }, i) => (
              <li key={name} aria-current={i === step ? "step" : undefined}>
                <button
                  type="button"
                  onClick={() => film.current?.seek(at + (i ? 0.5 : 0))}
                  className={`w-full cursor-pointer py-2.5 text-left text-lg font-semibold tracking-tight transition-colors ${i === step ? "text-foreground" : "text-muted hover:text-foreground"}`}
                >
                  {name}
                </button>
                <span className="block h-0.5 overflow-hidden rounded-full bg-black/10">
                  <span ref={(el) => void (bars.current[i] = el)} style={{ transform: "scaleX(0)" }} className="block size-full origin-left bg-foreground" />
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
