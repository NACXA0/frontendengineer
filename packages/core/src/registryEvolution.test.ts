import { describe, expect, it } from "vitest";
import { createAnnotation } from "./annotations.js";
import { detectLibraryDrift } from "./registryEvolution.js";

describe("registry evolution", () => {
  it("says migration needed when component missing", () => {
    const ann = createAnnotation({
      componentId: "OldBtn",
      codeTarget: { path: "ui/Old", exportName: "OldBtn" },
      slots: [],
      editableProps: [],
      lockedPaths: [],
      registryVersion: "1.0.0",
    });
    const drift = detectLibraryDrift(ann, {
      version: "2.0.0",
      componentIds: new Set(["Button"]),
      propsByComponent: new Map(),
    });
    expect(drift.kind).toBe("library-stale");
    if (drift.kind === "library-stale") {
      expect(drift.message).toContain("迁移");
      expect(drift.message).not.toContain("不合法");
    }
  });

  it("flags renamed props as library-stale", () => {
    const ann = createAnnotation({
      componentId: "Button",
      codeTarget: { path: "ui/Button", exportName: "Button" },
      slots: [],
      editableProps: [{ name: "oldVariant", type: "string", value: "a" }],
      lockedPaths: [],
    });
    const drift = detectLibraryDrift(ann, {
      version: "2.0.0",
      componentIds: new Set(["Button"]),
      propsByComponent: new Map([["Button", new Set(["variant"])]]),
    });
    expect(drift.kind).toBe("library-stale");
  });
});
