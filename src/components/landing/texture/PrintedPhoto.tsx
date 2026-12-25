"use client";

import { useEffect, useRef } from "react";

const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

// Black ink dots on brand yellow, on a 45 degree grid like a printed poster. `spot` is a soft round patch
// that shows the photo itself, and its edge breaks up into the same dots.
const FRAGMENT = `
precision highp float;
uniform sampler2D photo;
uniform vec2 size;    // the whole picture, in canvas pixels
uniform vec3 part;    // the piece being drawn: left, top, height
uniform vec4 crop;    // which part of the photo shows: x, y, width, height
uniform float cell;   // distance between dots, in canvas pixels
uniform vec3 spot;    // x, y, radius
float lum(vec2 at) { return dot(texture2D(photo, crop.xy + at / size * crop.zw).rgb, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 at = part.xy + vec2(gl_FragCoord.x, part.z - gl_FragCoord.y);
  vec3 real = texture2D(photo, crop.xy + at / size * crop.zw).rgb;
  vec2 g = mat2(0.7071, 0.7071, -0.7071, 0.7071) * at / cell * 6.2832;
  float grid = 0.5 + 0.25 * (cos(g.x) + cos(g.y));
  float soft = 1.6 / cell;
  // sharpen the light against its surroundings and open up the shadows, so faces stay readable in one ink
  float light = lum(at);
  vec2 e = vec2(cell * 1.1, 0.0);
  float around = (lum(at + e) + lum(at - e) + lum(at + e.yx) + lum(at - e.yx)) * 0.25;
  float tone = sqrt(clamp(light, 0.0, 1.0)) + (light - around) * 0.9;
  float ink = (1.0 - smoothstep(0.2, 0.8, tone)) * (1.0 - smoothstep(0.74, 0.8, light));
  // bare paper stays bare; white clothes keep a flat white, or the people wearing them would lose their bodies
  float dots = smoothstep(grid - soft, grid + soft, ink * 1.12 - 0.06) * smoothstep(0.02, 0.14, ink);
  vec3 paper = mix(vec3(1.0, 0.8745, 0.1137), vec3(1.0, 0.985, 0.93), smoothstep(0.5, 0.72, real.b));
  vec3 print = mix(paper, vec3(0.15, 0.15, 0.145), dots);
  float near = 1.0 - smoothstep(spot.z * 0.45, spot.z + 0.001, distance(at, spot.xy));
  float open = smoothstep(grid - soft, grid + soft, near * 1.3 - 0.15);
  gl_FragColor = vec4(mix(print, real, open), 1.0);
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
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  return program;
}

type Props = {
  /** Distance between dots and size of the colour patch, in rem. */
  dot?: number;
  reach?: number;
  /** The patch drifts along by itself while nobody is pointing at the picture. */
  wander?: boolean;
};

/**
 * Lay this over a `next/image` with `fill`, inside the same box, and give the photo `opacity-0`: the photo is
 * printed in ink dots, and comes back in colour around the pointer. The print is drawn once and kept; only a
 * small patch moves over it, so it stays smooth on big screens.
 */
export default function PrintedPhoto({ dot = 0.2, reach = 9, wander = false }: Props) {
  const printRef = useRef<HTMLCanvasElement>(null);
  const patchRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const print = printRef.current;
    const patch = patchRef.current;
    const img = print?.parentElement?.parentElement?.querySelector("img");
    if (!print || !patch || !img) return;
    const paper = print.getContext("2d");
    const gl = patch.getContext("webgl", { alpha: false, antialias: false });
    const program = gl && build(gl);
    // Without WebGL the photo shows as it is.
    const showPhoto = () => {
      img.style.opacity = "1";
      print.style.opacity = patch.style.opacity = "0";
    };
    if (!paper || !gl || !program) return showPhoto();
    const [uSpot, uSize, uPart, uCrop, uCell] = ["spot", "size", "part", "crop", "cell"].map((name) => gl.getUniformLocation(program, name));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ready = false;
    let visible = false;
    let frame = 0;
    let scale = 1;
    let rem = 16;
    let side = 0;
    const pointer = { x: 0, y: 0, inside: false };
    const spot = { x: 0, y: 0, r: 0 };

    const drawPrint = () => {
      const [w, h] = [print.clientWidth, print.clientHeight];
      if (!w || !h) return;
      rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // Two pixels per point even on ordinary screens, for round dots, but never more than about 4.5 million in all.
      scale = Math.min(2, Math.sqrt(4.5e6 / (w * h)));
      const [pw, ph] = [Math.round(w * scale), Math.round(h * scale)];
      const zoom = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [cw, ch] = [w / zoom / img.naturalWidth, h / zoom / img.naturalHeight];
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      gl.uniform4f(uCrop, (1 - cw) * px, (1 - ch) * py, cw, ch);
      gl.uniform2f(uSize, pw, ph);
      gl.uniform1f(uCell, dot * rem * scale);
      // print the whole picture once and keep it
      [patch.width, patch.height, print.width, print.height] = [pw, ph, pw, ph];
      gl.viewport(0, 0, pw, ph);
      gl.uniform3f(uPart, 0, 0, ph);
      gl.uniform3f(uSpot, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      paper.drawImage(patch, 0, 0);
      // from here on the WebGL canvas is only as big as the colour patch
      side = Math.ceil(reach * rem * 2 * scale) + 4;
      patch.width = patch.height = side;
      patch.style.width = patch.style.height = `${side / scale}px`;
      gl.viewport(0, 0, side, side);
      drawPatch();
    };
    const drawPatch = () => {
      patch.style.opacity = spot.r > 0 ? "1" : "0";
      if (!spot.r) return;
      const [x, y] = [spot.x * scale, spot.y * scale];
      const [left, top] = [Math.round(x - side / 2), Math.round(y - side / 2)];
      gl.uniform3f(uPart, left, top, side);
      gl.uniform3f(uSpot, x, y, spot.r * scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      patch.style.transform = `translate(${left / scale}px, ${top / scale}px)`;
    };
    const load = () => {
      if (!img.complete || !img.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const edge of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, edge, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      ready = true;
      drawPrint();
      print.style.opacity = "1";
      wake();
    };
    const tick = (now: number) => {
      const goal = { x: spot.x, y: spot.y, r: 0 };
      if (pointer.inside) Object.assign(goal, { x: pointer.x, y: pointer.y, r: reach * rem });
      else if (wander) {
        Object.assign(goal, { x: print.clientWidth * (0.5 - 0.42 * Math.cos((now / 1000) * 0.22)), y: print.clientHeight * 0.55, r: reach * rem * 0.85 });
      }
      if (spot.r < 1) Object.assign(spot, { x: goal.x, y: goal.y });
      spot.x += (goal.x - spot.x) * 0.12;
      spot.y += (goal.y - spot.y) * 0.12;
      spot.r += (goal.r - spot.r) * 0.08;
      if (spot.r < 0.5 && !goal.r) spot.r = 0;
      drawPatch();
      frame = visible && (wander || pointer.inside || spot.r > 0) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame && visible && ready && !still) frame = requestAnimationFrame(tick);
    };

    const off = new AbortController();
    img.addEventListener("load", load, { signal: off.signal });
    patch.addEventListener("webglcontextlost", showPhoto, { signal: off.signal });
    addEventListener("pointermove", (e) => {
      if (!visible || e.pointerType === "touch") return;
      const box = print.getBoundingClientRect();
      [pointer.x, pointer.y] = [e.clientX - box.left, e.clientY - box.top];
      pointer.inside = pointer.x > 0 && pointer.x < box.width && pointer.y > 0 && pointer.y < box.height;
      wake();
    }, { signal: off.signal, passive: true });
    document.documentElement.addEventListener("pointerleave", () => (pointer.inside = false), { signal: off.signal });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    seen.observe(print);
    const sized = new ResizeObserver(() => {
      if (ready && Math.round(print.clientWidth * scale) !== print.width) drawPrint();
      else if (ready && Math.round(print.clientHeight * scale) !== print.height) drawPrint();
    });
    sized.observe(print);
    load();
    return () => {
      cancelAnimationFrame(frame);
      off.abort();
      seen.disconnect();
      sized.disconnect();
    };
  }, [dot, reach, wander]);

  return (
    // clipped, so the patch never covers what sits next to the picture
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={printRef} className="absolute inset-0 size-full opacity-0 transition-opacity duration-500" />
      <canvas ref={patchRef} className="absolute top-0 left-0 max-w-none opacity-0 will-change-transform" />
    </div>
  );
}
