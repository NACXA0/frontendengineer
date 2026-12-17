#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createServer } from "node:net";
import { initWorkspace } from "./init.js";
import {
  assertDaemonMode,
  createDaemonFile,
  pushAudit,
  startWatchServer,
} from "./daemon.js";
import { MCP_CLIENT_IDS, mcpClientSnippet, toolsList, type McpClientId } from "./mcp.js";
import { assertLoopback } from "./security.js";
import { exportAnnotations, restoreAnnotations } from "./annotationsCmd.js";
import {
  migrateAnnotation,
  type ComponentAnnotation,
} from "frontendengineer-core";

async function freePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      if (!addr || typeof addr === "string") {
        reject(new Error("no port"));
        return;
      }
      const p = addr.port;
      s.close(() => resolve(p));
    });
  });
}

async function main(): Promise<void> {
  const [cmd, ...rest] = process.argv.slice(2);
  const cwd = process.cwd();

  if (cmd === "init") {
    initWorkspace(cwd);
    console.log("initialized frontendengineer workspace");
    return;
  }

  if (cmd === "watch") {
    const fe = path.join(cwd, ".frontendengineer");
    fs.mkdirSync(fe, { recursive: true });
    const cfgPath = path.join(cwd, "frontendengineer.config.json");
    let port = 0;
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")) as {
        daemon?: { port?: number };
      };
      port = cfg.daemon?.port ?? 0;
    }
    if (port === 0) port = await freePort();

    const bindHost = rest.includes("--host") ? rest[rest.indexOf("--host") + 1] : "127.0.0.1";
    try {
      assertLoopback(bindHost ?? "127.0.0.1");
    } catch (e) {
      console.error((e as Error).message);
      process.exit(1);
    }

    const state = createDaemonFile(fe, port);
    const daemonFile = path.join(fe, "daemon.json");
    try {
      assertDaemonMode(daemonFile);
    } catch (e) {
      console.error((e as Error).message);
      process.exit(1);
    }

    const { close } = startWatchServer({
      host: bindHost,
      port,
      token: state.token,
      onExport: (payload, reply) => {
        pushAudit(state, { at: Date.now(), payload });
        reply({ v: 1, type: "export.done", payload: { ok: true } });
      },
    });

    const shutdown = async () => {
      // flush registry touch
      const reg = path.join(fe, "registry.json");
      if (fs.existsSync(reg)) {
        const t = fs.readFileSync(reg, "utf8");
        fs.writeFileSync(reg, t);
      }
      await close();
      process.exit(0);
    };
    process.on("SIGTERM", () => void shutdown());
    process.on("SIGINT", () => void shutdown());

    console.log(`watching on ws://127.0.0.1:${port}/v1`);
    return;
  }

  if (cmd === "mcp") {
    if (rest[0] === "--print-config" || rest[0] === "print-config") {
      const client = (rest[1] ?? "cursor") as string;
      if (!MCP_CLIENT_IDS.includes(client as McpClientId)) {
        console.error(`usage: frontendengineer mcp --print-config <${MCP_CLIENT_IDS.join("|")}>`);
        process.exit(1);
      }
      process.stdout.write(mcpClientSnippet(client as McpClientId) + "\n");
      return;
    }
    // stdio MCP: respond to tools/list on stdin line protocol for tests
    const listed = toolsList();
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", result: listed }) + "\n");
    return;
  }

  if (cmd === "annotations") {
    const sub = rest[0];
    if (sub === "restore") {
      const file = rest[1] ?? "annotations.json";
      const restored = restoreAnnotations(cwd, file);
      if (!restored) {
        console.error(`no annotations found at ${file}`);
        process.exit(1);
      }
      const count = Object.keys(restored.annotations).length;
      console.log(`restored ${count} annotations from ${file}`);
      return;
    }
    if (sub === "export") {
      // Minimal export: read annotations.json (if present) and re-serialize to normalized form.
      const file = rest[1] ?? "annotations.json";
      const src = path.join(cwd, file);
      let payload: Record<string, unknown> = {};
      if (fs.existsSync(src)) {
        const text = fs.readFileSync(src, "utf8");
        try {
          payload = JSON.parse(text) as Record<string, unknown>;
        } catch {
          console.error(`invalid json at ${file}`);
          process.exit(1);
        }
      }
      const annotations = (payload.annotations ?? {}) as Record<string, unknown>;
      const cleaned: Record<string, ComponentAnnotation> = {};
      for (const [id, value] of Object.entries(annotations)) {
        const migrated = migrateAnnotation(value);
        if (migrated) cleaned[id] = migrated;
      }
      const dest = exportAnnotations(cwd, cleaned, file);
      console.log(`exported ${Object.keys(cleaned).length} annotations to ${dest}`);
      return;
    }
    console.error("usage: frontendengineer annotations <export|restore> [file]");
    process.exit(1);
  }

  console.error("usage: frontendengineer <init|watch|mcp|annotations>");
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
