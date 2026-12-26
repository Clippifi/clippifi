// Small tools the film is drawn with. Everything is a plain function of time, so any moment can be jumped to.
export type Point = [number, number];
type Ease = (x: number) => number;
/** A list of stops: [second, value, how it moves there]. */
export type Track<T extends number | number[]> = [number, T, Ease?][];

export const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Same as CSS `cubic-bezier(a, b, c, d)`. */
export const bezier = (a: number, b: number, c: number, d: number): Ease => (x) => {
  if (x <= 0 || x >= 1) return clamp(x);
  let u = x;
  for (let i = 0; i < 8; i++) {
    const miss = 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * c + u ** 3 - x;
    const slope = 3 * (1 - u) ** 2 * a + 6 * (1 - u) * u * (c - a) + 3 * u * u * (1 - c);
    u = clamp(u - miss / (slope || 1e-3));
  }
  return 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * d + u ** 3;
};

/** The film's one signature curve: quick to leave, long and soft to land. */
export const glide = bezier(0.45, 0, 0.12, 1);
export const drag = bezier(0.5, 0, 0.25, 1);
export const settle: Ease = (x) => 1 - (1 - x) ** 4;
export const steady: Ease = (x) => x;
export const pop: Ease = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;

/** Where a track is at second `t`. */
export function valueAt<T extends number | number[]>(track: Track<T>, t: number): T {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    if (t >= track[i][0]) continue;
    const [from, start] = track[i - 1];
    const [to, end, ease = glide] = track[i];
    const p = ease(clamp((t - from) / (to - from)));
    if (typeof start === "number") return (start + ((end as number) - start) * p) as T;
    return start.map((v, j) => v + ((end as number[])[j] - v) * p) as T;
  }
  return track[track.length - 1][1];
}

/** Like `valueAt`, but the path bends a little: hands never move ruler-straight. */
export function handAt(track: Track<Point>, t: number): Point {
  const at = valueAt(track, t);
  for (let i = 1; i < track.length; i++) {
    if (t <= track[i - 1][0] || t >= track[i][0]) continue;
    const [x, y] = track[i - 1][1];
    const [X, Y] = track[i][1];
    const far = Math.hypot(X - x, Y - y);
    if (far < 30) return at;
    const done = clamp(Math.hypot(at[0] - x, at[1] - y) / far);
    const bend = Math.sin(Math.PI * done) * Math.min(46, far * 0.09) * Math.sign(X - x || 1);
    return [at[0] - ((Y - y) / far) * bend, at[1] - ((X - x) / far) * bend];
  }
  return at;
}

/** 0 to 1 and back to 0: fades in at `from`, out at `to`. */
export const during = (t: number, from: number, to: number, fade: number) => Math.min(clamp((t - from) / fade), 1 - clamp((t - to) / fade));

export function place(el: HTMLElement, [x, y]: Point, scale = 1, opacity = 1) {
  el.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  el.style.opacity = String(opacity);
  el.style.visibility = opacity <= 0.001 ? "hidden" : "visible";
}

export function show(el: HTMLElement, visible: boolean, as = "") {
  const display = visible ? as : "none";
  if (el.style.display !== display) el.style.display = display;
}
