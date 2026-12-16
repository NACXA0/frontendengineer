import { inferConfidence } from "./confidence.js";
import { fingerprintWithChildTypes } from "./fingerprint.js";
import type { IrDocument, IrNode, Profile, Registry } from "./types.js";

export interface ArbitratedNode extends IrNode {
  fingerprint: string;
  auditCodes: string[];
  proposal?: "flex" | "absolute";
  codeBinding?: { path: string; exportName: string };
  libraryOverride?: string;
}

function byId(doc: IrDocument): Map<string, IrNode> {
  return new Map(doc.nodes.map((n) => [n.id, n]));
}

function parentOf(doc: IrDocument, id: string): IrNode | undefined {
  return doc.nodes.find((n) => n.childrenIds.includes(id));
}

function isL4(node: IrNode): boolean {
  const rot = Math.abs(((node.rotation ?? 0) + 180) % 360 - 180);
  const hasDecor = Boolean(node.boolOp) || Boolean(node.mask);
  if (hasDecor) return true;
  if (rot > 0.01 && hasDecor) return true;
  return false;
}

function findRegistry(
  registry: Registry,
  node: IrNode,
  fp: string,
): { level: "L0"; binding: NonNullable<(typeof registry.shapes)[string]> } | null {
  const byIdHit = registry.shapes[node.id];
  if (byIdHit?.codeBinding) {
    return { level: "L0", binding: byIdHit };
  }
  for (const rec of Object.values(registry.shapes)) {
    if (rec.fingerprint === fp && rec.codeBinding) {
      return { level: "L0", binding: rec };
    }
  }
  return null;
}

export function arbitrate(
  doc: IrDocument,
  registry: Registry,
  profile: Profile,
): ArbitratedNode[] {
  const map = byId(doc);
  const out: ArbitratedNode[] = [];

  for (const node of doc.nodes) {
    const parent = parentOf(doc, node.id);
    const childTypes = node.childrenIds.map((cid) => map.get(cid)?.type ?? "unknown");
    const fp = fingerprintWithChildTypes(node, childTypes, parent);
    const auditCodes: string[] = [];
    let level: ArbitratedNode["level"] = null;
    let confidence: number | null = null;
    let proposal: "flex" | "absolute" | undefined;

    const hit = findRegistry(registry, node, fp);
    if (hit) {
      level = "L0";
      confidence = 1;
    } else if (node.layout?.type === "flex" || node.layout?.type === "grid") {
      level = "L1";
      confidence = 1;
    } else if (isL4(node) || (Math.abs(node.rotation ?? 0) > 0.01 && (node.boolOp || node.mask))) {
      level = "L4";
      confidence = 1;
      if (node.boolOp) auditCodes.push("bool-as-svg");
      if (node.mask) auditCodes.push("mask-as-svg");
    } else {
      const children = node.childrenIds
        .map((id) => map.get(id))
        .filter((n): n is IrNode => Boolean(n));
      if (!profile.inferenceEnabled) {
        level = "L3";
        confidence = null;
        proposal = "absolute";
        auditCodes.push("inference-deferred");
      } else if (children.length >= 2) {
        const r = inferConfidence(node, children, profile);
        confidence = r.confidence;
        proposal = r.proposal;
        if (r.confidence >= profile.queueConfidence) {
          level = "L2";
        } else {
          level = "L3";
          auditCodes.push("low-confidence-absolute");
        }
      } else {
        level = "L3";
        proposal = "absolute";
        auditCodes.push("inference-deferred");
      }
    }

    if (node.hidden || node.opacity === 0) auditCodes.push("hidden");
    if (node.overflow === "hidden") {
      /* explicit */
    }

    out.push({
      ...node,
      fingerprint: fp,
      level,
      confidence,
      auditCodes,
      proposal,
      codeBinding: hit?.binding.codeBinding,
      libraryOverride: hit?.binding.libraryOverride,
    });
  }

  return out;
}

export type { ArbitratedNode as ArbNode };
