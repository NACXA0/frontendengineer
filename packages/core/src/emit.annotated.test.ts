import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  arbitrate,
  emitPage,
  type AnnotationsFile,
  type ArbitratedNode,
  type ComponentAnnotation,
  type IrDocument,
  type Profile,
  type ProjectConfig,
  type Registry,
} from "./index.js";

interface GoldenFixture {
  doc: IrDocument;
  registry: Registry;
  annotations: Record<string, ComponentAnnotation>;
}

const goldenPath = resolve(
  __dirname,
  "../../../fixtures/golden/annotated-button.ir.json",
);
const expectedTsxPath = resolve(
  __dirname,
  "../../../fixtures/golden/annotated-button.tsx",
);

const baseProfile: Profile = {
  alignTolerancePx: 2,
  equalGapVariance: 4,
  relaxedGapVariance: 16,
  overlapRatio: 0.15,
  autoApplyConfidence: 0.85,
  queueConfidence: 0.5,
  snapTolerancePx: 1,
  inferenceEnabled: false,
  viewports: [1440],
};

const baseConfig: ProjectConfig = {
  schemaVersion: 1,
  aliases: { components: "src/components" },
  registry: ".frontendengineer/registry.json",
  uiLibrary: "radix",
  iconLibrary: "lucide",
  fontsDir: "fonts",
  daemon: { port: 0 },
  httpApi: { enabled: false },
};

function loadGolden(): GoldenFixture {
  const raw = JSON.parse(readFileSync(goldenPath, "utf8")) as GoldenFixture;
  return raw;
}

function buildNodes(g: GoldenFixture): ArbitratedNode[] {
  return arbitrate(g.doc, g.registry, baseProfile);
}

function contractRegion(tsx: string): string {
  const lines = tsx.split("\n");
  const line = lines.find((l) => l.includes("data-fe-id={\"btn\"}"));
  if (!line) throw new Error("contract line not found in emitted tsx");
  return line;
}

describe("emit.annotated golden", () => {
  it("byte-stable contract region matches fixture", () => {
    const g = loadGolden();
    const nodes = buildNodes(g);
    const result = emitPage(g.doc, nodes, baseProfile, baseConfig, {
      annotations: g.annotations,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const tsx = result.files.find((f) => f.path.endsWith(".tsx"))!.content;
    const expected = readFileSync(expectedTsxPath, "utf8");
    const actualRegion = contractRegion(tsx);
    const expectedRegion = contractRegion(expected);
    expect(actualRegion).toBe(expectedRegion);
  });

  it("emits import for codeTarget path/exportName", () => {
    const g = loadGolden();
    const nodes = buildNodes(g);
    const result = emitPage(g.doc, nodes, baseProfile, baseConfig, {
      annotations: g.annotations,
    });
    expect(result.ok).toBe(true);
    const tsx = result.files.find((f) => f.path.endsWith(".tsx"))!.content;
    expect(tsx).toContain(`import { Button } from "ui/Button";`);
  });

  it("round-trip: parse contract fields back from tsx → diff empty", () => {
    const g = loadGolden();
    const nodes = buildNodes(g);
    const result = emitPage(g.doc, nodes, baseProfile, baseConfig, {
      annotations: g.annotations,
    });
    expect(result.ok).toBe(true);
    const tsx = result.files.find((f) => f.path.endsWith(".tsx"))!.content;

    const ann = g.annotations["btn"]!;

    const importMatch = tsx.match(/import\s+\{\s*(\w+)\s*\}\s+from\s+"([^"]+)";/);
    expect(importMatch).not.toBeNull();
    const parsedExportName = importMatch![1]!;
    const parsedPath = importMatch![2]!;

    expect(parsedExportName).toBe(ann.codeTarget.exportName);
    expect(parsedPath).toBe("ui/Button");

    const feIdMatch = tsx.match(/data-fe-id=\{"([^"]*)"\}/);
    expect(feIdMatch).not.toBeNull();
    const parsedShapeId = feIdMatch![1]!;
    expect(parsedShapeId).toBe("btn");
    expect(parsedShapeId).toBe(ann.componentId);

    const labelMatch = tsx.match(/label="([^"]*)"/);
    expect(labelMatch).not.toBeNull();
    const labelSlot = ann.slots.find((s) => s.name === "label");
    expect(labelMatch![1]!).toBe(labelSlot?.text ?? "");

    const variantMatch = tsx.match(/variant="([^"]*)"/);
    expect(variantMatch).not.toBeNull();
    const variantProp = ann.editableProps.find((p) => p.name === "variant");
    expect(variantMatch![1]!).toBe(String(variantProp?.value));

    const disabledMatch = tsx.match(/disabled=\{false\}/);
    expect(disabledMatch).not.toBeNull();
    const disabledProp = ann.editableProps.find((p) => p.name === "disabled");
    expect(disabledProp?.value).toBe(false);
  });

  it("instance nodes are readonly (data-fe-readonly=true)", () => {
    const g = loadGolden();
    const doc: IrDocument = {
      ...g.doc,
      pageId: "Buttons",
      nodes: [
        {
          ...g.doc.nodes[0]!,
          id: "btn-inst",
          component: { mainId: "btn", isInstance: true },
        },
      ],
    };
    const reg: Registry = {
      ...g.registry,
      shapes: {
        "btn-inst": {
          fingerprint: "btn-fp",
          level: "L0",
          codeBinding: { path: "ui/Button.tsx", exportName: "Button" },
        },
      },
    };
    const nodes = arbitrate(doc, reg, baseProfile);
    const result = emitPage(doc, nodes, baseProfile, baseConfig, {
      annotations: g.annotations,
    });
    expect(result.ok).toBe(true);
    const tsx = result.files.find((f) => f.path.endsWith(".tsx"))!.content;
    expect(tsx).toContain('data-fe-readonly="true"');
  });

  it("unannotated L1 nodes carry data-fe-id and data-fe-unannotated", () => {
    const doc: IrDocument = {
      schemaVersion: 1,
      pageId: "Plain",
      viewport: { width: 1440, dpr: 2 },
      nodes: [
        {
          id: "row",
          type: "frame",
          rect: { x: 0, y: 0, width: 200, height: 40 },
          childrenIds: [],
          layout: { type: "flex", direction: "row" },
        },
      ],
    };
    const reg: Registry = {
      schemaVersion: 1,
      shapes: {},
      components: {},
      libraries: { detected: [] },
    };
    const nodes = arbitrate(doc, reg, baseProfile);
    const result = emitPage(doc, nodes, baseProfile, baseConfig, {});
    expect(result.ok).toBe(true);
    const tsx = result.files.find((f) => f.path.endsWith(".tsx"))!.content;
    expect(tsx).toContain('data-fe-id={"row"}');
    expect(tsx).toContain('data-fe-unannotated="true"');
  });
});

describe("emit.annotated annotations file round-trip via AnnotationsFile", () => {
  it("serialize then parse preserves contract", () => {
    const g = loadGolden();
    const file: AnnotationsFile = {
      schemaVersion: 1,
      exportedAt: "2026-12-17T00:00:00.000Z",
      annotations: g.annotations,
    };
    const text = JSON.stringify(file, null, 2);
    const parsed = JSON.parse(text) as AnnotationsFile;
    const ann = parsed.annotations["btn"]!;
    expect(ann.codeTarget.exportName).toBe("Button");
    expect(ann.slots[0]!.text).toBe("Save");
    expect(ann.editableProps[1]!.value).toBe(false);
  });
});
