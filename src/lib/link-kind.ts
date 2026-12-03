// Which service a link points to, so the link list can show its logo and name. Recognised
// from the address alone (no request is made, so brands' private links never leave the page).

export type LinkService =
  | "drive"
  | "docs"
  | "sheets"
  | "slides"
  | "photos"
  | "notion"
  | "dropbox"
  | "youtube"
  | "tiktok"
  | "instagram"
  | "x"
  | "figma"
  | "word"
  | "excel"
  | "powerpoint"
  | "linktree";

export const SERVICE_NAME: Record<LinkService, string> = {
  drive: "Google Drive",
  docs: "Google Docs",
  sheets: "Google Sheets",
  slides: "Google Slides",
  photos: "Google Photos",
  notion: "Notion",
  dropbox: "Dropbox",
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  x: "X",
  figma: "Figma",
  word: "Word",
  excel: "Excel",
  powerpoint: "PowerPoint",
  linktree: "Linktree",
};

/** A web address (https or http) the browser can open, or null. */
export function parseWebUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

const is = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** The service a link belongs to; null for a valid link we don't know, or for no link at all. */
export function linkService(raw: string): LinkService | null {
  const u = parseWebUrl(raw);
  if (!u) return null;
  const host = u.hostname.toLowerCase();
  const path = u.pathname;

  if (host === "docs.google.com") {
    if (path.startsWith("/spreadsheets")) return "sheets";
    if (path.startsWith("/presentation")) return "slides";
    if (path.startsWith("/document")) return "docs";
    return "drive";
  }
  if (host === "drive.google.com") return "drive";
  if (host === "photos.google.com" || host === "photos.app.goo.gl") return "photos";
  if (is(host, "notion.so") || is(host, "notion.site")) return "notion";
  if (is(host, "dropbox.com") || host === "db.tt") return "dropbox";
  if (is(host, "youtube.com") || host === "youtu.be") return "youtube";
  if (is(host, "tiktok.com")) return "tiktok";
  if (is(host, "instagram.com")) return "instagram";
  if (is(host, "x.com") || is(host, "twitter.com")) return "x";
  if (is(host, "figma.com")) return "figma";
  if (is(host, "linktr.ee")) return "linktree";
  if (is(host, "sharepoint.com") || is(host, "onedrive.live.com") || host === "1drv.ms") {
    const p = (path + u.search).toLowerCase();
    if (p.includes(":x:") || p.includes(".xlsx")) return "excel";
    if (p.includes(":p:") || p.includes(".pptx")) return "powerpoint";
    if (p.includes(":w:") || p.includes(".docx")) return "word";
  }
  return null;
}
