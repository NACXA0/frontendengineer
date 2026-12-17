#!/usr/bin/env node
/**
 * pluginData write→read probe.
 *
 * Usage:
 *   node scripts/plugin-data-probe.mjs [--mode=memory|live] [--penpot-version=2.x] [--deploy=cloud|self-hosted]
 *
 * Live mode expects a Penpot plugin host to inject globalThis.__FE_PROBE_SHAPES__.
 * Memory mode exercises the in-process fake shape API and writes the support matrix.
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "docs", "editor");
const MATRIX_PATH = join(OUT_DIR, "plugin-data-support-matrix.md");
const JSON_PATH = join(OUT_DIR, "plugin-data-probe-results.json");

const SCHEMA_VERSION = 1;
const NS = "frontendengineer";
const KEY = `${NS}:annotation`;

function parseArgs(argv) {
  const out = { mode: "memory", penpotVersion: "unknown", deploy: "unknown" };
  for (const a of argv.slice(2)) {
    if (a.startsWith("--mode=")) out.mode = a.slice(7);
    else if (a.startsWith("--penpot-version=")) out.penpotVersion = a.slice(17);
    else if (a.startsWith("--deploy=")) out.deploy = a.slice(9);
  }
  return out;
}

function createMemoryShape(partial) {
  const store = { ...(partial.pluginData ?? {}) };
  return {
    ...partial,
    id: partial.id,
    pluginData: store,
    getPluginData: (key) => store[key] ?? null,
    setPluginData: (key, value) => {
      store[key] = value;
    },
    getPluginDataKeys: () => Object.keys(store),
  };
}

function sampleAnnotation(componentId) {
  return {
    schemaVersion: SCHEMA_VERSION,
    registryVersion: "1.0.0",
    componentId,
    codeTarget: { path: "src/components/Button.tsx", exportName: "Button" },
    slots: [{ name: "label", text: "Click" }],
    editableProps: [
      { name: "variant", type: "enum", enumValues: ["solid", "outline"], value: "solid" },
    ],
    lockedPaths: [],
    fieldVersions: { "editableProps.variant": 1 },
    updatedAt: new Date().toISOString(),
    updatedBy: "editor",
  };
}

function roundTrip(shape, annotation) {
  const payload = JSON.stringify(annotation);
  if (typeof shape.setPluginData !== "function" && !shape.pluginData) {
    return { ok: false, reason: "no-pluginData-api" };
  }
  if (shape.setPluginData) shape.setPluginData(KEY, payload);
  else shape.pluginData[KEY] = payload;

  let raw;
  if (typeof shape.getPluginData === "function") raw = shape.getPluginData(KEY);
  else raw = shape.pluginData?.[KEY];

  if (raw == null) return { ok: false, reason: "read-null" };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return { ok: false, reason: `parse-error: ${e.message}` };
  }
  if (parsed.schemaVersion !== annotation.schemaVersion) {
    return { ok: false, reason: "schemaVersion-mismatch", read: parsed };
  }
  if (JSON.stringify(parsed) !== JSON.stringify(annotation)) {
    return { ok: false, reason: "payload-mismatch", read: parsed };
  }
  return { ok: true, read: parsed };
}

function runMemoryMatrix(args) {
  const results = [];

  // 1. Ordinary shape
  {
    const shape = createMemoryShape({ id: "shape-1", type: "frame", name: "Frame" });
    const ann = sampleAnnotation("btn");
    const r = roundTrip(shape, ann);
    results.push({
      case: "ordinary-shape",
      ...r,
      notes: "plain frame accepts pluginData",
    });
  }

  // 2. Batch write
  {
    const shapes = Array.from({ length: 20 }, (_, i) =>
      createMemoryShape({ id: `batch-${i}`, type: "frame" }),
    );
    const ann = sampleAnnotation("batch-btn");
    let allOk = true;
    let failReason = null;
    for (const s of shapes) {
      const r = roundTrip(s, ann);
      if (!r.ok) {
        allOk = false;
        failReason = r.reason;
        break;
      }
    }
    results.push({
      case: "batch-write",
      ok: allOk,
      reason: failReason,
      count: shapes.length,
      notes: "20 shapes sequential write/read",
    });
  }

  // 3. Main component
  {
    const main = createMemoryShape({
      id: "main-1",
      type: "component",
      isMainComponent: true,
      name: "Button",
    });
    const ann = sampleAnnotation("Button");
    const r = roundTrip(main, ann);
    results.push({ case: "main-component", ...r, notes: "annotation lives on main" });
  }

  // 4. Instance inherits (read from main; instance has no own write)
  {
    const main = createMemoryShape({
      id: "main-2",
      type: "component",
      isMainComponent: true,
    });
    const ann = sampleAnnotation("Card");
    roundTrip(main, ann);
    const instance = createMemoryShape({
      id: "inst-1",
      type: "instance",
      component: { id: "main-2" },
      mainComponent: main,
    });
    const inherited = (() => {
      const raw = main.getPluginData(KEY);
      return raw ? JSON.parse(raw) : null;
    })();
    const instanceOwn = instance.getPluginData(KEY);
    results.push({
      case: "instance-inherits",
      ok: inherited?.componentId === "Card" && instanceOwn == null,
      notes: "instance must not store annotation; inherits from main",
      inheritedOk: inherited?.componentId === "Card",
      instanceHasOwn: instanceOwn != null,
    });
  }

  // 5. Library component (simulated as main from external file id)
  {
    const libMain = createMemoryShape({
      id: "lib-main-1",
      type: "component",
      isMainComponent: true,
      name: "LibButton",
      libraryFileId: "lib-file-1",
    });
    const ann = sampleAnnotation("LibButton");
    const r = roundTrip(libMain, ann);
    results.push({
      case: "library-component",
      ...r,
      notes: "library main component pluginData round-trip (memory)",
    });
  }

  // 6. File copy — new ids, data copied with shape clone
  {
    const original = createMemoryShape({ id: "orig-1", type: "component", isMainComponent: true });
    const ann = sampleAnnotation("Copied");
    roundTrip(original, ann);
    const copied = createMemoryShape({
      id: "copy-1",
      type: "component",
      isMainComponent: true,
      pluginData: { ...original.pluginData },
    });
    const raw = copied.getPluginData(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    results.push({
      case: "file-copy",
      ok: parsed?.componentId === "Copied" && parsed?.schemaVersion === SCHEMA_VERSION,
      notes: "copied shape retains pluginData payload; new id is not treated as delete",
      newId: copied.id,
      oldId: original.id,
    });
  }

  // schemaVersion present
  {
    const shape = createMemoryShape({ id: "sv-1" });
    const ann = sampleAnnotation("SV");
    const r = roundTrip(shape, ann);
    results.push({
      case: "schemaVersion",
      ok: r.ok && r.read?.schemaVersion === SCHEMA_VERSION,
      schemaVersion: r.read?.schemaVersion,
      notes: "annotations carry schemaVersion",
    });
  }

  return {
    mode: "memory",
    penpotVersion: args.penpotVersion,
    deploy: args.deploy,
    ranAt: new Date().toISOString(),
    results,
    allPassed: results.every((r) => r.ok),
  };
}

function runLiveMatrix(args) {
  const shapes = globalThis.__FE_PROBE_SHAPES__;
  if (!Array.isArray(shapes) || shapes.length === 0) {
    return {
      mode: "live",
      penpotVersion: args.penpotVersion,
      deploy: args.deploy,
      ranAt: new Date().toISOString(),
      results: [
        {
          case: "live-host",
          ok: false,
          reason: "no-shapes",
          notes: "Inject globalThis.__FE_PROBE_SHAPES__ from the Penpot plugin host",
        },
      ],
      allPassed: false,
    };
  }
  const results = [];
  for (const shape of shapes) {
    const ann = sampleAnnotation(`live-${shape.id}`);
    const r = roundTrip(shape, ann);
    results.push({ case: `live:${shape.id}`, type: shape.type, ...r });
  }
  return {
    mode: "live",
    penpotVersion: args.penpotVersion,
    deploy: args.deploy,
    ranAt: new Date().toISOString(),
    results,
    allPassed: results.every((r) => r.ok),
  };
}

function renderMatrixMd(report) {
  const rows = report.results
    .map(
      (r) =>
        `| ${r.case} | ${r.ok ? "✅" : "❌"} | ${r.reason ?? "—"} | ${r.notes ?? ""} |`,
    )
    .join("\n");

  return `# pluginData 支持矩阵

生成时间：${report.ranAt}
模式：\`${report.mode}\`
Penpot 版本：\`${report.penpotVersion}\`
部署形态：\`${report.deploy}\`
总结果：${report.allPassed ? "**全部通过**" : "**存在失败**"}

| 场景 | 结果 | 原因 | 备注 |
|---|---|---|---|
${rows}

## 最低版本

- 内存探针：不依赖 Penpot 版本，用于 CI。
- 实机探针：在目标 Penpot（官方云或自托管）上用插件注入 \`__FE_PROBE_SHAPES__\` 后重跑：
  \`\`\`bash
  node scripts/plugin-data-probe.mjs --mode=live --penpot-version=<ver> --deploy=cloud|self-hosted
  \`\`\`
- 任一场景读不回写入值时，**禁止**启动标注体系与编辑器复制后续工作。

## 标注字段

标注 JSON 必须含 \`schemaVersion\`（当前为 ${SCHEMA_VERSION}）。字段演进只加迁移函数。
`;
}

function main() {
  const args = parseArgs(process.argv);
  const report = args.mode === "live" ? runLiveMatrix(args) : runMemoryMatrix(args);

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(JSON_PATH, JSON.stringify(report, null, 2) + "\n");
  writeFileSync(MATRIX_PATH, renderMatrixMd(report));

  console.log(JSON.stringify({ allPassed: report.allPassed, out: MATRIX_PATH }, null, 2));
  if (!report.allPassed) process.exitCode = 1;
}

main();
