import { arbitrate } from "./arbitrate.js";
import { canonicalizeObject } from "./canonicalize.js";
import { emitPage, validateImports } from "./emit.js";
import { preclassify } from "./preclass.js";
import type {
  AuditReport,
  CompileResult,
  IrDocument,
  Profile,
  ProjectConfig,
  Registry,
} from "./types.js";

export function compile(
  ir: IrDocument,
  registry: Registry,
  config: ProjectConfig,
  profile: Profile,
): CompileResult {
  const doc = canonicalizeObject(ir);
  const reg = canonicalizeObject(registry);
  const nodes = arbitrate(doc, reg, profile);
  const pre = profile.inferenceEnabled ? preclassify(doc.nodes) : [];

  const levels: Record<string, number> = {};
  for (const n of nodes) {
    const k = n.level ?? "unknown";
    levels[k] = (levels[k] ?? 0) + 1;
  }

  const emit = emitPage(doc, nodes, profile, config);
  if (!emit.ok) {
    return {
      files: [],
      sourceMap: [],
      audit: emptyAudit(levels, emit.auditPart.losses ?? []),
      ok: false,
      error: emit.error,
    };
  }

  for (const f of emit.files) {
    if (f.path.endsWith(".tsx") && !validateImports(f.content, config)) {
      return {
        files: [],
        sourceMap: [],
        audit: emptyAudit(levels, [{ code: "forbidden-import", detail: f.path }]),
        ok: false,
        error: "forbidden-import",
      };
    }
  }

  const audit: AuditReport = {
    levels,
    losses: [
      ...(emit.auditPart.losses ?? []),
      ...nodes.flatMap((n) =>
        n.auditCodes.map((code) => ({ code, shapeId: n.id, detail: code })),
      ),
    ],
    a11y: [],
    unconfirmed: pre.filter((p) => !p.auto).map((p) => p.shapeId),
    outOfScale: emit.auditPart.outOfScale ?? [],
    writeSkips: [],
    unresolvedConflicts: [],
    missingFonts: [],
    confidence: Object.fromEntries(
      nodes.filter((n) => n.confidence != null).map((n) => [n.id, n.confidence!]),
    ),
  };

  return {
    files: emit.files,
    sourceMap: emit.sourceMap,
    audit,
    ok: true,
  };
}

function emptyAudit(
  levels: Record<string, number>,
  losses: AuditReport["losses"],
): AuditReport {
  return {
    levels,
    losses,
    a11y: [],
    unconfirmed: [],
    outOfScale: [],
    writeSkips: [],
    unresolvedConflicts: [],
    missingFonts: [],
  };
}
