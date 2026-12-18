// SAMPLE: sample clips have no real thumbnails yet, so each one gets a still from a licensed stock
// clip (Mixkit / Pexels, free for commercial use; sources in private-docs/web-design/landing/assets/
// clips/LICENSES.md), picked by its colour hue. The hue gradient stays underneath as a fallback.
// When the engine reads real TikTok thumbnails, clips pass their own URL instead.
const COVERS = ["podcast", "phone", "dance", "food", "singer", "gym"].map((n) => `/clips/${n}.jpg`);

/** The sample still for a clip with this hue. */
export function sampleCoverUrl(hue: number): string {
  return COVERS[Math.abs(Math.round(hue)) % COVERS.length];
}

/**
 * Background for a clip cover: the photo, an optional shade on top (for text over it), and the hue
 * gradient underneath in case the image is slow or missing.
 */
export function clipCoverStyle(hue: number, shade?: string): React.CSSProperties {
  const fallback = `linear-gradient(160deg, hsl(${hue} 55% 45%), hsl(${hue + 40} 60% 20%))`;
  const layers = [shade, `url(${sampleCoverUrl(hue)})`, fallback].filter(Boolean).join(", ");
  return { backgroundImage: layers, backgroundSize: "cover", backgroundPosition: "center" };
}
