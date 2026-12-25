"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Where the dots are biggest, as a share of the box, and how far they reach (in box widths). */
  from: [number, number];
  reach: number;
  color: string;
  /** Rings travel outwards, like sound; otherwise the dots breathe slowly. */
  rings?: boolean;
  /** Dots swell under the pointer, anywhere in the box. */
  touch?: boolean;
};

/** A field of printed dots that grow towards one point of the box and shrink to nothing away from it. */
export default function DotField({ from, reach, color, rings = false, touch = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fx, fy] = from;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let visible = false;
    let last = 0;
    const pointer = { x: 0, y: 0, inside: false };
    const swell = { x: 0, y: 0, size: 0 };
    const draw = (t: number) => {
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.7;
      const far = Math.max(w, h) * reach;
      if (pointer.inside && swell.size < 0.02) Object.assign(swell, { x: pointer.x, y: pointer.y });
      swell.x += (pointer.x - swell.x) * 0.2;
      swell.y += (pointer.y - swell.y) * 0.2;
      swell.size += ((pointer.inside ? 1 : 0) - swell.size) * 0.12;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let row = 0, y = 0; y < h + gap; row++, y += gap * 0.5) {
        for (let x = row % 2 ? gap * 0.5 : 0; x < w + gap; x += gap) {
          const d = Math.hypot(x - fx * w, y - fy * h);
          const fade = Math.max(0, 1 - d / far);
          const near = swell.size > 0.01 ? Math.max(0, 1 - Math.hypot(x - swell.x, y - swell.y) / (gap * 11)) : 0;
          if (!fade && !near) continue;
          const wave = rings ? 0.5 + 0.5 * Math.sin(d / (gap * 2.1) - t * 2.4) : 0.8 + 0.2 * Math.sin(x / (gap * 7) + y / (gap * 5) + t * 0.9);
          const r = Math.min(gap * 0.36 * (fade ** 1.2 * wave + near ** 1.5 * swell.size * 0.8), gap * 0.4);
          if (r < 0.25) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.2832);
        }
      }
      ctx.fill();
    };
    const tick = (now: number) => {
      if (now - last > 30) {
        last = now;
        draw(now / 1000);
      }
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const fit = () => {
      const scale = Math.min(devicePixelRatio, 2);
      [canvas.width, canvas.height] = [canvas.clientWidth * scale, canvas.clientHeight * scale];
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(last / 1000);
    };
    const sized = new ResizeObserver(fit);
    sized.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(tick);
    });
    seen.observe(canvas);
    const off = new AbortController();
    if (touch && !still) {
      addEventListener("pointermove", (e) => {
        if (!visible || e.pointerType === "touch") return;
        const box = canvas.getBoundingClientRect();
        [pointer.x, pointer.y] = [e.clientX - box.left, e.clientY - box.top];
        pointer.inside = pointer.x > 0 && pointer.x < box.width && pointer.y > 0 && pointer.y < box.height;
      }, { signal: off.signal, passive: true });
    }
    return () => {
      off.abort();
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
    };
  }, [fx, fy, reach, color, rings, touch]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
