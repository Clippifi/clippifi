import { describe, expect, it } from "vitest";
import { isTikTokHost, parseTikTokLink } from "@/lib/tiktok-link";

describe("TikTok links", () => {
  it("reads a sound's name and id from its page link", () => {
    expect(parseTikTokLink("https://www.tiktok.com/music/Oh-No-6728562975734515713")).toEqual({
      kind: "sound",
      id: "6728562975734515713",
      name: "Oh No",
      url: "https://www.tiktok.com/music/Oh-No-6728562975734515713",
    });
    expect(parseTikTokLink("https://www.tiktok.com/music/original-sound-7123456789012345678?lang=en")).toMatchObject({ kind: "sound", name: "Original sound" });
  });

  it("reads a video's creator and id", () => {
    expect(parseTikTokLink("https://m.tiktok.com/@studio.nine/video/7300000000000000000")).toMatchObject({ kind: "video", author: "@studio.nine", id: "7300000000000000000" });
  });

  it("flags share links to follow, and refuses anything that isn't TikTok", () => {
    expect(parseTikTokLink("https://vm.tiktok.com/ZMh5vKpRk/").kind).toBe("short");
    expect(parseTikTokLink("https://www.tiktok.com/t/ZTRabcdef/").kind).toBe("short");
    expect(parseTikTokLink("https://tiktok.com.evil.io/music/x-1234567").kind).toBe("other");
    expect(parseTikTokLink("http://www.tiktok.com/music/x-1234567").kind).toBe("other");
    expect(parseTikTokLink("https://www.tiktok.com/@someone").kind).toBe("other");
    expect(isTikTokHost("not a link")).toBe(false);
  });
});
