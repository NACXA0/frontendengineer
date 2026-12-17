/**
 * Drag alignment snap + guide lines (Webflow / Figma style).
 * Hold Alt or Ctrl/Meta to temporarily disable magnetic snap.
 */
export const SNAP_TOL_PX = 6;

export type SnapRect = { x: number; y: number; w: number; h: number };

export type AlignGuide = {
  axis: "v" | "h";
  /** Position in the same coordinate space as rects (world or viewport). */
  pos: number;
  /** Optional span so the guide can be drawn across the canvas. */
  from?: number;
  to?: number;
};

function edges(r: SnapRect) {
  return {
    left: r.x,
    midX: r.x + r.w / 2,
    right: r.x + r.w,
    top: r.y,
    midY: r.y + r.h / 2,
    bottom: r.y + r.h,
  };
}

/** Snap moving rect against siblings; returns snapped origin + active guides. */
export function snapMove(
  moving: SnapRect,
  targets: SnapRect[],
  tol = SNAP_TOL_PX,
  disabled = false,
): { x: number; y: number; guides: AlignGuide[] } {
  if (disabled || targets.length === 0) {
    return { x: moving.x, y: moving.y, guides: [] };
  }
  const m = edges(moving);
  let bestDx = 0;
  let bestDy = 0;
  let bestAbsX = tol + 1;
  let bestAbsY = tol + 1;
  let guideV: AlignGuide | null = null;
  let guideH: AlignGuide | null = null;

  for (const t of targets) {
    const o = edges(t);
    const xPairs: [number, number][] = [
      [m.left, o.left],
      [m.left, o.midX],
      [m.left, o.right],
      [m.midX, o.left],
      [m.midX, o.midX],
      [m.midX, o.right],
      [m.right, o.left],
      [m.right, o.midX],
      [m.right, o.right],
    ];
    for (const [a, b] of xPairs) {
      const d = b - a;
      const ad = Math.abs(d);
      if (ad <= tol && ad < bestAbsX) {
        bestAbsX = ad;
        bestDx = d;
        guideV = {
          axis: "v",
          pos: b,
          from: Math.min(m.top, o.top),
          to: Math.max(m.bottom, o.bottom),
        };
      }
    }
    const yPairs: [number, number][] = [
      [m.top, o.top],
      [m.top, o.midY],
      [m.top, o.bottom],
      [m.midY, o.top],
      [m.midY, o.midY],
      [m.midY, o.bottom],
      [m.bottom, o.top],
      [m.bottom, o.midY],
      [m.bottom, o.bottom],
    ];
    for (const [a, b] of yPairs) {
      const d = b - a;
      const ad = Math.abs(d);
      if (ad <= tol && ad < bestAbsY) {
        bestAbsY = ad;
        bestDy = d;
        guideH = {
          axis: "h",
          pos: b,
          from: Math.min(m.left, o.left),
          to: Math.max(m.right, o.right),
        };
      }
    }
  }

  const guides: AlignGuide[] = [];
  if (guideV) guides.push(guideV);
  if (guideH) guides.push(guideH);
  return {
    x: moving.x + (bestAbsX <= tol ? bestDx : 0),
    y: moving.y + (bestAbsY <= tol ? bestDy : 0),
    guides,
  };
}

export function snapModifierHeld(e: { altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }): boolean {
  return Boolean(e.altKey || e.ctrlKey || e.metaKey);
}
