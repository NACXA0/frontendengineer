/** UI postMessage router — keeps plugin.ts under the 300-line cap. */
import type { Registry } from "frontendengineer-core";
import {
  addChildBox,
  applyBoxPatch,
  applyLibraryOverride,
  createBoxFromAdd,
  patchToPenpotUpdate,
  type BoxNode,
  type BoxPatch,
  type PenpotShapeUpdate,
} from "./boxEdit.js";
import { findAddElement } from "./elementCatalog.js";
import {
  cloneJson,
  historyPush,
  historyRedo,
  historyUndo,
  type HistoryStacks,
} from "./history.js";
import { addPage, selectPage, stashCurrentPage } from "./pageSession.js";
import { isLeftPanel, renderShell, type ShellModel } from "./shell.js";
import { registerAdapter, parseAdapterJson } from "./adapters.js";
import { applySelectorToTree, renameComponent, setNodeSrc } from "./designModel.js";

export interface MessageRouterHost {
  openUi(html: string): void;
  applyShapeUpdate?(update: PenpotShapeUpdate): void;
  selectShape?(id: string): void;
  openExternal?(url: string): void;
}

export interface MessageRouterState {
  model: ShellModel;
  boxRoot: BoxNode;
  boxHistory: HistoryStacks<BoxNode>;
  projectRegistry: Registry | null;
}

