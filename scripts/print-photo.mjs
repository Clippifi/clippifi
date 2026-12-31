// Prints a landing photo in ink dots on brand yellow, ahead of time, so the page can show it at once.
// Run after changing a photo: node scripts/print-photo.mjs
// `cells` is how many dots fit across the photo; keep it equal to `cells` where the print is used.
import sharp from "sharp";

const DIR = "public/landing/";
const PRINTS = [
  { photo: "marketplace-crowd.webp", out: "crowd-print-phone.avif", cells: 338, width: 1730 },
  { photo: "marketplace-crowd.webp", out: "crowd-print.avif", cells: 406, width: 2600 },
  { photo: "marketplace-crowd.webp", out: "crowd-print-wide.avif", cells: 594, width: 2830 },
  { photo: "crowd-heads.webp", out: "heads-print.avif", cells: 450, width: 2880 },
];

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const YELLOW = [255, 232, 115];
const WHITE = [255, 251, 237];
const INK = [38, 38, 37];

for (const { photo, out, cells, width } of PRINTS) {
  const { data, info } = await sharp(DIR + photo).resize(width).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (data[i * 3] * 0.299 + data[i * 3 + 1] * 0.587 + data[i * 3 + 2] * 0.114) / 255;
  const cell = w / cells;
  const reach = Math.round(cell * 1.1);
  const soft = 1.6 / cell;
  const print = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const [gx, gy] = [((x + y) * Math.SQRT1_2 * 2 * Math.PI) / cell, ((y - x) * Math.SQRT1_2 * 2 * Math.PI) / cell];
      const grid = 0.5 + 0.25 * (Math.cos(gx) + Math.cos(gy));
      // sharpen the light against its surroundings and open up the shadows, so faces stay readable in one ink
      const light = lum[i];
      const around = (lum[y * w + Math.min(w - 1, x + reach)] + lum[y * w + Math.max(0, x - reach)] + lum[Math.min(h - 1, y + reach) * w + x] + lum[Math.max(0, y - reach) * w + x]) / 4;
      const tone = Math.sqrt(light) + (light - around) * 0.9;
      const ink = (1 - smooth(0.2, 0.8, tone)) * (1 - smooth(0.74, 0.8, light));
      // bare paper stays bare; white clothes keep a flat white, or the people wearing them would lose their bodies
      const dots = smooth(grid - soft, grid + soft, ink * 1.12 - 0.06) * smooth(0.02, 0.14, ink);
      const white = smooth(0.5, 0.72, data[i * 3 + 2] / 255);
      for (let c = 0; c < 3; c++) print[i * 3 + c] = Math.round(mix(mix(YELLOW[c], WHITE[c], white), INK[c], dots));
    }
  }
  const done = await sharp(print, { raw: { width: w, height: h, channels: 3 } }).avif({ quality: 45, effort: 4, chromaSubsampling: "4:4:4" }).toFile(DIR + out);
  console.log(out, `${w}x${h}`, `${Math.round(done.size / 1024)} KB`);
}
