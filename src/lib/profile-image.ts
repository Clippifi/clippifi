/**
 * The picture to show for a person, or null for their gradient. Google's pictures are never used: for anyone
 * without a photo, Google sends one with their initial on it, and nothing in the address tells the two apart.
 */
export function profileImage(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { hostname } = new URL(url);
    return /(^|\.)googleusercontent\.com$/.test(hostname) ? null : url;
  } catch {
    return url; // a picture of ours, like /samples/ada.webp
  }
}
