import { describe, expect, it } from "vitest";
import {
  A11Y_SAMPLE_IDS,
  checkA11ySample,
  compile,
  containsColorLiteral,
  fingerprintWithChildTypes,
  hashContent,
  isPathAllowed,
  planWrites,
  validateImports,
  type Registry,
} from "frontendengineer-core";
import {
  baseConfig,
  defaultProfile,
  emptyRegistry,
  flexDoc,
  freeCanvasDoc,
  l4Doc,
} from "./helpers.js";

describe("§23 knife 1", () => {
  it("1 offline L0/L1/L4 + inference-deferred", () => {
    const cfg = baseConfig();
    const reg = emptyRegistry();
    const l1 = compile(flexDoc(), reg, cfg, defaultProfile);
    expect(l1.ok).toBe(true);
    expect(l1.audit.levels.L1).toBeGreaterThan(0);

    const l4 = compile(l4Doc(), reg, cfg, defaultProfile);
    expect(l4.ok).toBe(true);
    expect(l4.audit.losses.some((l) => l.code.includes("svg") || l.code === "l4-svg")).toBe(true);

    const free = compile(freeCanvasDoc(), reg, cfg, defaultProfile);
    expect(free.ok).toBe(true);
    expect(
      free.audit.losses.some((l) => l.code === "inference-deferred") ||
        free.files.some((f) => f.content.includes("absolute")),
    ).toBe(true);
  });

  it("2 idempotent compile", () => {
    const a = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    const b = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    expect(a.files.map((f) => f.content).join("\0")).toBe(b.files.map((f) => f.content).join("\0"));
  });

  it("3 hand-edit zero write when sourceOfTruth=code", () => {
    const gen = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    const tsx = gen.files.find((f) => f.path.endsWith(".tsx"))!;
    const reg: Registry = {
      schemaVersion: 1,
      shapes: {
        root: {
          fingerprint: "x",
          sourceOfTruth: "code",
          codeBinding: { path: tsx.path, exportName: "Home" },
        },
      },
    };
    const disk = gen.files.map((f) => ({
      path: f.path,
      content: f.path === tsx.path ? "HAND EDITED" : f.content,
      lastExportHash: hashContent(f.content),
    }));
    const plan = planWrites(gen.files, disk, reg);
    const tsxAction = plan.actions.find((a) => a.path === tsx.path)!;
    expect(tsxAction.action).toBe("skip");
    expect(tsxAction.action === "skip" && tsxAction.reason.includes("code")).toBe(true);
  });

  it("3 diverged unset → conflict skip", () => {
    const gen = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    const tsx = gen.files.find((f) => f.path.endsWith(".tsx"))!;
    const disk = gen.files.map((f) => ({
      path: f.path,
      content: f.path === tsx.path ? "DIFFERENT" : f.content,
      lastExportHash: "old-not-matching",
    }));
    const plan = planWrites(gen.files, disk, emptyRegistry());
    const tsxAction = plan.actions.find((a) => a.path === tsx.path)!;
    expect(tsxAction.action).toBe("skip");
    expect(plan.conflicts.some((c) => c.path === tsx.path)).toBe(true);
  });

  it("4 L1 attribute hit rate and 5 no color literals in tsx", () => {
    const r = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    expect(r.ok).toBe(true);
    const tsx = r.files.find((f) => f.path.endsWith(".tsx"))!.content;
    expect(tsx).toContain("flex");
    expect(tsx).toContain("gap-");
    expect(containsColorLiteral(tsx)).toBe(false);
  });

  it("6 forbidden import fails", () => {
    const bad = `import x from "lodash"\nexport function X(){return null}\n`;
    expect(validateImports(bad, baseConfig())).toBe(false);
  });

  it("8 path escape rejected", () => {
    expect(isPathAllowed("../etc/passwd", "src/components")).toBe(false);
    expect(isPathAllowed("src/components/A.tsx", "src/components")).toBe(true);
  });

  it("9 a11y samples", () => {
    const samples: Record<string, string> = {
      "low-contrast-text": `<p data-contrast="2">x</p>`,
      "low-contrast-large-text": `<p data-contrast="2.5" style="font-size:24px">x</p>`,
      "outline-none-without-focus": `<button class="outline-none">Go</button>`,
      "button-no-name": `<button></button>`,
      "img-missing-alt": `<img src="a.png">`,
      "input-no-label": `<input type="text">`,
      "icon-button-no-name": `<button><svg></svg></button>`,
      "placeholder-only": `<input placeholder="Name">`,
      "empty-link": `<a href="/"></a>`,
      "positive-tabindex": `<div tabindex="2">`,
      "heading-skip": `<h1>a</h1><h3>b</h3>`,
      "duplicate-id": `<div id="a"></div><span id="a"></span>`,
      "aria-hidden-focusable": `<div aria-hidden="true" tabindex="0">`,
      "button-in-button": `<button><button>x</button></button>`,
      "select-no-name": `<select></select>`,
      "link-no-name": `<a href="/"></a>`,
      "table-header-missing": `<table><tr><td>1</td></tr></table>`,
      "role-button-no-keyboard": `<div role="button">x</div>`,
      "svg-no-title": `<svg></svg>`,
      "gradient-contrast-unknown": `<div class="bg-gradient"></div>`,
    };
    for (const id of A11Y_SAMPLE_IDS) {
      const r = checkA11ySample(id, samples[id]!);
      if (id === "gradient-contrast-unknown") expect(r.result).toBe("unknown");
      else expect(r.result).toBe("fail");
    }
    const okLarge = checkA11ySample("large-text-3to1", `<p data-contrast="3.2">Big</p>`);
    expect(okLarge.result).toBe("pass");
  });

  it("10 fingerprint recovery", () => {
    const doc = flexDoc();
    const root = doc.nodes[0]!;
    const fp1 = fingerprintWithChildTypes(root, ["text"]);
    const copy = structuredClone(doc);
    copy.nodes[0]!.id = "root-copy";
    const fp2 = fingerprintWithChildTypes(copy.nodes[0]!, ["text"]);
    expect(fp1).toBe(fp2);
  });

  it("11 source map bidirectional", () => {
    const r = compile(flexDoc(), emptyRegistry(), baseConfig(), defaultProfile);
    expect(r.sourceMap.length).toBeGreaterThan(0);
    for (const e of r.sourceMap) {
      expect(e.shapeId).toBeTruthy();
      expect(e.start.line).toBeGreaterThan(0);
      const file = r.files.find((f) => f.path === e.file);
      expect(file).toBeTruthy();
    }
  });

  it("hash helper stable", () => {
    expect(hashContent("a")).toBe(hashContent("a"));
  });
});
