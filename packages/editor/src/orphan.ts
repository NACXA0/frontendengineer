export type OrphanAction = "rebuild-from-code" | "confirm-delete-code";

export interface OrphanNode {
  codeNodeId: string;
  contractId: string;
  fingerprint?: string;
  status: "stale" | "recovered";
}

/**
 * Design contract id disappeared. Never auto-delete code.
 * Copy-paste new ids with matching fingerprint recover instead of delete.
 */
export function reconcileOrphans(
  designIds: Set<string>,
  codeContractIds: Array<{ codeNodeId: string; contractId: string; fingerprint?: string }>,
  designFingerprints: Map<string, string>,
): OrphanNode[] {
  const out: OrphanNode[] = [];
  for (const c of codeContractIds) {
    if (designIds.has(c.contractId)) continue;
    if (c.fingerprint) {
      for (const [designId, fp] of designFingerprints) {
        if (fp === c.fingerprint && !designIds.has(c.contractId)) {
          out.push({
            codeNodeId: c.codeNodeId,
            contractId: designId,
            fingerprint: c.fingerprint,
            status: "recovered",
          });
          break;
        }
      }
      const recovered = out.find((o) => o.codeNodeId === c.codeNodeId && o.status === "recovered");
      if (recovered) continue;
    }
    out.push({
      codeNodeId: c.codeNodeId,
      contractId: c.contractId,
      fingerprint: c.fingerprint,
      status: "stale",
    });
  }
  return out;
}

export function applyOrphanAction(
  node: OrphanNode,
  action: OrphanAction,
): { ok: true; effect: string } | { ok: false; reason: string } {
  if (node.status !== "stale") {
    return { ok: false, reason: "only stale orphans need action" };
  }
  if (action === "rebuild-from-code") {
    return { ok: true, effect: "rebuild-design-shape" };
  }
  if (action === "confirm-delete-code") {
    return { ok: true, effect: "delete-code-node" };
  }
  return { ok: false, reason: "unknown action" };
}
