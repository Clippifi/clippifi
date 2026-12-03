import { describe, expect, it } from "vitest";
import { linkService, parseWebUrl } from "@/lib/link-kind";

describe("link kind", () => {
  it("recognises the services brands share", () => {
    expect(linkService("https://drive.google.com/drive/folders/abc")).toBe("drive");
    expect(linkService("https://docs.google.com/document/d/abc/edit")).toBe("docs");
    expect(linkService("https://docs.google.com/spreadsheets/d/abc")).toBe("sheets");
    expect(linkService("https://docs.google.com/presentation/d/abc")).toBe("slides");
    expect(linkService("https://www.notion.so/team/Brief-123")).toBe("notion");
    expect(linkService("https://acme.notion.site/Brief-123")).toBe("notion");
    expect(linkService("https://www.dropbox.com/scl/fo/abc")).toBe("dropbox");
    expect(linkService("https://youtu.be/abc")).toBe("youtube");
    expect(linkService("https://www.figma.com/file/abc")).toBe("figma");
    expect(linkService("https://acme.sharepoint.com/:w:/g/abc")).toBe("word");
  });

  it("doesn't trust look-alike hosts", () => {
    expect(linkService("https://drive.google.com.evil.io/x")).toBeNull();
    expect(linkService("https://notnotion.so/x")).toBeNull();
  });

  it("knows a valid link from text", () => {
    expect(linkService("https://brand.com/press-kit")).toBeNull();
    expect(parseWebUrl("https://brand.com/press-kit")).not.toBeNull();
    expect(parseWebUrl("brand.com/kit")).toBeNull();
    expect(parseWebUrl("javascript:alert(1)")).toBeNull();
  });
});
