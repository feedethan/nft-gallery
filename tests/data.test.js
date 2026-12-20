import { describe, it, expect } from "vitest";
import { NFTS, COLLECTION } from "../src/data/nfts.js";

describe("nfts data", () => {
  it("has exactly 50 NFTs with id/name/image", () => {
    expect(NFTS).toHaveLength(50);
    for (const n of NFTS) {
      expect(typeof n.id).toBe("number");
      expect(n.name).toMatch(/^Hooja #\d+$/);
      expect(n.image).toMatch(/^https:\/\/i2c\.seadn\.io\/.*\?w=512$/);
    }
  });
  it("ids are unique", () => {
    expect(new Set(NFTS.map((n) => n.id)).size).toBe(50);
  });
  it("COLLECTION has required fields", () => {
    expect(COLLECTION.name).toBe("Hooja");
    expect(typeof COLLECTION.totalSupply).toBe("number");
    expect(COLLECTION.sourceUrl).toMatch(/^https:\/\/opensea\.io\//);
    expect(COLLECTION.description.length).toBeGreaterThan(10);
  });
});
