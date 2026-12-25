import { describe, expect, it } from "vitest";
import { profileImage } from "./profile-image";

describe("profileImage", () => {
  it("never shows a Google picture, which may just be the person's initial", () => {
    expect(profileImage("https://lh3.googleusercontent.com/a/ACg8ocExample=s96-c")).toBeNull();
  });

  it("keeps TikTok pictures and our own", () => {
    expect(profileImage("https://p16-sign.tiktokcdn-us.com/avatar.jpeg?x-expires=1")).toBe("https://p16-sign.tiktokcdn-us.com/avatar.jpeg?x-expires=1");
    expect(profileImage("/samples/ada.webp")).toBe("/samples/ada.webp");
  });

  it("has nothing to show without a picture", () => {
    expect(profileImage(null)).toBeNull();
    expect(profileImage("")).toBeNull();
  });
});
