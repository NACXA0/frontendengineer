import fs from "node:fs";
import path from "node:path";
import {
  hashContent,
  isPathAllowed,
  planWrites,
  type Registry,
  type VirtualFile,
} from "frontendengineer-core";
import type { DiskFile } from "frontendengineer-core";

export function applyWritePlan(
  cwd: string,
  generated: VirtualFile[],
  registry: Registry,
  aliasesRoot: string,
  decisions: Map<string, "design" | "code" | "skip"> = new Map(),
): { written: string[]; skipped: Array<{ path: string; reason: string }> } {
  const disk: DiskFile[] = [];
  for (const f of generated) {
    const abs = path.join(cwd, f.path);
    if (fs.existsSync(abs)) {
      const content = fs.readFileSync(abs, "utf8");
      disk.push({ path: f.path, content, lastExportHash: undefined });
    }
  }

  // Apply decisions into a working registry copy
  const reg: Registry = structuredClone(registry);
  for (const [p, d] of decisions) {
    for (const shape of Object.values(reg.shapes)) {
      if (shape.codeBinding?.path === p) {
        if (d === "code") shape.sourceOfTruth = "code";
        if (d === "design") shape.sourceOfTruth = "design";
      }
    }
  }

  const plan = planWrites(generated, disk, reg);
  const written: string[] = [];
  const skipped: Array<{ path: string; reason: string }> = [];

  for (const action of plan.actions) {
    if (!isPathAllowed(action.path, aliasesRoot)) {
      skipped.push({ path: action.path, reason: "path-escape" });
      continue;
    }
    if (action.action === "skip") {
      skipped.push({ path: action.path, reason: action.reason });
      continue;
    }
    const decision = decisions.get(action.path);
    if (plan.conflicts.some((c) => c.path === action.path) && !decision) {
      skipped.push({ path: action.path, reason: "unresolved-conflict" });
      continue;
    }
    if (decision === "skip" || decision === "code") {
      skipped.push({ path: action.path, reason: decision === "code" ? "sourceOfTruth=code" : "user-skip" });
      continue;
    }
    const abs = path.join(cwd, action.path);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, action.content, "utf8");
    written.push(action.path);
    void hashContent;
  }

  return { written, skipped };
}
