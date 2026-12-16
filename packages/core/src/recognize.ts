export interface RecognizeSignal {
  name: number;
  structure: number;
  token: number;
  vector: number;
}

export function recognizeScore(signals: RecognizeSignal): {
  score: number;
  band: "strong" | "suspect" | "hidden";
} {
  const score = Math.max(signals.name, signals.structure, signals.token, signals.vector);
  if (score >= 0.9) return { score, band: "strong" };
  if (score >= 0.6) return { score, band: "suspect" };
  return { score, band: "hidden" };
}

export function nameSignal(a: string, b: string): number {
  const d = editDistance(a.toLowerCase(), b.toLowerCase());
  return d <= 2 ? 0.95 : 0;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array<number>(b.length + 1).fill(0),
  );
  for (let i = 0; i <= a.length; i++) dp[i]![0] = i;
  for (let j = 0; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost,
      );
    }
  }
  return dp[a.length]![b.length]!;
}
