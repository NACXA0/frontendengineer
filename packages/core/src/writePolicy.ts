import { createHash } from "node:crypto";
import type { Registry, VirtualFile, WritePlan } from "./types.js";

export interface DiskFile {
  path: string;
  content: string;
  lastExportHash?: string;
}

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

/** §12.2 write plan — pure function. */
export function planWrites(
  generated: VirtualFile[],
  disk: DiskFile[],
  registry: Registry,
): WritePlan {
  const diskMap = new Map(disk.map((d) => [d.path, d]));
  const actions: WritePlan["actions"] = [];
  const conflicts: WritePlan["conflicts"] = [];

  for (const file of generated) {
    const existing = diskMap.get(file.path);
    const shapeMeta = Object.values(registry.shapes).find(
      (s) => s.codeBinding?.path === file.path,
    );
    const sot = shapeMeta?.sourceOfTruth;

    if (!existing) {
      actions.push({ action: "write", path: file.path, content: file.content });
      continue;
    }

    if (sot === "code") {
      actions.push({ action: "skip", path: file.path, reason: "sourceOfTruth=code" });
      continue;
    }

    const diskHash = hashContent(existing.content);
    const genHash = hashContent(file.content);
    if (diskHash === genHash) {
      actions.push({ action: "skip", path: file.path, reason: "identical" });
      continue;
    }

    if (sot === "design") {
      if (existing.lastExportHash && existing.lastExportHash === diskHash) {
        actions.push({ action: "write", path: file.path, content: file.content });
      } else {
        conflicts.push({ path: file.path, reason: "design-truth-diverged" });
        actions.push({ action: "skip", path: file.path, reason: "unresolved-conflict" });
      }
      continue;
    }

    // unset
    if (existing.lastExportHash && existing.lastExportHash === diskHash) {
      actions.push({ action: "write", path: file.path, content: file.content });
    } else if (!existing.lastExportHash && diskHash === genHash) {
      actions.push({ action: "skip", path: file.path, reason: "identical" });
    } else {
      conflicts.push({ path: file.path, reason: "unset-diverged" });
      actions.push({ action: "skip", path: file.path, reason: "unresolved-conflict" });
    }
  }

  return { actions, conflicts };
}

export function isPathAllowed(
  target: string,
  aliasesRoot: string,
  workspaceRootMarkers: string[] = [".frontendengineer"],
): boolean {
  const normalized = target.replace(/\\/g, "/");
  if (normalized.includes("..")) return false;
  if (normalized.startsWith("/")) return false;
  if (normalized.startsWith(aliasesRoot.replace(/\\/g, "/"))) return true;
  return workspaceRootMarkers.some((m) => normalized.startsWith(m + "/") || normalized === m);
}
