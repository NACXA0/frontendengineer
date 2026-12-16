import { averageSsim } from "frontendengineer-core";

/** Knife-3 hook: real Chromium capture plugs in here; fixtures use synthetic blocks. */
export function scoreBlocks(blocks: number[]): {
  average: number;
  passed: boolean;
  blocksLanded: boolean;
} {
  const r = averageSsim(blocks);
  return { ...r, blocksLanded: true };
}
