import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { WebSocketServer, type WebSocket } from "ws";
import { assertLoopback, sanitizeLog, tokensEqual } from "./security.js";

export interface DaemonState {
  protocol: 1;
  port: number;
  token: string;
  pid: number;
  audits: unknown[];
  undo: unknown[];
  helloFails: number;
  pausedUntil: number;
}

const MAX_AUDITS = 50;
const MAX_UNDO = 20;

export function createDaemonFile(
  dir: string,
  port: number,
  token = randomBytes(32).toString("hex"),
): DaemonState {
  const state: DaemonState = {
    protocol: 1,
    port,
    token,
    pid: process.pid,
    audits: [],
    undo: [],
    helloFails: 0,
    pausedUntil: 0,
  };
  const file = path.join(dir, "daemon.json");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    file,
    JSON.stringify({ protocol: 1, port, token, pid: process.pid }, null, 2),
    { mode: 0o600 },
  );
  fs.chmodSync(file, 0o600);
  return state;
}

export function assertDaemonMode(file: string): void {
  const mode = fs.statSync(file).mode & 0o777;
  if (mode !== 0o600) {
    throw new Error(`daemon.json mode must be 0600, got ${mode.toString(8)}`);
  }
}

export function startWatchServer(opts: {
  host?: string;
  port: number;
  token: string;
  onExport?: (payload: unknown, reply: (msg: unknown) => void) => void;
  onDecision?: (payload: unknown) => void;
}): { wss: WebSocketServer; state: DaemonState; close: () => Promise<void> } {
  const host = opts.host ?? "127.0.0.1";
  assertLoopback(host);
  const state: DaemonState = {
    protocol: 1,
    port: opts.port,
    token: opts.token,
    pid: process.pid,
    audits: [],
    undo: [],
    helloFails: 0,
    pausedUntil: 0,
  };

  let active: WebSocket | null = null;
  const wss = new WebSocketServer({ host, port: opts.port, path: "/v1" });

  const heartbeat = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState === client.OPEN) {
        client.send(JSON.stringify({ v: 1, type: "ping", payload: {} }));
      }
    }
  }, 15_000);

  wss.on("connection", (ws) => {
    let authed = false;
    ws.on("message", (raw) => {
      if (Date.now() < state.pausedUntil) {
        ws.close(4401, "rate-limited");
        return;
      }
      let msg: { type?: string; protocol?: number; token?: string; v?: number; payload?: unknown };
      try {
        msg = JSON.parse(String(raw));
      } catch {
        ws.close(4401, "bad-json");
        return;
      }
      if (!authed) {
        if (msg.type !== "hello") {
          ws.close(4401, "expected-hello");
          return;
        }
        if (msg.protocol !== 1) {
          ws.close(4409, "protocol");
          return;
        }
        if (!msg.token || !tokensEqual(msg.token, opts.token)) {
          state.helloFails += 1;
          if (state.helloFails >= 5) state.pausedUntil = Date.now() + 10_000;
          ws.close(4401, "unauthorized");
          return;
        }
        authed = true;
        state.helloFails = 0;
        if (active && active !== ws) {
          try {
            active.close(4000, "replaced");
          } catch {
            /* ignore */
          }
        }
        active = ws;
        ws.send(JSON.stringify({ v: 1, type: "hello.ok", payload: {} }));
        return;
      }

      const type = (msg as { type?: string }).type;
      const reply = (m: unknown) => {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m));
      };
      if (type === "pong" || type === "ping") {
        if (type === "ping") reply({ v: 1, type: "pong", payload: {} });
        return;
      }
      if (type === "registry.get") {
        reply({ v: 1, type: "registry", payload: {} });
        return;
      }
      if (type === "export.run") {
        opts.onExport?.(msg.payload, reply);
        return;
      }
      if (type === "export.decision") {
        opts.onDecision?.(msg.payload);
        return;
      }
    });
  });

  const close = async () => {
    clearInterval(heartbeat);
    await new Promise<void>((resolve) => wss.close(() => resolve()));
  };

  void sanitizeLog;
  return { wss, state, close };
}

export function pushAudit(state: DaemonState, audit: unknown): void {
  state.audits.push(audit);
  while (state.audits.length > MAX_AUDITS) state.audits.shift();
}

export function pushUndo(state: DaemonState, entry: unknown): void {
  state.undo.push(entry);
  while (state.undo.length > MAX_UNDO) state.undo.shift();
}
