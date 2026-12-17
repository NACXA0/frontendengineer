/**
 * Optional AI IDE / coding-agent connections via MCP (PRD §13 / Onlook main MCP path).
 *
 * Not LLM API keys. Plugin host cannot spawn Claude Code / Codex harnesses (Electron-only).
 * Outside agents connect through `frontendengineer mcp` (stdio) using per-app config snippets.
 */

export type AgentAppId =
  | "cursor"
  | "opencode"
  | "claude-code"
  | "codex"
  | "vscode"
  | "stub";

export type AgentAccessKind = "mcp-stdio" | "mcp-http" | "clipboard" | "stub";

export interface AgentAppDef {
  id: AgentAppId;
  /** Product label (i18n key suffix under agent.app.*) */
  labelKey: string;
  access: AgentAccessKind;
  /** Where the person pastes / writes the snippet */
  configPath: string;
  /** Shell one-liner when the app has a CLI connect helper */
  cliHint?: string;
  /** Build paste-ready config text for this app */
  snippet: () => string;
}

const SERVER = "frontendengineer";
const STDIO_CMD = "npx";
const STDIO_ARGS = ["-y", "frontendengineer", "mcp"] as const;

/** Cursor: project `.cursor/mcp.json` or `~/.cursor/mcp.json` */
function cursorSnippet(): string {
  return JSON.stringify(
    {
      mcpServers: {
        [SERVER]: {
          command: STDIO_CMD,
          args: [...STDIO_ARGS],
        },
      },
    },
    null,
    2,
  );
}

/** OpenCode: `opencode.json` → mcp.servers */
function opencodeSnippet(): string {
  return JSON.stringify(
    {
      $schema: "https://opencode.ai/config.json",
      mcp: {
        servers: {
          [SERVER]: {
            type: "local",
            command: [STDIO_CMD, ...STDIO_ARGS],
          },
        },
      },
    },
    null,
    2,
  );
}

/** Claude Code: `claude mcp add` (stdio) */
function claudeCodeSnippet(): string {
  return [
    `# Add stdio MCP (user scope)`,
    `claude mcp add --transport stdio --scope user ${SERVER} -- ${STDIO_CMD} ${STDIO_ARGS.join(" ")}`,
    ``,
    `# Or merge into ~/.claude.json mcpServers:`,
    JSON.stringify(
      {
        mcpServers: {
          [SERVER]: {
            command: STDIO_CMD,
            args: [...STDIO_ARGS],
          },
        },
      },
      null,
      2,
    ),
  ].join("\n");
}

/** Codex: `codex mcp add` */
function codexSnippet(): string {
  return [
    `# Codex MCP (stdio via npx)`,
    `codex mcp add ${SERVER} -- ${STDIO_CMD} ${STDIO_ARGS.join(" ")}`,
    ``,
    `# Or ~/.codex/config.toml:`,
    `[mcp_servers.${SERVER}]`,
    `command = "${STDIO_CMD}"`,
    `args = [${STDIO_ARGS.map((a) => `"${a}"`).join(", ")}]`,
  ].join("\n");
}

/** VS Code Copilot / MCP extension: `.vscode/mcp.json` */
function vscodeSnippet(): string {
  return JSON.stringify(
    {
      servers: {
        [SERVER]: {
          type: "stdio",
          command: STDIO_CMD,
          args: [...STDIO_ARGS],
        },
      },
    },
    null,
    2,
  );
}

export const AGENT_APPS: readonly AgentAppDef[] = [
  {
    id: "cursor",
    labelKey: "agent.app.cursor",
    access: "mcp-stdio",
    configPath: ".cursor/mcp.json",
    snippet: cursorSnippet,
  },
  {
    id: "opencode",
    labelKey: "agent.app.opencode",
    access: "mcp-stdio",
    configPath: "opencode.json",
    cliHint: `opencode mcp add ${SERVER} -- ${STDIO_CMD} ${STDIO_ARGS.join(" ")}`,
    snippet: opencodeSnippet,
  },
  {
    id: "claude-code",
    labelKey: "agent.app.claudeCode",
    access: "mcp-stdio",
    configPath: "~/.claude.json",
    cliHint: `claude mcp add --transport stdio --scope user ${SERVER} -- ${STDIO_CMD} ${STDIO_ARGS.join(" ")}`,
    snippet: claudeCodeSnippet,
  },
  {
    id: "codex",
    labelKey: "agent.app.codex",
    access: "mcp-stdio",
    configPath: "~/.codex/config.toml",
    cliHint: `codex mcp add ${SERVER} -- ${STDIO_CMD} ${STDIO_ARGS.join(" ")}`,
    snippet: codexSnippet,
  },
  {
    id: "vscode",
    labelKey: "agent.app.vscode",
    access: "mcp-stdio",
    configPath: ".vscode/mcp.json",
    snippet: vscodeSnippet,
  },
  {
    id: "stub",
    labelKey: "agent.app.stub",
    access: "stub",
    configPath: "—",
    snippet: () => "",
  },
] as const;

export const DEFAULT_AGENT_APP: AgentAppId = "cursor";

export function getAgentApp(id: AgentAppId): AgentAppDef {
  return AGENT_APPS.find((a) => a.id === id) ?? AGENT_APPS[AGENT_APPS.length - 1]!;
}

export function isAgentAppId(v: string): v is AgentAppId {
  return AGENT_APPS.some((a) => a.id === v);
}

/** Prompt packet handed to an outside agent (clipboard / pending task). */
export interface AgentHandoffPacket {
  v: 1;
  kind: "frontendengineer-chat-handoff";
  agent: AgentAppId;
  text: string;
  elements: Array<{
    id: string;
    tag: string;
    domPath: string;
    outerHtmlSnippet: string;
    textContent: string;
    classes: string[];
  }>;
  frames: Array<{ id: string; name: string }>;
  at: number;
}

export function buildHandoffPrompt(packet: AgentHandoffPacket): string {
  const lines = [
    packet.text.trim() || "Apply the requested change to the selected canvas context.",
    "",
    "## Canvas context (from frontendengineer editor)",
  ];
  for (const f of packet.frames) {
    lines.push(`- Frame: ${f.name} (${f.id})`);
  }
  for (const e of packet.elements) {
    lines.push(`- Element <${e.tag}> id=${e.id}`);
    lines.push(`  path: ${e.domPath}`);
    if (e.textContent) lines.push(`  text: ${e.textContent.slice(0, 200)}`);
    if (e.classes.length) lines.push(`  classes: ${e.classes.join(" ")}`);
    lines.push("  html:");
    lines.push("  ```html");
    lines.push(`  ${e.outerHtmlSnippet.slice(0, 800)}`);
    lines.push("  ```");
  }
  lines.push("");
  lines.push(
    "When done via MCP: list_pending_tasks → read_task → edit aliases paths → resolve_task.",
  );
  return lines.join("\n");
}
