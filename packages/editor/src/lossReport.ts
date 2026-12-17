import type { LossReport, LossReportItem, LossSeverity } from "frontendengineer-core";

export function buildLossReport(
  items: Omit<LossReportItem, "id">[],
  baselineSuggestCount?: number,
): LossReport {
  const withIds: LossReportItem[] = items.map((it, i) => ({
    ...it,
    id: `loss-${i}-${it.shapeId}`,
  }));
  const currentSuggestCount = withIds.filter((i) => i.severity === "suggest-annotate").length;
  return {
    generatedAt: new Date().toISOString(),
    items: withIds,
    baselineSuggestCount: baselineSuggestCount ?? currentSuggestCount,
    currentSuggestCount,
  };
}

export function afterAnnotation(report: LossReport, annotatedShapeId: string): LossReport {
  const items = report.items.filter(
    (i) => !(i.shapeId === annotatedShapeId && i.severity === "suggest-annotate"),
  );
  return {
    ...report,
    items,
    currentSuggestCount: items.filter((i) => i.severity === "suggest-annotate").length,
  };
}

export function suggestReduction(report: LossReport): number {
  return Math.max(0, report.baselineSuggestCount - report.currentSuggestCount);
}

export function severityRank(s: LossSeverity): number {
  if (s === "block") return 0;
  if (s === "suggest-annotate") return 1;
  return 2;
}
