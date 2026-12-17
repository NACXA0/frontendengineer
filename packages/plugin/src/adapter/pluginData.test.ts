import { describe, expect, it } from "vitest";
import { createAnnotation } from "frontendengineer-core";
import {
  createMemoryShape,
  readAnnotationFromShape,
  resolveAnnotationForShape,
  writeAnnotationToShape,
} from "./pluginData.js";

describe("pluginData adapter", () => {
  it("round-trips annotation with schemaVersion", () => {
    const shape = createMemoryShape({ id: "main", isMainComponent: true });
    const ann = createAnnotation({
      componentId: "Button",
      codeTarget: { path: "ui/Button", exportName: "Button" },
      slots: [],
      editableProps: [],
      lockedPaths: [],
    });
    expect(writeAnnotationToShape(shape, ann).ok).toBe(true);
    const read = readAnnotationFromShape(shape);
    expect(read?.schemaVersion).toBe(1);
    expect(read?.componentId).toBe("Button");
  });

  it("instance inherits readonly from main", () => {
    const main = createMemoryShape({ id: "main", isMainComponent: true });
    const ann = createAnnotation({
      componentId: "Card",
      codeTarget: { path: "ui/Card", exportName: "Card" },
      slots: [],
      editableProps: [],
      lockedPaths: [],
    });
    writeAnnotationToShape(main, ann);
    const inst = createMemoryShape({
      id: "inst",
      component: { id: "main" },
      mainComponent: main,
    });
    const resolved = resolveAnnotationForShape(inst, new Map([["main", main]]));
    expect(resolved.readonly).toBe(true);
    expect(resolved.annotation?.componentId).toBe("Card");
  });
});
