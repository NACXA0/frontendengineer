/**
 * §6 editor chrome mount point — the plugin shell calls `mountEditor` with a
 * container element and options; we build the four placeholder panels (canvas,
 * layers, code, style) and wire them to a sandboxed preview iframe.
 *
 * The placeholders are intentionally minimal: real panel content lives in the
 * vendored Onlook surfaces under `packages/editor/vendor/client-ui/*`, wired
 * through `packages/editor/seams/`. This file only owns the mount lifecycle
 * and the message bus between the chrome and the iframe.
 */

import { buildIframeHtml, generateHandshakeToken, verifyHandshake } from "./preview/iframe.js";

export type PanelId = "canvas" | "layers" | "code" | "style";

export interface EditorOptions {
  /** Preview compiled JS bundle (from the preview pipeline). */
  previewJs?: string;
  /** Preview import map (from the preview pipeline). */
  importMap?: Record<string, Record<string, string>>;
  /** @theme CSS variables block. */
  themeVars?: Record<string, string>;
  /** Expected parent origin for the preview iframe. */
  parentOrigin?: string;
  /** Handshake token; generated when omitted. */
  token?: string;
  /** Extra CSS to inject into the iframe head. */
  extraCss?: string;
  /** Tailwind class allowlist for the JIT stub. */
  tailwindClasses?: string[];
  /** Called whenever the iframe posts a runtime error. */
  onRuntimeError?: (error: string) => void;
  /** Called whenever the iframe posts a gray-failure batch. */
  onGrayFailures?: (failures: Array<{ file: string; line: number; specifier: string }>) => void;
}

export interface EditorHandle {
  /** Map of panel id → root element. */
  panels: Record<PanelId, HTMLElement>;
  /** The preview iframe element (inside the canvas panel). */
  iframe: HTMLIFrameElement;
  /** Handshake token used for the preview. */
  token: string;
  /** Tear down the editor chrome. */
  unmount: () => void;
  /** Re-render the preview with a new bundle. */
  updatePreview: (js: string, importMap?: Record<string, Record<string, string>>) => void;
}

/**
 * Mount the editor chrome into `container`. Returns a handle the shell uses to
 * update the preview and tear down. Safe in non-DOM contexts: throws a clear
 * error instead of crashing on `document` access.
 */
export function mountEditor(container: HTMLElement, options: EditorOptions = {}): EditorHandle {
  if (typeof document === "undefined") {
    throw new Error("mountEditor requires a DOM environment");
  }

  const token = options.token ?? generateHandshakeToken();
  const parentOrigin = options.parentOrigin ?? "http://localhost:8080";

  container.innerHTML = "";
  container.classList.add("fe-editor");

  const layout = buildLayout(container);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
  iframe.setAttribute("title", "frontendengineer preview");
  iframe.classList.add("fe-preview-iframe");
  layout.canvas.appendChild(iframe);

  const html = buildIframeHtml({
    token,
    parentOrigin,
    js: options.previewJs ?? "",
    importMap: options.importMap ?? { imports: {} },
    themeVars: options.themeVars,
    extraCss: options.extraCss,
    tailwindClasses: options.tailwindClasses,
  });
  iframe.srcdoc = html;

  const onMessage = (event: MessageEvent) => {
    if (!verifyHandshake(event, token, parentOrigin)) return;
    const data = event.data as {
      kind: string;
      error?: string;
      failures?: Array<{ file: string; line: number; specifier: string }>;
    };
    if (data.kind === "runtime-error" && options.onRuntimeError) {
      options.onRuntimeError(data.error ?? "unknown error");
    }
    if (data.kind === "gray-failures" && options.onGrayFailures && data.failures) {
      options.onGrayFailures(data.failures);
    }
  };
  window.addEventListener("message", onMessage);

  const handle: EditorHandle = {
    panels: layout.panels,
    iframe,
    token,
    unmount: () => {
      window.removeEventListener("message", onMessage);
      container.innerHTML = "";
      container.classList.remove("fe-editor");
    },
    updatePreview: (js, importMap) => {
      const next = buildIframeHtml({
        token,
        parentOrigin,
        js,
        importMap: importMap ?? { imports: {} },
        themeVars: options.themeVars,
        extraCss: options.extraCss,
        tailwindClasses: options.tailwindClasses,
      });
      iframe.srcdoc = next;
    },
  };

  return handle;
}

interface PanelLayout {
  panels: Record<PanelId, HTMLElement>;
  canvas: HTMLElement;
}

function buildLayout(container: HTMLElement): PanelLayout {
  const root = document.createElement("div");
  root.classList.add("fe-editor-layout");

  const canvas = createPanel("canvas", "Canvas");
  const layers = createPanel("layers", "Layers");
  const code = createPanel("code", "Code");
  const style = createPanel("style", "Style");

  // Three-column layout: layers | canvas | code+style stack.
  const left = document.createElement("div");
  left.classList.add("fe-editor-col", "fe-editor-col-left");
  left.appendChild(layers);

  const center = document.createElement("div");
  center.classList.add("fe-editor-col", "fe-editor-col-center");
  center.appendChild(canvas);

  const right = document.createElement("div");
  right.classList.add("fe-editor-col", "fe-editor-col-right");
  right.appendChild(code);
  right.appendChild(style);

  root.appendChild(left);
  root.appendChild(center);
  root.appendChild(right);
  container.appendChild(root);

  return {
    panels: { canvas, layers, code, style },
    canvas,
  };
}

function createPanel(id: PanelId, label: string): HTMLElement {
  const panel = document.createElement("section");
  panel.classList.add("fe-panel", `fe-panel-${id}`);
  panel.dataset.fePanel = id;

  const header = document.createElement("header");
  header.classList.add("fe-panel-header");
  header.textContent = label;

  const body = document.createElement("div");
  body.classList.add("fe-panel-body");
  body.dataset.fePanelBody = id;

  panel.appendChild(header);
  panel.appendChild(body);
  return panel;
}
