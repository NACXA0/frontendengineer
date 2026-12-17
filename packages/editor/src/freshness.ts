import type { FreshnessState } from "frontendengineer-core";

export type { FreshnessState };

export interface FreshnessInput {
  designContractHash: string;
  codeContractHash: string;
  lastSyncedDesignHash?: string;
  lastSyncedCodeHash?: string;
  hasPendingAdjudication?: boolean;
  isOrphan?: boolean;
  isLibraryStale?: boolean;
  /** Hand edits outside contract regions only. */
  hasNonContractCodeDrift?: boolean;
}

export function computeFreshness(input: FreshnessInput): FreshnessState {
  if (input.isOrphan) return "orphan";
  if (input.isLibraryStale) return "library-stale";
  if (input.hasPendingAdjudication) return "pending-adjudication";
  if (input.hasNonContractCodeDrift) return "code-changed";
  if (
    input.lastSyncedDesignHash != null &&
    input.designContractHash !== input.lastSyncedDesignHash
  ) {
    return "design-changed";
  }
  if (
    input.lastSyncedCodeHash != null &&
    input.codeContractHash !== input.lastSyncedCodeHash
  ) {
    // Contract-region code edit → design update path, not this badge.
    // Only non-contract drift uses code-changed (handled above).
    return "pending-adjudication";
  }
  return "synced";
}

export const FRESHNESS_LABELS: Record<FreshnessState, string> = {
  synced: "已同步",
  "design-changed": "设计已变",
  "code-changed": "代码已变",
  "pending-adjudication": "待裁决",
  orphan: "孤儿",
  "library-stale": "组件库过期",
};