export function handleUiMessage(
  host: MessageRouterHost,
  state: MessageRouterState,
  data: { source?: string; type?: string; payload?: unknown },
): MessageRouterState {
  if (!data || data.source !== "frontendengineer" || !data.type) return state;
  let { model, boxRoot, boxHistory, projectRegistry } = state;

  const refresh = (hint?: string) => {
    model = stashCurrentPage(model, boxRoot);
    if (hint) model.syncHint = hint;
    host.openUi(renderShell(model));
  };
  const pushHist = () => {
    historyPush(boxHistory, cloneJson(boxRoot));
  };

  switch (data.type) {
    case "view.mode": {
      const next = (data.payload as { mode?: string })?.mode;
      if (next === "preview" || next === "edit") {
        model.viewMode = next;
        if (next === "preview") model.selectedId = null;
        host.openUi(renderShell(model));
      }
      break;
    }
    case "box.select": {
      const nodeId = (data.payload as { nodeId?: string })?.nodeId;
      if (!nodeId) break;
      model.viewMode = "edit";
      model.selectedId = nodeId;
      model.sideTab = "component";
      host.selectShape?.(nodeId);
      host.openUi(renderShell(model));
      break;
    }
    case "left.panel": {
      const panel = (data.payload as { panel?: string })?.panel;
      if (isLeftPanel(panel)) {
        model.leftPanel = panel;
        model.viewMode = "edit";
      }
      break;
    }
    case "adapter.register": {
      const raw = (data.payload as { json?: string })?.json || "";
      try {
        const manifest = parseAdapterJson(raw);
        registerAdapter(manifest);
        model.customAdapters = [
          ...model.customAdapters.filter((a) => a.id !== manifest.id),
          manifest,
        ];
        model.leftPanel = "libraries";
        refresh(`已登记适配器 ${manifest.name}`);
      } catch {
        refresh("适配器清单无效");
      }
      break;
    }
    case "component.rename": {
      const p = data.payload as { nodeId?: string; name?: string };
      if (!p?.nodeId || !p.name) break;
      pushHist();
      boxRoot = renameComponent(boxRoot, p.nodeId, p.name);
      refresh(`组件 → ${p.name}`);
      break;
    }
    case "asset.apply": {
      const p = data.payload as { src?: string; nodeId?: string };
      const nodeId = p?.nodeId || model.selectedId;
      if (!p?.src || !nodeId) break;
      pushHist();
      boxRoot = setNodeSrc(boxRoot, nodeId, p.src);
      refresh("已应用资产源");
      break;
    }
    case "selector.apply": {
      const p = data.payload as { name?: string; color?: string; fontSize?: number };
      if (!p?.name) break;
      pushHist();
      boxRoot = applySelectorToTree(boxRoot, p.name, {
        color: p.color,
        fontSize: p.fontSize,
      });
      const sel = model.selectors.find((s) => s.name === p.name);
      if (sel) {
        if (p.color != null) sel.color = p.color;
        if (p.fontSize != null) sel.fontSize = p.fontSize;
      }
      refresh(`选择器 .${p.name}`);
      break;
    }
    case "variable.upsert": {
      const p = data.payload as {
        id?: string;
        name?: string;
        kind?: "color" | "length";
        value?: string;
        add?: boolean;
      };
      if (p?.add) {
        const id = `v-${Date.now().toString(36).slice(-4)}`;
        model.variables = [
          ...model.variables,
          {
            id,
            name: p.name || `var-${model.variables.length + 1}`,
            kind: p.kind || "color",
            value: p.value || "#000000",
          },
        ];
      } else if (p?.id) {
        model.variables = model.variables.map((v) =>
          v.id === p.id
            ? {
                ...v,
                name: p.name ?? v.name,
                kind: p.kind ?? v.kind,
                value: p.value ?? v.value,
              }
            : v,
        );
      }
      model.leftPanel = "variables";
      refresh("变量已更新");
      break;
    }
    case "node-source.toggle": {
      const open = (data.payload as { open?: boolean })?.open;
      model.nodeSourceOpen = typeof open === "boolean" ? open : !model.nodeSourceOpen;
      break;
    }
    case "box.add": {
      const payload = data.payload as { elementId?: string; parentId?: string };
      const def = findAddElement(payload?.elementId || "");
      if (!def) break;
      const parentId = payload.parentId || boxRoot.id;
      const id = `${def.id}-${Date.now().toString(36).slice(-4)}`;
      const label = def.labelKey;
      const child = createBoxFromAdd(id, {
        tag: def.tag,
        label: def.id,
        width: def.defaults?.width,
        height: def.defaults?.height,
        textContent: def.defaults?.textContent,
        display: def.defaults?.display as BoxNode["display"],
        direction: def.defaults?.direction as BoxNode["direction"],
      });
      pushHist();
      boxRoot = addChildBox(boxRoot, parentId, child);
      model.selectedId = id;
      model.viewMode = "edit";
      model.leftPanel = "navigator";
      model.sideTab = "component";
      refresh(`+ ${label}`);
      break;
    }
    case "locale.set": {
      const locale = (data.payload as { locale?: string })?.locale;
      if (locale === "zh" || locale === "en") {
        model.locale = locale;
        refresh(locale === "zh" ? "语言 → 中文" : "Language → English");
      }
      break;
    }
    case "asset.upload": {
      const items = (data.payload as { items?: { id: string; label: string; src: string; kind?: string; bytes?: number; mime?: string }[] })
        ?.items;
      if (!items?.length) break;
      const mapped = items.map((it) => ({
        id: it.id,
        label: it.label,
        src: it.src,
        kind: (it.kind === "video" ? "video" : "image") as "image" | "video",
        bytes: it.bytes,
        mime: it.mime,
        uploaded: true,
      }));
      model.uploadedAssets = [...mapped, ...model.uploadedAssets];
      model.leftPanel = "assets";
      refresh(`+${mapped.length}`);
      break;
    }
    case "asset.delete": {
      const id = (data.payload as { id?: string })?.id;
      if (!id) break;
      model.uploadedAssets = model.uploadedAssets.filter((a) => a.id !== id);
      refresh("asset −");
      break;
    }
    case "asset.view": {
      const view = (data.payload as { view?: string })?.view;
      if (view === "grid" || view === "list") {
        model.assetView = view;
      }
      break;
    }
    case "page.select": {
      const pageId = (data.payload as { pageId?: string })?.pageId;
      if (!pageId || pageId === model.pageId) break;
      const switched = selectPage(model, boxRoot, pageId);
      model = switched.model;
      boxRoot = switched.boxRoot;
      const name = model.pages.find((p) => p.id === pageId)?.name || pageId;
      refresh(`页面 Page → ${name}`);
      break;
    }
    case "page.add": {
      const added = addPage(model, boxRoot);
      model = added.model;
      boxRoot = added.boxRoot;
      refresh(`已新建页面 ${added.name}`);
      break;
    }
    case "api.test": {
      const p = data.payload as { mode?: string; url?: string; method?: string };
      refresh(
        p?.mode === "mock"
          ? `API 模拟测试 · ${(p.method || "GET").toUpperCase()}`
          : `API 预留请求 · ${(p.method || "GET").toUpperCase()} ${p.url || ""}`.trim(),
      );
      break;
    }
    case "api.acceptMock":
      refresh("已接受模拟数据（预留）");
      break;
    case "box.patch": {
      const patch = data.payload as BoxPatch;
      if (!patch?.nodeId) break;
      pushHist();
      boxRoot = applyBoxPatch(boxRoot, patch);
      model.selectedId = patch.nodeId;
      model.viewMode = "edit";
      host.applyShapeUpdate?.(patchToPenpotUpdate(patch));
      refresh(`已同步 → Penpot · ${patch.nodeId}`);
      break;
    }
    case "library.override": {
      const payload = data.payload as { nodeId?: string; override?: string | null };
      if (!payload?.nodeId) break;
      const raw = (payload.override ?? "").trim();
      const override = !raw || raw === "inherit" ? null : raw;
      pushHist();
      boxRoot = applyLibraryOverride(boxRoot, payload.nodeId, override);
      model.selectedId = payload.nodeId;
      model.viewMode = "edit";
      model.sideTab = "component";
      if (projectRegistry) {
        const rec = projectRegistry.shapes[payload.nodeId] ?? {
          fingerprint: payload.nodeId,
        };
        if (override) rec.libraryOverride = override;
        else delete rec.libraryOverride;
        projectRegistry.shapes[payload.nodeId] = rec;
      }
      refresh(
        override
          ? `库覆盖 ${payload.nodeId} → ${override}`
          : `库覆盖 ${payload.nodeId} → 继承项目默认`,
      );
      break;
    }
    case "history.undo": {
      const prev = historyUndo(boxHistory, cloneJson(boxRoot));
      if (!prev) {
        refresh("没有可撤回的步骤");
        break;
      }
      boxRoot = prev;
      model.viewMode = "edit";
      refresh(`已撤回（还可前进 ${boxHistory.redo.length} 步）`);
      break;
    }
    case "history.redo": {
      const next = historyRedo(boxHistory, cloneJson(boxRoot));
      if (!next) {
        refresh("没有可前进的步骤");
        break;
      }
      boxRoot = next;
      model.viewMode = "edit";
      refresh(`已前进（还可撤回 ${boxHistory.undo.length} 步）`);
      break;
    }
    case "source.open": {
      const payload = data.payload as { url?: string };
      if (payload?.url) host.openExternal?.(payload.url);
      break;
    }
    default:
      break;
  }

  return { model, boxRoot, boxHistory, projectRegistry };
}
