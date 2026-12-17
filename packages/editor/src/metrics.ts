export interface ProductMetrics {
  firstWritebackCompletions: number;
  firstWritebackAttempts: number;
  annotatedNodes: number;
  totalAnnotatableNodes: number;
  lossSuggestBaseline: number;
  lossSuggestCurrent: number;
  roundTripZeroDiffRuns: number;
  roundTripRuns: number;
  weeklyEditCount: number;
  weekKey: string;
}

export function emptyMetrics(now = new Date()): ProductMetrics {
  return {
    firstWritebackCompletions: 0,
    firstWritebackAttempts: 0,
    annotatedNodes: 0,
    totalAnnotatableNodes: 0,
    lossSuggestBaseline: 0,
    lossSuggestCurrent: 0,
    roundTripZeroDiffRuns: 0,
    roundTripRuns: 0,
    weeklyEditCount: 0,
    weekKey: weekKey(now),
  };
}

function weekKey(d: Date): string {
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

export function rates(m: ProductMetrics) {
  return {
    firstWritebackRate: m.firstWritebackAttempts
      ? m.firstWritebackCompletions / m.firstWritebackAttempts
      : 0,
    annotationCoverage: m.totalAnnotatableNodes
      ? m.annotatedNodes / m.totalAnnotatableNodes
      : 0,
    lossConvergence:
      m.lossSuggestBaseline > 0
        ? (m.lossSuggestBaseline - m.lossSuggestCurrent) / m.lossSuggestBaseline
        : 0,
    roundTripZeroDiffRate: m.roundTripRuns ? m.roundTripZeroDiffRuns / m.roundTripRuns : 0,
    weeklyEditCount: m.weeklyEditCount,
  };
}

export const METRICS_PATH = ".frontendengineer/metrics.json";
