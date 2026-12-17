/**
 * §5 live sync — apply an incoming `SyncMessage` to the editor or the design
 * surface. Contract-bound writes flow both directions; non-contract writes do
 * NOT auto-mutate and instead surface as a confirm panel where the user picks
 * `design-wins` or `code-wins`.
 *
 * The flow is:
 *
 *   incoming SyncMessage
 *     ├── contract update?  ──► applyContractUpdate (both directions, "applied")
 *     └── non-contract     ──► confirm panel (design-wins | code-wins)
 *
 * Echo suppression lives in protocol.ts (`shouldApplyRemote`); this module
 * assumes the caller has already filtered echoes.
 */

import { pickWinner, shouldApplyRemote, type SyncMessage, type SyncOrigin } from "./protocol.js";

/** Confirm-panel decision for a non-contract change. */
export type ConfirmDecision = "design-wins" | "code-wins";

/** Editor-side state consumed and mutated by the live sync. */
export interface LiveSyncState {
  /** shapeId → annotation blob. */
  annotations: Record<string, unknown>;
  /** shapeId → field → {value, version, timestamp} (last-write-wins per field). */
  fieldValues: Record<
    string,
    Record<string, { value: unknown; version: number; timestamp: string }>
  >;
}

export interface ApplyOptions {
  /** True when the field is part of the design contract (auto-apply). */
  contractField: boolean;
}

export type ApplyResult =
  | { kind: "applied"; message: SyncMessage; localOrigin: SyncOrigin }
  | { kind: "confirm"; message: SyncMessage; decision: ConfirmDecision | null }
  | { kind: "echo"; message: SyncMessage };

/**
 * Apply (or queue for confirm) an incoming message. Contract field updates
 * land in `state.fieldValues` under last-write-wins; non-contract updates
 * surface as a confirm panel (returned with `kind: "confirm"`). The function
 * is pure with respect to the `state` argument — callers own the mutation.
 *
 * When the caller has not pre-filtered echoes, this function also drops an
 * incoming message whose origin matches `localOrigin` (returns `echo`).
 */
export function applyContractUpdate(
  state: LiveSyncState,
  message: SyncMessage,
  localOrigin: SyncOrigin,
  options: ApplyOptions,
): ApplyResult {
  if (!shouldApplyRemote(message, localOrigin)) {
    return { kind: "echo", message };
  }

  if (!options.contractField) {
    // Non-contract field — open a confirm panel; never auto-mutate.
    return { kind: "confirm", message, decision: null };
  }

  // Contract field — write to fieldValues under last-write-wins.
  const perShape = state.fieldValues[message.shapeId] ?? {};
  const existing = perShape[message.field];
  const incoming = {
    value: message.value,
    version: message.version,
    timestamp: message.timestamp,
  };

  if (existing) {
    const winner = pickWinner(existing, incoming);
    perShape[message.field] = { ...incoming, value: winner };
  } else {
    perShape[message.field] = incoming;
  }
  state.fieldValues[message.shapeId] = perShape;

  return { kind: "applied", message, localOrigin };
}

/**
 * Resolve a confirm panel with the user's decision. `design-wins` promotes
 * the pending change into a contract field write (mutates state);
 * `code-wins` reverts the design surface to the code-of-truth value (the
 * caller drops the message; we just record the decision).
 */
export function resolveConfirm(
  state: LiveSyncState,
  message: SyncMessage,
  localOrigin: SyncOrigin,
  decision: ConfirmDecision,
): ApplyResult {
  if (decision === "design-wins") {
    return applyContractUpdate(state, message, localOrigin, {
      contractField: true,
    });
  }
  // code-wins: discard the design-side change; no mutation to fieldValues.
  return { kind: "applied", message, localOrigin };
}

/** Map a confirm decision onto a freshness badge for the panel chrome. */
export function freshnessAfterConfirm(decision: ConfirmDecision): "design-changed" | "code-changed" {
  return decision === "design-wins" ? "design-changed" : "code-changed";
}
