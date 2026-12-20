import { describe, it, expect } from "vitest";
import { galleryReducer } from "../src/state.js";

const initial = { locked: false, examiningId: null };

describe("galleryReducer", () => {
  it("LOCK sets locked and keeps examiningId", () => {
    expect(galleryReducer(initial, { type: "LOCK" })).toEqual({ locked: true, examiningId: null });
  });
  it("UNLOCK returns to unlocked state", () => {
    expect(galleryReducer({ locked: true, examiningId: 26 }, { type: "UNLOCK" }))
      .toEqual({ locked: false, examiningId: null });
  });
  it("EXAMINE sets examiningId, EXAMINE null clears", () => {
    expect(galleryReducer(initial, { type: "EXAMINE", id: 26 }).examiningId).toBe(26);
    expect(galleryReducer({ locked: true, examiningId: 26 }, { type: "EXAMINE", id: null }).examiningId).toBeNull();
  });
  it("UNLOCK while examining clears examination", () => {
    expect(galleryReducer({ locked: true, examiningId: 41 }, { type: "UNLOCK" }).examiningId).toBeNull();
  });
});
