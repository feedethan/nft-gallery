import { describe, it, expect } from "vitest";
import { frameExamineUpdate, keyExamineUpdate } from "../src/examineLogic.js";

describe("frameExamineUpdate", () => {
  it("closes the panel when looking at a different in-range painting", () => {
    expect(frameExamineUpdate({ hitId: 2, examiningId: 1 })).toBeNull();
  });
  it("keeps examining while still looking at the same painting", () => {
    expect(frameExamineUpdate({ hitId: 1, examiningId: 1 })).toBe(1);
  });
  it("closes when the painting leaves range entirely", () => {
    expect(frameExamineUpdate({ hitId: null, examiningId: 1 })).toBeNull();
  });
  it("never auto-opens while not examining", () => {
    expect(frameExamineUpdate({ hitId: 2, examiningId: null })).toBeNull();
  });
});

describe("keyExamineUpdate", () => {
  it("opens the in-range painting when not examining", () => {
    expect(keyExamineUpdate({ hitId: 2, examiningId: null })).toBe(2);
  });
  it("closes when pressing E while examining the same painting", () => {
    expect(keyExamineUpdate({ hitId: 2, examiningId: 2 })).toBeNull();
  });
  it("switches to another in-range painting when pressing E", () => {
    expect(keyExamineUpdate({ hitId: 3, examiningId: 2 })).toBe(3);
  });
  it("does nothing when nothing is in range", () => {
    expect(keyExamineUpdate({ hitId: null, examiningId: 2 })).toBe(2);
  });
});
