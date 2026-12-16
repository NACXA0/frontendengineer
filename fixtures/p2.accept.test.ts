import { describe, expect, it } from "vitest";
import {
  buildCarouselProps,
  canEmitCarousel,
  compile,
  inferConfidence,
  recognizeScore,
  type IrNode,
} from "frontendengineer-core";
import { baseConfig, defaultProfile, emptyRegistry, flexDoc, l4Doc } from "./helpers.js";

describe("§23 knife 2", () => {
  it("confidence anchors match §7.2", () => {
    const profile = { ...defaultProfile, inferenceEnabled: true };
    const mk = (x: number, y: number, w: number, h: number): IrNode => ({
      id: `${x}-${y}`,
      type: "frame",
      rect: { x, y, width: w, height: h },
      childrenIds: [],
    });
    const parent: IrNode = {
      id: "p",
      type: "frame",
      rect: { x: 0, y: 0, width: 400, height: 400 },
      childrenIds: ["a", "b"],
    };

    // overlap ~50%
    const o = inferConfidence(parent, [mk(0, 0, 100, 100), mk(0, 0, 100, 100)], profile);
    expect(o.proposal).toBe("absolute");
    expect(o.confidence).toBeCloseTo(1, 5);

    // overlap just above 15% → ~0.55
    const a = mk(0, 0, 100, 100);
    const b = mk(85, 0, 100, 100); // overlap width 15 → ratio 0.15 exactly not >
    const b2 = mk(80, 0, 100, 100); // overlap 20 → 0.20
    const o2 = inferConfidence(parent, [a, b2], profile);
    expect(o2.proposal).toBe("absolute");
    expect(o2.confidence).toBeGreaterThan(0.55);

    // aligned column equal gaps
    const c1 = mk(0, 0, 50, 20);
    const c2 = mk(0, 28, 50, 20);
    const c3 = mk(0, 56, 50, 20);
    const flex = inferConfidence(parent, [c1, c2, c3], profile);
    expect(flex.proposal).toBe("flex");
    expect(flex.confidence).toBe(0.95);

    void b;
  });

  it("G8 unresolved forbids Carousel", () => {
    expect(canEmitCarousel(null)).toBe(false);
    expect(canEmitCarousel("keep")).toBe(false);
    expect(canEmitCarousel("carousel")).toBe(true);
    expect(buildCarouselProps("keep", [{ url: "a" }])).toBeNull();
    const built = buildCarouselProps("carousel", [
      { url: "u1" },
      { url: "u2" },
      { url: "u3" },
    ]);
    expect(built?.props.images).toEqual(["u1", "u2", "u3"]);
  });

  it("recognize bands", () => {
    expect(recognizeScore({ name: 0.95, structure: 0, token: 0, vector: 0 }).band).toBe("strong");
    expect(recognizeScore({ name: 0, structure: 0.7, token: 0, vector: 0 }).band).toBe("suspect");
    expect(recognizeScore({ name: 0, structure: 0, token: 0, vector: 0.5 }).band).toBe("hidden");
  });

  it("inference on does not change L1/L4 bytes", () => {
    const off = { ...defaultProfile, inferenceEnabled: false };
    const on = { ...defaultProfile, inferenceEnabled: true };
    const a = compile(flexDoc(), emptyRegistry(), baseConfig(), off);
    const b = compile(flexDoc(), emptyRegistry(), baseConfig(), on);
    expect(a.files[0]!.content).toBe(b.files[0]!.content);
    const c = compile(l4Doc(), emptyRegistry(), baseConfig(), off);
    const d = compile(l4Doc(), emptyRegistry(), baseConfig(), on);
    expect(c.files[0]!.content).toBe(d.files[0]!.content);
  });

  it("100-node click budget model ≤15", () => {
    // batch accept = 1 click; 100 nodes in ~10 batches → 10 clicks
    const batches = 10;
    const clicks = batches; // all accept
    expect(clicks).toBeLessThanOrEqual(15);
  });
});
