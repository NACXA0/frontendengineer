/**
 * Penpot plugin entry — lifecycle + message routing only (≤300 lines).
 * Shape reads live in adapter/; UI in ui/.
 */
import {
  compile,
  type IrDocument,
  type ProjectConfig,
  type Profile,
  type Registry,
} from "frontendengineer-core";
import { shapesToIr, type PenpotShapeLike } from "./adapter/readTree.js";
import { demoBoxTree, type BoxNode, type PenpotShapeUpdate } from "./ui/boxEdit.js";
import { createHistory, type HistoryStacks } from "./ui/history.js";
import { handleUiMessage } from "./ui/messageRouter.js";
import {
  createInitialModel,
  renderShell,
  type SessionState,
  type ShellModel,
} from "./ui/shell.js";
import { createWizard } from "./ui/wizard.js";
import { filesToZipBytes } from "./zip.js";
import { VIEWPORTS } from "./viewports.js";

export interface PluginHost {
  getShapes(): PenpotShapeLike[];
  getPageId(): string;
  openUi(html: string): void;
  download(filename: string, bytes: Uint8Array): void;
  applyShapeUpdate?(update: PenpotShapeUpdate): void;
  selectShape?(id: string): void;
  /** Optional: open IDE via host if window.open is blocked in iframe. */
  openExternal?(url: string): void;
}

let state: SessionState = "needWizard";
let ws: WebSocket | null = null;
let model: ShellModel = createInitialModel();
let boxRoot: BoxNode = demoBoxTree();
let projectConfig: ProjectConfig | null = null;
let projectRegistry: Registry | null = null;
const boxHistory: HistoryStacks<BoxNode> = createHistory<BoxNode>();

export function boot(
  host: PluginHost,
  profile: Profile,
  config: ProjectConfig,
  registry: Registry,
): void {
  projectConfig = config;
  projectRegistry = registry;
  model = createInitialModel();
  model.state = state;
  boxRoot = model.pageTrees.home || model.boxes || demoBoxTree();
  model.boxes = boxRoot;
  model.pageTrees = { ...model.pageTrees, home: boxRoot };
  model.projectUiLibrary = config.uiLibrary;
  host.openUi(renderShell(model));
  wireUiMessages(host);
  void createWizard();
  void VIEWPORTS;
  (globalThis as { __fe_export?: () => void }).__fe_export = () =>
    runExport(host, profile, config, registry);
}

function wireUiMessages(host: PluginHost): void {
  const onMessage = (ev: MessageEvent) => {
    const data = ev.data as { source?: string; type?: string; payload?: unknown };
    const next = handleUiMessage(
      host,
      { model, boxRoot, boxHistory, projectRegistry },
      data,
    );
    model = next.model;
    boxRoot = next.boxRoot;
    projectRegistry = next.projectRegistry;
  };
  if (typeof globalThis.addEventListener === "function") {
    globalThis.addEventListener("message", onMessage as EventListener);
  }
}

export function connectDaemon(url: string, token: string): Promise<"connected" | "failed"> {
  return new Promise((resolve) => {
    try {
      ws = new WebSocket(url);
      ws.onopen = () => {
        ws?.send(JSON.stringify({ type: "hello", protocol: 1, token, client: "plugin" }));
      };
      ws.onmessage = (ev) => {
        const msg = JSON.parse(String(ev.data)) as { type?: string };
        if (msg.type === "hello.ok") {
          state = "paired";
          resolve("connected");
        }
      };
      ws.onclose = (ev) => {
        if (ev.code === 4401 || ev.code === 4409) resolve("failed");
      };
    } catch {
      resolve("failed");
    }
  });
}

export function runExport(
  host: PluginHost,
  profile: Profile,
  config: ProjectConfig,
  registry: Registry,
): { mode: "daemon" | "zip"; state: SessionState } {
  state = "scanning";
  const ir: IrDocument = shapesToIr(host.getPageId(), host.getShapes());
  state = "compiled";
  const result = compile(ir, registry, config, profile);
  if (!result.ok) {
    state = "cancelled";
    return { mode: "zip", state };
  }
  if (ws && ws.readyState === WebSocket.OPEN) {
    state = "exporting" as SessionState;
    ws.send(JSON.stringify({ v: 1, type: "export.run", payload: { files: result.files } }));
    state = "exported";
    return { mode: "daemon", state };
  }
  state = "zipReady";
  host.download("frontendengineer-export.zip", filesToZipBytes(result.files));
  return { mode: "zip", state };
}

export function getSessionState(): SessionState {
  return state;
}

export function getBoxRoot(): BoxNode {
  return boxRoot;
}

export function getProjectConfig(): ProjectConfig | null {
  return projectConfig;
}
