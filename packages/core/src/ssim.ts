/** Placeholder SSIM for fixtures — real Chromium path lives in CLI knife 3. */
export function averageSsim(blocks: number[]): { average: number; passed: boolean } {
  if (blocks.length === 0) return { average: 1, passed: true };
  const average = blocks.reduce((a, b) => a + b, 0) / blocks.length;
  return { average, passed: average >= 0.9 };
}
