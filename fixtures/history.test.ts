import { describe, expect, it } from "vitest";
import {
  MAX_UNDO,
  cloneJson,
  createHistory,
  historyPush,
  historyRedo,
  historyUndo,
} from "../packages/plugin/src/ui/history.js";

describe("history undo/redo", () => {
  it("pushes, undoes, and redoes with cap", () => {
    const h = createHistory<number>();
    for (let i = 0; i < 25; i++) historyPush(h, i);
    expect(h.undo.length).toBe(MAX_UNDO);
    expect(h.undo[0]).toBe(5);

    let cur = 99;
    const prev = historyUndo(h, cur);
    expect(prev).toBe(24);
    expect(h.redo).toEqual([99]);

    const next = historyRedo(h, prev!);
    expect(next).toBe(99);
    expect(h.undo.at(-1)).toBe(24);
  });

  it("cloneJson deep-copies trees", () => {
    const a = { id: "x", kids: [{ n: 1 }] };
    const b = cloneJson(a);
    b.kids[0]!.n = 2;
    expect(a.kids[0]!.n).toBe(1);
  });
});
