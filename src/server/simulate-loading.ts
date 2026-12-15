// Development only: shows each page's loading screen (skeleton) by making the page wait before it
// renders. Sample data loads instantly, so without this the skeletons only flash. Turn it on with
// SIMULATE_LOADING_MS=1500 in .env.local (restart `npm run dev`); remove it to turn it off.
// Ignored in production builds.
export async function simulateLoading() {
  if (process.env.NODE_ENV === "production") return;
  const ms = Number(process.env.SIMULATE_LOADING_MS ?? 0);
  if (ms > 0) await new Promise((resolve) => setTimeout(resolve, Math.min(ms, 10_000)));
}
