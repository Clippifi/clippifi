import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) =>
    React.createElement("a", { href: String(href), ...rest }, children),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/b/campaigns",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("nuqs", () => {
  const parser = { withDefault: (d: unknown) => d };
  return {
    parseAsStringLiteral: () => parser,
    parseAsString: parser,
    useQueryStates: () => [{ tab: "details", status: null }, vi.fn()],
    useQueryState: (_k: string, d: unknown) => [d ?? null, vi.fn()],
  };
});
vi.mock("@/server/tiktok-sound", () => ({
  lookUpTikTokSound: vi.fn(async () => ({ kind: "error" })),
}));

import { BrandCampaignPage } from "@/components/app/brand-campaign-page";
import { BrandCampaignRow } from "@/components/app/brand-campaign-row";
import { CampaignRow } from "@/components/app/campaign-card";
import { LinkBadge } from "@/components/app/link-list";
import { tiktokPlayerUrl } from "@/components/app/review-card";
import { SoundCheck } from "@/components/app/sound-check";
import { StorageOwner } from "@/components/storage-owner";
import { brandCampaignPage } from "@/lib/sample-brand";
import { SAMPLE_NOW, sampleCampaigns } from "@/lib/sample-data";

/** Minimal Web Storage mock whose stored keys are enumerable via Object.keys(store), matching browsers. */
function memoryStorage(): Storage {
  const store: Record<string, string> = {};
  const methods = {
    get length() {
      return Object.keys(store).length;
    },
    clear() {
      for (const k of Object.keys(store)) delete store[k];
    },
    getItem(k: string) {
      return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
    },
    key(i: number) {
      return Object.keys(store)[i] ?? null;
    },
    removeItem(k: string) {
      delete store[k];
    },
    setItem(k: string, v: string) {
      store[k] = String(v);
    },
  };
  return new Proxy(store, {
    get(target, prop) {
      if (prop in methods) return Reflect.get(methods, prop);
      return Reflect.get(target, prop);
    },
    set(target, prop, value) {
      return Reflect.set(target, prop, String(value));
    },
    deleteProperty(target, prop) {
      return Reflect.deleteProperty(target, prop);
    },
    ownKeys(target) {
      return Reflect.ownKeys(target);
    },
    getOwnPropertyDescriptor(target, prop) {
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
  }) as unknown as Storage;
}

describe("UI security & injection guards", () => {
  it("allows only numeric TikTok video IDs in tiktokPlayerUrl", () => {
    expect(tiktokPlayerUrl("7400111222333")).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7400111222333\?/);
    expect(() => tiktokPlayerUrl("123/../../evil")).toThrow();
    expect(() => tiktokPlayerUrl("")).toThrow();
  });

  // BUG HUNT (Security - DOM XSS): LinkBadge uses parseWebUrl to validate host/icon, but still emits
  // raw `href={url}` directly into `<a>`, allowing javascript: or data: URLs from stored links.
  it.fails("blocks javascript: URLs from rendering as clickable <a href> in LinkBadge", () => {
    const html = renderToStaticMarkup(React.createElement(LinkBadge, { url: "javascript:alert(1)", label: "Brief" }));
    expect(html.toLowerCase()).not.toContain('href="javascript:');
  });

  // BUG HUNT (Render crash): typing or loading a %-malformed TikTok music URL crashes SoundCheck during render.
  it.fails("does not throw during render when SoundCheck receives a malformed TikTok sound link", () => {
    expect(() => renderToStaticMarkup(React.createElement(SoundCheck, { url: "https://www.tiktok.com/music/%ZZ-123456" }))).not.toThrow();
  });
});

describe("UI consistency & regression probes against origin/main", () => {
  // BUG HUNT (Product parity on origin/main): local user drafts in BrandCampaignRow link straight to the wizard
  // rather than their individual campaign page, and sample draft rows omit the Edit button.
  it.fails("routes user draft cards to /b/campaigns/draft-* and gives sample draft cards an Edit button", () => {
    const sample = { campaign: sampleCampaigns[0], status: "draft" as const, clips: 0, views: 0 };
    const sampleHtml = renderToStaticMarkup(React.createElement(BrandCampaignRow, { item: sample }));
    const localHtml = renderToStaticMarkup(
      React.createElement(BrandCampaignRow, {
        item: { ...sample, campaign: { ...sample.campaign, id: "draft-abc" } },
        local: { edit: "/b/campaigns/new?draft=abc", fund: "?fund=new&draft=abc" },
      }),
    );
    expect(localHtml).toContain('href="/b/campaigns/draft-abc"');
    expect(sampleHtml).toContain(">Edit<");
  });

  // BUG HUNT (Mobile layout parity): BrandCampaignPage on origin/main shrinks mobile campaign banner to size-12 (48x48px)
  // beside the h1 so it reads as a logo instead of a 16:9 campaign banner.
  it.fails("does not shrink the mobile campaign banner into a size-12 square beside h1", () => {
    const data = brandCampaignPage("studio-nine-s5")!;
    const html = renderToStaticMarkup(React.createElement(BrandCampaignPage, { data, sampleNow: SAMPLE_NOW.toISOString() }));
    expect(html).not.toContain("aspect-auto size-12 shrink-0 rounded-thumb @3xl/campaign:hidden");
  });

  // BUG HUNT (Mobile media parity): CampaignRow on phones ignores campaign.banner.image even when uploaded.
  it.fails("renders uploaded campaign thumbnail image in mobile CampaignRow", () => {
    const c = { ...sampleCampaigns[0], banner: { from: "#111111", to: "#222222", image: "data:image/jpeg;base64,AA" } };
    const html = renderToStaticMarkup(React.createElement(CampaignRow, { campaign: c, now: SAMPLE_NOW }));
    expect(html).toContain("data:image/jpeg;base64,AA");
  });
});

describe("StorageOwner cross-account isolation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("wipes only clippifi:* keys in both localStorage and sessionStorage when a different user signs in", () => {
    const local = memoryStorage();
    const session = memoryStorage();
    local.setItem("clippifi:owner", "user_A");
    local.setItem("clippifi:campaign-drafts", '{"d1":{}}');
    local.setItem("theme", "dark");
    session.setItem("clippifi:login:email", "a@clippifi.test");
    session.setItem("other:key", "keep");

    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", local);
    vi.stubGlobal("sessionStorage", session);

    renderToStaticMarkup(React.createElement(StorageOwner, { userId: "user_A" }));
    expect(local.getItem("clippifi:campaign-drafts")).toBe('{"d1":{}}');

    renderToStaticMarkup(React.createElement(StorageOwner, { userId: "user_B" }));
    expect(local.getItem("clippifi:owner")).toBe("user_B");
    expect(local.getItem("clippifi:campaign-drafts")).toBeNull();
    expect(session.getItem("clippifi:login:email")).toBeNull();
    expect(local.getItem("theme")).toBe("dark");
    expect(session.getItem("other:key")).toBe("keep");
  });
});
