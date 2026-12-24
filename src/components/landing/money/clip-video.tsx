"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { LandingClip } from "./clips";

/**
 * A silent looping clip. Its still loads first and stays underneath, so there is never a blank box; the
 * video itself is only fetched once the still is in and `play` is true.
 */
export function ClipVideo({ clip, play }: { clip: LandingClip; play: boolean }) {
  const still = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [stillIn, setStillIn] = useState(false);
  const [wanted, setWanted] = useState(false); // stays true, so a clip that drifts back doesn't load again

  useEffect(() => {
    const img = still.current;
    if (!img) return;
    const done = () => setStillIn(true);
    if (img.complete) {
      const frame = requestAnimationFrame(done);
      return () => cancelAnimationFrame(frame);
    }
    img.addEventListener("load", done);
    return () => img.removeEventListener("load", done);
  }, []);

  const playing = play && stillIn && !reduce;
  if (playing && !wanted) setWanted(true);

  useEffect(() => {
    if (playing) video.current?.play().catch(() => {}); // a browser may refuse autoplay: the still stays
    else video.current?.pause();
  }, [playing, wanted]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- must be the video's exact first frame, unresized */}
      <img ref={still} src={`/clips/video/${clip.id}.jpg`} alt={clip.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
      {wanted && (
        <video ref={video} src={`/clips/video/${clip.id}.mp4`} aria-hidden muted loop playsInline className="absolute inset-0 size-full object-cover" />
      )}
    </>
  );
}
