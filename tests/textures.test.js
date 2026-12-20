import { describe, it, expect } from "vitest";
import { wallPattern, floorPattern, ceilingPattern, framePattern, facePattern, grassTopPattern, dirtPattern, cobblePattern, stonePattern } from "../src/textures.js";

describe("pixel patterns", () => {
  it("all patterns are square RGBA arrays with variation", () => {
    for (const p of [wallPattern(), floorPattern(), ceilingPattern(), framePattern(), facePattern(), grassTopPattern(), dirtPattern(), cobblePattern(), stonePattern()]) {
      expect(p.size).toBeGreaterThan(4);
      expect(p.data.length).toBe(p.size * p.size * 4);
      const colors = new Set();
      for (let i = 0; i < p.data.length; i += 4) colors.add(`${p.data[i]},${p.data[i+1]},${p.data[i+2]}`);
      expect(colors.size).toBeGreaterThan(4); // not a flat fill
    }
  });
  it("patterns are deterministic", () => {
    expect(wallPattern().data).toEqual(wallPattern().data);
  });
});
