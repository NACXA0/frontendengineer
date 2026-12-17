/**
 * §4.1 sync protocol — the wire format for messages between the editor and the
 * Penpot plugin (and the CLI daemon). Every change goes through this protocol
 * so we can apply last-write-wins per field, suppress echos, and replay a
 * pending queue from sessionStorage when the connection drops.
 *
 * Commit granularity (PRD §5): edits are batched into commits using simple
 * boundary rules so the audit log stays readable and a single keystroke does
 * not produce 60 commits:
 *
 *   - text    : commit on `blur` or `Enter`
 *   - class   : commit on `panel-complete` (the user clicked apply/done)
 *   - drag    : commit on `pointerup` (drag end)
 *
 * Every commit is appended to `sync.jsonl`. The file rotates at 5MB so it does
 * not grow unbounded.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

/** Includes undo as a fourth write origin (reverse writes share the confirm gate). */
export type SyncOrigin = "penpot" | "editor" | "undo" | "agent";

/** The full set of fields the sync channel can write back. */
export type SyncField = string;

/** A single field write arriving over the wire. */
export interface SyncMessage {
  channel: "fe-sync";
  token: string;
  origin: SyncOrigin;
  shapeId: string;
  field: SyncField;
  value: unknown;
  /** Monotonic version for last-write-wins. */
  version: number;
  /** ISO timestamp (tiebreak after version). */
  timestamp: string;
}

/** 5MB rotate threshold for the audit log (sync.jsonl). */
export const SYNC_AUDIT_MAX_BYTES = 5 * 1024 * 1024;

/** Boundary granularities that close a commit. */
export type CommitGranularity = "blur" | "enter" | "panel-complete" | "pointerup";

const COMMIT_GRANULARITIES: ReadonlySet<CommitGranularity> = new Set([
  "blur",
  "enter",
  "panel-complete",
  "pointerup",
]);

/**
 * Echo suppression — decide whether an incoming message should be applied
 * remotely. A message is NOT applied when its origin matches the local origin
 * (i.e. it is an echo of a change we originated). Returns true when the remote
 * side should apply it.
 */
export function shouldApplyRemote(
  message: Pick<SyncMessage, "origin">,
  localOrigin: SyncOrigin,
): boolean {
  return message.origin !== localOrigin;
}

/**
 * Last-write-wins pick between two field writes. Returns the `value` of the
 * winner. Higher `version` wins; on a tie the later `timestamp` wins; on a
 * full tie, `b` wins (last-in).
 */
export function pickWinner(
  a: { version: number; timestamp: string; value: unknown },
  b: { version: number; timestamp: string; value: unknown },
): unknown {
  if (b.version > a.version) return b.value;
  if (b.version < a.version) return a.value;
  // tie on version — compare timestamps lexically (ISO sorts chronologically)
  if (b.timestamp >= a.timestamp) return b.value;
  return a.value;
}

/**
 * Commit granularity gate. Returns true when the boundary event should close
 * a commit. `kind` is the raw event name (e.g. "text-blur", "drag-end");
 * `granularity` is the resolved boundary signal. Any of the four boundary
 * granularities closes a commit; everything else does not.
 */
export function shouldCommit(kind: string, granularity?: string): boolean {
  void kind; // event name is informational; granularity is the gate
  if (granularity == null) return false;
  return COMMIT_GRANULARITIES.has(granularity as CommitGranularity);
}

/**
 * Audit-log rotation helper. Given the current log content, returns
 * `{rotated: true, content: ""}` when the content has crossed the 5MB
 * threshold (the file should be rotated out and a fresh log started),
 * otherwise `{rotated: false, content}` (keep appending).
 */
export function rotateAuditIfNeeded(
  content: string,
  maxBytes: number = SYNC_AUDIT_MAX_BYTES,
): { rotated: boolean; content: string } {
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes >= maxBytes) {
    return { rotated: true, content: "" };
  }
  return { rotated: false, content };
}

/** Path helper for the sync audit log. */
export function syncAuditPath(projectRoot: string): string {
  return path.join(projectRoot, ".frontendengineer", "sync.jsonl");
}

/**
 * Append a commit to the audit log as one JSON line. Rotates when the file
 * crosses `maxBytes` by renaming to `sync.jsonl.1` (single backup) before
 * starting a fresh log. Returns the number of bytes appended (0 if no-op).
 */
export function appendAudit(
  projectRoot: string,
  message: SyncMessage,
  maxBytes: number = SYNC_AUDIT_MAX_BYTES,
): number {
  const logPath = syncAuditPath(projectRoot);
  const dir = path.dirname(logPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  let existing = "";
  try {
    if (existsSync(logPath)) existing = readFileSync(logPath, "utf8");
  } catch {
    existing = "";
  }

  const rotation = rotateAuditIfNeeded(existing, maxBytes);
  if (rotation.rotated) {
    const backup = logPath + ".1";
    try {
      if (existsSync(backup)) unlinkSync(backup);
      renameSync(logPath, backup);
    } catch {
      // ignore — best-effort rotate
    }
  }

  const line = JSON.stringify(message) + "\n";
  try {
    writeFileSync(logPath, line, { flag: "a" });
    return Buffer.byteLength(line, "utf8");
  } catch {
    return 0;
  }
}

/** Read the audit log and return the N most recent messages. */
export function readRecentAudit(
  projectRoot: string,
  limit = 50,
): SyncMessage[] {
  const logPath = syncAuditPath(projectRoot);
  if (!existsSync(logPath)) return [];
  try {
    const text = readFileSync(logPath, "utf8");
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const tail = lines.slice(-limit);
    return tail.map((l) => JSON.parse(l) as SyncMessage);
  } catch {
    return [];
  }
}

/**
 * Pending-queue helpers — the editor buffers un-acked commits in
 * `sessionStorage` so a tab reload does not lose in-flight edits.
 */
export interface PendingQueue {
  key: string;
  messages: SyncMessage[];
}

export function loadPendingQueue(key = "frontendengineer:pending"): PendingQueue {
  if (typeof sessionStorage === "undefined") return { key, messages: [] };
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return { key, messages: [] };
    const parsed = JSON.parse(raw) as Partial<PendingQueue>;
    return {
      key,
      messages: Array.isArray(parsed.messages) ? (parsed.messages as SyncMessage[]) : [],
    };
  } catch {
    return { key, messages: [] };
  }
}

export function savePendingQueue(queue: PendingQueue): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(queue.key, JSON.stringify({ messages: queue.messages }));
  } catch {
    // quota errors are non-fatal
  }
}

export function enqueuePending(queue: PendingQueue, message: SyncMessage): PendingQueue {
  return { ...queue, messages: [...queue.messages, message] };
}

export function dropAcknowledged(
  queue: PendingQueue,
  acknowledgedTokens: string[],
): PendingQueue {
  const ack = new Set(acknowledgedTokens);
  return {
    ...queue,
    messages: queue.messages.filter((m) => !ack.has(m.token)),
  };
}

/**
 * Build a commit message from a single field write. Validates the version is
 * a positive finite number and stamps the envelope.
 */
export function buildCommit(
  origin: SyncOrigin,
  shapeId: string,
  field: SyncField,
  value: unknown,
  version: number,
  timestamp: string,
  token: string,
  channel: "fe-sync" = "fe-sync",
): SyncMessage {
  if (!Number.isFinite(version) || version <= 0) {
    throw new Error(`invalid version for ${field}: ${version}`);
  }
  return { channel, token, origin, shapeId, field, value, version, timestamp };
}
