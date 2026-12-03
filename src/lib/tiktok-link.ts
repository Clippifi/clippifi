// Reads a pasted TikTok link: a sound page (tiktok.com/music/<name>-<id>), a video
// (tiktok.com/@user/video/<id>), or a short share link (vm./vt.tiktok.com, tiktok.com/t/…)
// that the server must follow first. TikTok's sound pages don't give a name or cover to a
// server, so the name comes from the link itself (wizard, "TikTok sound").

export type TikTokLink =
  | { kind: "sound"; id: string; name: string; url: string }
  | { kind: "video"; id: string; author: string; url: string }
  | { kind: "short"; url: string }
  | { kind: "other" };

const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]);

/** True for an https TikTok address (no look-alike hosts like tiktok.com.evil.io). */
export function isTikTokHost(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && TIKTOK_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

export function parseTikTokLink(raw: string): TikTokLink {
  if (!isTikTokHost(raw.trim())) return { kind: "other" };
  const u = new URL(raw.trim());
  if (u.hostname === "vm.tiktok.com" || u.hostname === "vt.tiktok.com" || u.pathname.startsWith("/t/")) return { kind: "short", url: u.toString() };

  const music = u.pathname.match(/^\/music\/(.+?)-(\d{6,25})\/?$/);
  if (music) {
    const name = decodeURIComponent(music[1]).replace(/-/g, " ").trim();
    return { kind: "sound", id: music[2], name: name.charAt(0).toUpperCase() + name.slice(1), url: `https://www.tiktok.com${u.pathname}` };
  }
  const video = u.pathname.match(/^\/@([\w.]{1,40})\/video\/(\d{6,25})\/?$/);
  if (video) return { kind: "video", id: video[2], author: `@${video[1]}`, url: `https://www.tiktok.com${u.pathname}` };
  return { kind: "other" };
}
