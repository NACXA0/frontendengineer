import { describe, expect, it } from "vitest";
import { inferConfidence } from "./confidence.js";
import type { IrNode, Profile } from "./types.js";
import profileJson from "../../../fixtures/profile.default.json";

const profile = { ...(profileJson as Profile), inferenceEnabled: true };

function box(id: string, x: number, y: number, w: number, h: number): IrNode {
  return { id, type: "frame", rect: { x, y, width: w, height: h }, childrenIds: [] };
}

describe("confidence unit", () => {
  const parent = box("p", 0, 0, 500, 500);

  it("overlap 50% → c=1", () => {
    const r = inferConfidence(parent, [box("a", 0, 0, 100, 100), box("b", 0, 0, 100, 100)], profile);
    expect(r.confidence).toBe(1);
    expect(r.proposal).toBe("absolute");
  });

  it("overlap 15% boundary uses flex path if not greater", () => {
    // exactly 15% should NOT enter overlap branch (> 0.15)
    const r = inferConfidence(
      parent,
      [box("a", 0, 0, 100, 100), box("b", 85, 0, 100, 100)],
      profile,
    );
    // overlap area 15*100/10000 = 0.15 — not greater, so flex/absolute aligned logic
    expect(r.confidence).toBeGreaterThanOrEqual(0.35);
  });
});
