import { describe, expect, it } from "vitest";
import { cleanName, nameProblem } from "./display-name";

describe("cleanName", () => {
  it("tidies spaces", () => {
    expect(cleanName("  Ada   Okafor ")).toBe("Ada Okafor");
  });
});

describe("nameProblem", () => {
  it("accepts real names and handles", () => {
    expect(nameProblem("Ada")).toBeNull();
    expect(nameProblem("Ada Okafor")).toBeNull();
    expect(nameProblem("clipsbyada_")).toBeNull();
    expect(nameProblem("Adéọlá")).toBeNull();
  });
  it("explains what's wrong", () => {
    expect(nameProblem(" ")).toBe("At least 2 letters.");
    expect(nameProblem("A")).toBe("At least 2 letters.");
    expect(nameProblem("x".repeat(51))).toBe("Up to 50 characters.");
    expect(nameProblem("12345")).toBe("Use at least one letter.");
  });
});
