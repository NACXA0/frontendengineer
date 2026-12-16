import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import WebSocket from "ws";
import {
  assertDaemonMode,
  createDaemonFile,
  startWatchServer,
} from "../packages/cli/src/daemon.js";
import { createServer } from "node:net";

async function freePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      if (!addr || typeof addr === "string") return reject(new Error("port"));
      const p = addr.port;
      s.close(() => resolve(p));
    });
  });
}

describe("daemon", () => {
  it("rejects non-0600 daemon.json", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fe-d-"));
    const state = createDaemonFile(dir, 12345, "a".repeat(64));
    const file = path.join(dir, "daemon.json");
    fs.chmodSync(file, 0o644);
    expect(() => assertDaemonMode(file)).toThrow(/0600/);
    void state;
  });

  it("bad token → 4401, bad protocol → 4409", async () => {
    const port = await freePort();
    const token = "b".repeat(64);
    const { close } = startWatchServer({ port, token });

    const code1 = await new Promise<number>((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/v1`);
      ws.on("open", () => {
        ws.send(JSON.stringify({ type: "hello", protocol: 1, token: "wrong", client: "plugin" }));
      });
      ws.on("close", (code) => resolve(code));
    });
    expect(code1).toBe(4401);

    const code2 = await new Promise<number>((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/v1`);
      ws.on("open", () => {
        ws.send(JSON.stringify({ type: "hello", protocol: 2, token, client: "plugin" }));
      });
      ws.on("close", (code) => resolve(code));
    });
    expect(code2).toBe(4409);

    await close();
  });
});
