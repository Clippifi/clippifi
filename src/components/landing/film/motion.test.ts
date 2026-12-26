import { describe, expect, it } from "vitest";
import { bezier, clamp, during, handAt, steady, valueAt, type Point, type Track } from "./motion";

describe("film motion", () => {
  it("holds the first and last value outside the track", () => {
    const track: Track<number> = [[1, 10], [2, 20, steady]];
    expect(valueAt(track, 0)).toBe(10);
    expect(valueAt(track, 1.5)).toBe(15);
    expect(valueAt(track, 9)).toBe(20);
  });

  it("moves every part of a position together", () => {
    const track: Track<Point> = [[0, [0, 100]], [1, [10, 200], steady]];
    expect(valueAt(track, 0.5)).toEqual([5, 150]);
  });

  it("bends a hand's path but still starts and lands exactly", () => {
    const track: Track<Point> = [[0, [0, 0]], [1, [400, 0], steady]];
    expect(handAt(track, 0)).toEqual([0, 0]);
    expect(handAt(track, 1)).toEqual([400, 0]);
    expect(handAt(track, 0.5)[1]).toBeLessThan(-10);
  });

  it("matches a straight cubic-bezier and stays inside 0 and 1", () => {
    expect(bezier(0.25, 0.25, 0.75, 0.75)(0.4)).toBeCloseTo(0.4, 3);
    expect(bezier(0.45, 0, 0.12, 1)(2)).toBe(1);
    expect(clamp(-3)).toBe(0);
  });

  it("fades in, holds, and fades out", () => {
    expect(during(0, 1, 3, 0.5)).toBe(0);
    expect(during(2, 1, 3, 0.5)).toBe(1);
    expect(during(3.25, 1, 3, 0.5)).toBe(0.5);
  });
});
