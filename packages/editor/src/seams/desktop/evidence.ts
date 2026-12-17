/** Copied shape from @studio/events ElementEvidence (Onlook main). */

export const MAX_ELEMENT_SELECTIONS = 10;

export interface ElementEvidence {
  kind: "element";
  id: string;
  tag: string;
  /** `tag:nth-of-type` segments, `>`-joined. */
  domPath: string;
  outerHtmlSnippet: string;
  textContent: string;
  classes: string[];
  frameUrl: string;
  stale?: boolean;
}

export interface ElementSelection {
  evidence: ElementEvidence;
  frameNodeId: string;
  stale: boolean;
}

export type AddOutcome = "added" | "already-held" | "count-cap";

/** Mirrors Onlook `addSelection` (canvas/selection.ts) without Electron byte caps. */
export function addSelection(
  selections: ElementSelection[],
  evidence: ElementEvidence,
  frameNodeId: string,
  shiftHeld: boolean,
): { selections: ElementSelection[]; outcome: AddOutcome } {
  const next: ElementSelection = { evidence, frameNodeId, stale: false };
  if (!shiftHeld) return { selections: [next], outcome: "added" };
  if (selections.some((s) => s.evidence.id === evidence.id)) {
    return { selections, outcome: "already-held" };
  }
  if (selections.length >= MAX_ELEMENT_SELECTIONS) {
    return { selections, outcome: "count-cap" };
  }
  return { selections: [...selections, next], outcome: "added" };
}

export function removeSelection(selections: ElementSelection[], id: string): ElementSelection[] {
  return selections.filter((s) => s.evidence.id !== id);
}

export function buildDomPath(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur.nodeType === 1 && parts.length < 64) {
    const tag = cur.tagName.toLowerCase();
    let nth = 1;
    let sib = cur.previousElementSibling;
    while (sib) {
      if (sib.tagName === cur.tagName) nth += 1;
      sib = sib.previousElementSibling;
    }
    parts.unshift(`${tag}:nth-of-type(${nth})`);
    cur = cur.parentElement;
    if (cur?.tagName === "BODY" || cur?.tagName === "HTML") break;
  }
  return parts.join(">");
}

export function evidenceFromElement(
  el: HTMLElement,
  frameUrl = "about:blank",
): ElementEvidence {
  const id = el.getAttribute("data-fe-id") || el.id || `el-${Math.random().toString(36).slice(2, 8)}`;
  const outer = el.outerHTML.slice(0, 2048);
  const text = (el.textContent ?? "").trim().slice(0, 512);
  const classes = Array.from(el.classList).slice(0, 32);
  return {
    kind: "element",
    id,
    tag: el.tagName.toLowerCase(),
    domPath: buildDomPath(el),
    outerHtmlSnippet: outer,
    textContent: text,
    classes,
    frameUrl,
  };
}
