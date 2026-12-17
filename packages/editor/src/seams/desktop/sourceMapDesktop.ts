/**
 * Desktop source map — machine identity via data-fe-id + generated line ranges.
 * Human @frontendengineer zone comments are decoration-only (not parsed for identity).
 */
import { Decoration, EditorView } from "@codemirror/view";
import { StateEffect, StateField, type Extension } from "@codemirror/state";
export interface SourceMapEntry {
  file: string;
  shapeId: string;
  start: { line: number; column: number };
  end: { line: number; column: number };
}

/** Seed map matching packages/editor sample SampleBoard.tsx emit. */
export const SAMPLE_SOURCE_MAP: SourceMapEntry[] = [
  {
    file: "src/components/SampleBoard.tsx",
    shapeId: "btn-main",
    start: { line: 6, column: 0 },
    end: { line: 8, column: 80 },
  },
  {
    file: "src/components/SampleBoard.tsx",
    shapeId: "badge-1",
    start: { line: 9, column: 0 },
    end: { line: 11, column: 12 },
  },
  {
    file: "src/components/SampleBoard.tsx",
    shapeId: "plain-div",
    start: { line: 12, column: 0 },
    end: { line: 12, column: 120 },
  },
  {
    file: "src/components/ui/button.tsx",
    shapeId: "Button",
    start: { line: 1, column: 0 },
    end: { line: 14, column: 1 },
  },
  {
    file: "src/components/ui/badge.tsx",
    shapeId: "Badge",
    start: { line: 1, column: 0 },
    end: { line: 8, column: 1 },
  },
];

export function lookupSourceMap(
  shapeId: string,
  entries: SourceMapEntry[] = SAMPLE_SOURCE_MAP,
): SourceMapEntry | undefined {
  return entries.find((e) => e.shapeId === shapeId);
}

export function jumpRangeForShape(shapeId: string): {
  path: string;
  startLine: number;
  endLine: number;
} | null {
  const hit = lookupSourceMap(shapeId);
  if (!hit) return null;
  return {
    path: hit.file,
    startLine: hit.start.line,
    endLine: hit.end.line,
  };
}

/** Effect to set the active highlight line range (1-based inclusive). */
export const setHighlightEffect = StateEffect.define<{ from: number; to: number } | null>();

const highlightMark = Decoration.mark({ class: "cm-fe-highlight" });

export const highlightField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setHighlightEffect)) {
        if (!e.value) return Decoration.none;
        return Decoration.set([highlightMark.range(e.value.from, e.value.to)]);
      }
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const zoneTheme = EditorView.theme({
  ".cm-fe-highlight": {
    backgroundColor: "rgba(63, 164, 255, 0.22)",
    borderRadius: "2px",
  },
  ".cm-fe-zone-locked": { color: "#a1a1aa" },
  ".cm-fe-zone-editable": { color: "#4ade80" },
  ".cm-fe-zone-slot": { color: "#fbbf24" },
});

/** Human-only zone comment coloring — does not drive identity or source maps. */
function zoneCommentDecoration(doc: {
  line(n: number): { from: number; to: number; text: string };
  lines: number;
}) {
  const marks = [];
  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i);
    const text = line.text;
    if (!text.includes("@frontendengineer:")) continue;
    let className = "cm-fe-zone-locked";
    if (/\beditable\b|\beditableProps\b|\bprop\b/i.test(text)) className = "cm-fe-zone-editable";
    else if (/\bslot\b|\bslots\b/i.test(text)) className = "cm-fe-zone-slot";
    else if (/\blocked\b|\bimmutable\b|\bbasis\b/i.test(text)) className = "cm-fe-zone-locked";
    marks.push(Decoration.mark({ class: className }).range(line.from, line.to));
  }
  return Decoration.set(marks, true);
}

export const zoneCommentField = StateField.define({
  create: (state) => zoneCommentDecoration(state.doc),
  update(deco, tr) {
    if (tr.docChanged) return zoneCommentDecoration(tr.state.doc);
    return deco.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

export function codeMirrorProductExtensions(): Extension[] {
  return [highlightField, zoneCommentField, zoneTheme];
}

/** Convert 1-based line range to document positions. */
export function lineRangeToPositions(
  doc: { line: (n: number) => { from: number; to: number }; lines: number },
  startLine: number,
  endLine: number,
): { from: number; to: number } | null {
  if (doc.lines < 1) return null;
  const start = Math.max(1, Math.min(startLine, doc.lines));
  const end = Math.max(start, Math.min(endLine, doc.lines));
  return { from: doc.line(start).from, to: doc.line(end).to };
}
