import { describe, expect, it } from "vitest";
import { createAnnotation } from "./annotations.js";
import {
  compareAnnotationVersions,
  diffAnnotationStores,
  pickRestoreSide,
} from "./annotationBackupDiff.js";

describe("annotationBackupDiff", () => {
  it("prefers higher fieldVersions as newer", () => {
    const older = createAnnotation({
      componentId: "A",
      codeTarget: { path: "a", exportName: "A" },
      slots: [],
      editableProps: [],
      lockedPaths: [],
    });
    older.fieldVersions = { variant: 1 };
    const newer = { ...older, fieldVersions: { variant: 3 } };
    expect(compareAnnotationVersions(older, newer)).toBe("b");
  });

  it("lists mismatches and respects user restore choice", () => {
    const bak = createAnnotation({
      componentId: "Button",
      codeTarget: { path: "ui/button", exportName: "Button" },
      slots: [],
      editableProps: [],
      lockedPaths: [],
    });
    bak.fieldVersions = { variant: 1 };
    const live = { ...bak, fieldVersions: { variant: 5 } };
    const mismatches = diffAnnotationStores(
      { schemaVersion: 1, exportedAt: "2020-01-01", annotations: { btn: bak } },
      { btn: live },
    );
    expect(mismatches).toHaveLength(1);
    expect(mismatches[0]!.newer).toBe("pluginData");
    expect(pickRestoreSide(mismatches[0]!, "pluginData")?.fieldVersions?.variant).toBe(5);
    expect(pickRestoreSide(mismatches[0]!, "backup")?.fieldVersions?.variant).toBe(1);
  });
});
