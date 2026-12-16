import type { IrNode, Profile } from "./types.js";

export interface ConfidenceResult {
  proposal: "flex" | "absolute";
  confidence: number;
  gap?: number;
}

function variance(nums: number[]): number {
  if (nums.length === 0) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  return nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
}

function overlapRatio(a: IrNode, b: IrNode): number {
  const x1 = Math.max(a.rect.x, b.rect.x);
  const y1 = Math.max(a.rect.y, b.rect.y);
  const x2 = Math.min(a.rect.x + a.rect.width, b.rect.x + b.rect.width);
  const y2 = Math.min(a.rect.y + a.rect.height, b.rect.y + b.rect.height);
  const w = Math.max(0, x2 - x1);
  const h = Math.max(0, y2 - y1);
  const inter = w * h;
  const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
  if (smaller <= 0) return 0;
  return inter / smaller;
}

/** §7.2 confidence function — knife 2. */
export function inferConfidence(
  parent: IrNode,
  children: IrNode[],
  profile: Profile,
): ConfidenceResult {
  if (children.length < 2) {
    return { proposal: "absolute", confidence: 0.35 };
  }

  let maxOverlap = 0;
  for (let i = 0; i < children.length; i++) {
    for (let j = i + 1; j < children.length; j++) {
      maxOverlap = Math.max(maxOverlap, overlapRatio(children[i]!, children[j]!));
    }
  }

  if (maxOverlap > profile.overlapRatio) {
    const c =
      0.55 +
      0.45 *
        Math.min(1, (maxOverlap - profile.overlapRatio) / 0.35);
    return { proposal: "absolute", confidence: c };
  }

  const tol = profile.alignTolerancePx;
  const xs = children.map((c) => c.rect.x);
  const ys = children.map((c) => c.rect.y);
  const medX = [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
  const medY = [...ys].sort((a, b) => a - b)[Math.floor(ys.length / 2)]!;
  const alignedX = xs.every((x) => Math.abs(x - medX) <= tol);
  const alignedY = ys.every((y) => Math.abs(y - medY) <= tol);

  const byX = [...children].sort((a, b) => a.rect.x - b.rect.x);
  const byY = [...children].sort((a, b) => a.rect.y - b.rect.y);
  const gapsX: number[] = [];
  const gapsY: number[] = [];
  for (let i = 1; i < byX.length; i++) {
    gapsX.push(byX[i]!.rect.x - (byX[i - 1]!.rect.x + byX[i - 1]!.rect.width));
  }
  for (let i = 1; i < byY.length; i++) {
    gapsY.push(byY[i]!.rect.y - (byY[i - 1]!.rect.y + byY[i - 1]!.rect.height));
  }
  const varX = variance(gapsX);
  const varY = variance(gapsY);
  const useRow = varX <= varY && alignedY;
  const useCol = varY < varX && alignedX;
  const aligned = useRow || useCol || alignedX || alignedY;
  const gapVar = useRow ? varX : useCol ? varY : Math.min(varX, varY);
  const gaps = useRow ? gapsX : gapsY;
  const gap =
    gaps.length === 0
      ? 0
      : [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)]!;

  void parent;

  if (aligned && gapVar <= profile.equalGapVariance) {
    return { proposal: "flex", confidence: 0.95, gap };
  }
  if (aligned && gapVar <= profile.relaxedGapVariance) {
    return { proposal: "flex", confidence: 0.7, gap };
  }
  if (aligned) {
    return { proposal: "flex", confidence: 0.45, gap };
  }
  return { proposal: "absolute", confidence: 0.35 };
}
