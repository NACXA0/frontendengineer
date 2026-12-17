import fs from "node:fs";
import path from "node:path";
import { isPathAllowed } from "frontendengineer-core";

export const MCP_TOOLS = [
  "list_pending_tasks",
  "read_task",
  "resolve_task",
  "read_registry",
  "write_binding",
  "report_audit",
] as const;

export type McpTool = (typeof MCP_TOOLS)[number];

interface TaskFile {
  id: string;
  fingerprint: string;
  claimedBy?: string;
  claimedAt?: number;
}

const locks = new Map<string, { owner: string; at: number }>();

export function listPendingTasks(pendingDir: string): string[] {
  if (!fs.existsSync(pendingDir)) return [];
  return fs
    .readdirSync(pendingDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

export function readTask(pendingDir: string, id: string): TaskFile {
  const file = path.join(pendingDir, `${id}.json`);
  const raw = fs.readFileSync(file, "utf8");
  const parsed = JSON.parse(raw) as TaskFile;
  if (Buffer.byteLength(raw, "utf8") > 64 * 1024) {
    throw Object.assign(new Error("task-too-large"), { code: "task-too-large" });
  }
  if (raw.includes('"imageBytes"') || raw.includes('"data:image')) {
    throw Object.assign(new Error("task-too-large"), { code: "task-too-large" });
  }
  return parsed;
}

export function claimTask(id: string, owner: string): void {
  const existing = locks.get(id);
  const now = Date.now();
  if (existing && now - existing.at < 30 * 60 * 1000 && existing.owner !== owner) {
    throw Object.assign(new Error("task-claimed"), { code: "task-claimed" });
  }
  locks.set(id, { owner, at: now });
}

export function resolveTask(opts: {
  pendingDir: string;
  taskId: string;
  codePath: string;
  aliasesRoot: string;
  currentFingerprint: string;
}): { ok: true } | { ok: false; code: string } {
  if (!isPathAllowed(opts.codePath, opts.aliasesRoot)) {
    return { ok: false, code: "path-illegal" };
  }
  let task: TaskFile;
  try {
    task = readTask(opts.pendingDir, opts.taskId);
  } catch (e) {
    const code = (e as { code?: string }).code ?? "read-failed";
    return { ok: false, code };
  }
  if (task.fingerprint !== opts.currentFingerprint) {
    return { ok: false, code: "canvas-drift" };
  }
  locks.delete(opts.taskId);
  return { ok: true };
}

export function toolsList(): { tools: Array<{ name: McpTool }> } {
  return { tools: MCP_TOOLS.map((name) => ({ name })) };
}

/** Print-ready MCP client snippets (PRD §13 — Cursor / OpenCode / Claude Code / Codex / VS Code). */
export type McpClientId = "cursor" | "opencode" | "claude-code" | "codex" | "vscode";

const SERVER = "frontendengineer";
const CMD = "npx";
const ARGS = ["-y", "frontendengineer", "mcp"] as const;

export function mcpClientSnippet(id: McpClientId): string {
  switch (id) {
    case "cursor":
      return JSON.stringify(
        { mcpServers: { [SERVER]: { command: CMD, args: [...ARGS] } } },
        null,
        2,
      );
    case "opencode":
      return JSON.stringify(
        {
          $schema: "https://opencode.ai/config.json",
          mcp: { servers: { [SERVER]: { type: "local", command: [CMD, ...ARGS] } } },
        },
        null,
        2,
      );
    case "claude-code":
      return [
        `claude mcp add --transport stdio --scope user ${SERVER} -- ${CMD} ${ARGS.join(" ")}`,
        JSON.stringify(
          { mcpServers: { [SERVER]: { command: CMD, args: [...ARGS] } } },
          null,
          2,
        ),
      ].join("\n\n");
    case "codex":
      return [
        `codex mcp add ${SERVER} -- ${CMD} ${ARGS.join(" ")}`,
        `[mcp_servers.${SERVER}]`,
        `command = "${CMD}"`,
        `args = [${ARGS.map((a) => `"${a}"`).join(", ")}]`,
      ].join("\n");
    case "vscode":
      return JSON.stringify(
        { servers: { [SERVER]: { type: "stdio", command: CMD, args: [...ARGS] } } },
        null,
        2,
      );
    default: {
      const _x: never = id;
      return _x;
    }
  }
}

export const MCP_CLIENT_IDS: McpClientId[] = [
  "cursor",
  "opencode",
  "claude-code",
  "codex",
  "vscode",
];

