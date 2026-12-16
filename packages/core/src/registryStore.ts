import type { Registry, ShapeRecord } from "./types.js";

/** Move corrupt entries aside; never auto-pick a Git conflict side. */
export function quarantineShape(
  registry: Registry,
  id: string,
  reason: string,
): Registry {
  const next: Registry = {
    ...registry,
    shapes: { ...registry.shapes },
    quarantine: { ...(registry.quarantine ?? {}) },
  };
  const rec = next.shapes[id];
  if (rec) {
    next.quarantine![id] = { ...rec, classification: `quarantine:${reason}` };
    delete next.shapes[id];
  }
  return next;
}

export function isolateConflictIds(ids: string[], registry: Registry): Registry {
  let r = registry;
  for (const id of ids) r = quarantineShape(r, id, "git-conflict");
  return r;
}

export function isShapeRecord(value: unknown): value is ShapeRecord {
  return Boolean(value && typeof value === "object" && "fingerprint" in (value as object));
}
