"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

// A soft round patch of the real photo. Its edge breaks up into dots on the same grid as the print under it.
const FRAGMENT = `
precision highp float;
uniform sampler2D photo;
uniform vec2 size;    // the whole photo as it is shown, in canvas pixels
uniform vec3 part;    // the piece being drawn, within the photo: left, top, height
uniform float cell;   // distance between dots, in canvas pixels
uniform vec3 spot;    // within the photo: x, y, radius
void main() {
  vec2 at = part.xy + vec2(gl_FragCoord.x, part.z - gl_FragCoord.y);
  vec2 g = mat2(0.7071, 0.7071, -0.7071, 0.7071) * at / cell * 6.2832;
  float grid = 0.5 + 0.25 * (cos(g.x) + cos(g.y));
  float soft = 1.6 / cell;
  float near = 1.0 - smoothstep(spot.z * 0.45, spot.z + 0.001, distance(at, spot.xy));
  float open = smoothstep(grid - soft, grid + soft, near * 1.3 - 0.15) * step(0.001, near);
  gl_FragColor = vec4(texture2D(photo, at / size).rgb * open, open);
}`;

function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return program;
}

export type Print = {
  src: string;
  /** How many dots fit across it (the same number as in scripts/print-photo.mjs). */
  cells: number;
  /** The screens it is for; the last print has none and is used everywhere else. */
  media?: string;
};

type Props = {
  /** The photo that shows through in colour. */
  photo: string;
  /** The same photo already printed in ink dots, by scripts/print-photo.mjs. */
  prints: Print[];
  alt: string;
  /** Size of the colour patch, in rem. */
  reach?: number;
  /** The patch drifts along by itself while nobody is pointing at the picture. */
  wander?: boolean;
  /** For the picture people see first. */
  priority?: boolean;
  /** Where the picture sits in its box (`object-…`). */
  className?: string;
};

/**
 * A photo printed in ink dots that comes back in colour around the pointer; fills its parent. The print is an
 * ordinary picture, so it shows with the page. The photo and the moving patch load after everything else.
 */
export default function PrintedPhoto({ photo, prints, alt, reach = 9, wander = false, priority = false, className }: Props) {
  const imgRef = useRef<HTMLImageElement>(null);
  const patchRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    const patch = patchRef.current;
    if (!img || !patch) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = new AbortController();
    let gl: WebGLRenderingContext | null = null;
    const at: Record<string, WebGLUniformLocation | null> = {};
    let color: HTMLImageElement | null = null;
    let visible = false;
    let frame = 0;
    let scale = 1;
    let rem = 16;
    let side = 0;
    let offset = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, inside: false };
    const spot = { x: 0, y: 0, r: 0 };

    // Fetched once the picture comes near the screen and the page has finished loading.
    const start = async () => {
      if (color) return;
      color = new window.Image();
      color.src = photo;
      try {
        await color.decode();
      } catch {
        return;
      }
      if (off.signal.aborted) return;
      gl = patch.getContext("webgl", { antialias: false });
      const program = gl && build(gl);
      // Without WebGL the print simply stays as it is.
      if (!gl || !program) return void (gl = null);
      for (const name of ["spot", "size", "part", "cell"]) at[name] = gl.getUniformLocation(program, name);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, color);
      for (const edge of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, edge, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      measure();
      wake();
    };
    const measure = () => {
      const [w, h] = [img.clientWidth, img.clientHeight];
      if (!gl || !color || !w || !h) return;
      rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      scale = Math.min(2, Math.max(1.5, devicePixelRatio));
      const zoom = Math.max(w / color.naturalWidth, h / color.naturalHeight);
      const [pw, ph] = [color.naturalWidth * zoom, color.naturalHeight * zoom];
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      offset = { x: (pw - w) * px, y: (ph - h) * py };
      const print = prints.find(({ media }) => !media || matchMedia(media).matches) ?? prints[0];
      side = Math.ceil(reach * rem * 2 * scale) + 4;
      patch.width = patch.height = side;
      patch.style.width = patch.style.height = `${side / scale}px`;
      gl.viewport(0, 0, side, side);
      gl.uniform2f(at.size, pw * scale, ph * scale);
      gl.uniform1f(at.cell, (pw * scale) / print.cells);
    };
    const draw = () => {
      patch.style.opacity = spot.r > 0 ? "1" : "0";
      if (!gl || !spot.r) return;
      const [left, top] = [Math.round(spot.x * scale - side / 2), Math.round(spot.y * scale - side / 2)];
      gl.uniform3f(at.part, left + offset.x * scale, top + offset.y * scale, side);
      gl.uniform3f(at.spot, (spot.x + offset.x) * scale, (spot.y + offset.y) * scale, spot.r * scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      patch.style.transform = `translate(${left / scale}px, ${top / scale}px)`;
    };
    const tick = (now: number) => {
      const goal = { x: spot.x, y: spot.y, r: 0 };
      if (pointer.inside) Object.assign(goal, { x: pointer.x, y: pointer.y, r: reach * rem });
      else if (wander) {
        Object.assign(goal, { x: img.clientWidth * (0.5 - 0.42 * Math.cos((now / 1000) * 0.22)), y: img.clientHeight * 0.55, r: reach * rem * 0.85 });
      }
      if (spot.r < 1) Object.assign(spot, { x: goal.x, y: goal.y });
      spot.x += (goal.x - spot.x) * 0.12;
      spot.y += (goal.y - spot.y) * 0.12;
      spot.r += (goal.r - spot.r) * 0.08;
      if (spot.r < 0.5 && !goal.r) spot.r = 0;
      draw();
      frame = visible && (wander || pointer.inside || spot.r > 0) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame && visible && gl && !still) frame = requestAnimationFrame(tick);
    };

    patch.addEventListener("webglcontextlost", () => {
      cancelAnimationFrame(frame);
      frame = 0;
      gl = null;
      patch.style.opacity = "0";
    }, { signal: off.signal });
    addEventListener("pointermove", (e) => {
      if (!visible || e.pointerType === "touch") return;
      const box = img.getBoundingClientRect();
      [pointer.x, pointer.y] = [e.clientX - box.left, e.clientY - box.top];
      pointer.inside = pointer.x > 0 && pointer.x < box.width && pointer.y > 0 && pointer.y < box.height;
      wake();
    }, { signal: off.signal, passive: true });
    document.documentElement.addEventListener("pointerleave", () => (pointer.inside = false), { signal: off.signal });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !still) {
        if (document.readyState === "complete") start();
        else addEventListener("load", start, { once: true, signal: off.signal });
      }
      wake();
    });
    seen.observe(img);
    const sized = new ResizeObserver(measure);
    sized.observe(img);
    return () => {
      cancelAnimationFrame(frame);
      off.abort();
      seen.disconnect();
      sized.disconnect();
    };
  }, [photo, prints, reach, wander]);

  const last = prints[prints.length - 1];
  return (
    // clipped, so the patch never covers what sits next to the picture
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <picture>
        {prints.map(({ src, media }) => (
          <source key={src} srcSet={src} media={media} type="image/avif" />
        ))}
        {/* The plain photo is only for old browsers that can't read the prints. */}
        <img ref={imgRef} data-print={last.src} src={photo} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} className={cn("absolute inset-0 size-full object-cover", className)} />
      </picture>
      <canvas ref={patchRef} aria-hidden className="absolute top-0 left-0 max-w-none opacity-0 will-change-transform" />
    </div>
  );
}
