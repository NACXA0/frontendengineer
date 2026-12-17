/**
 * Editor mount fragment — embeds `@frontendengineer/editor` (Onlook v1-final,
 * browser-native, no cloud sandbox) as the primary canvas when the React
 * editor mode is on, replacing the box-edit canvas.
 *
 * shell.ts calls `editorMountHtml()` (no args) and inserts the result into
 * the stage when `model.useReactEditor` is on. The smoke hook is
 * `data-testid="fe-editor-root"` — fixtures grab that exact string.
 *
 * Constraints honored:
 * - A-C5: plugin never writes user code. The iframe is a preview surface,
 *   not a writable code buffer.
 * - Onlook v1-final: browser-native, no cloud sandbox; preview transpiles
 *   with Sucrase inside the iframe only (the editor package owns that).
 * - CLI write path only — no git from the plugin.
 * - Lucide icons in chrome we own here (not Onlook brand).
 */

/** Smoke hook constant — fixtures reference this exact string. */
export const EDITOR_ROOT_TESTID = "fe-editor-root";

/** Default editor iframe source (served from 127.0.0.1 by the CLI host). */
export const DEFAULT_EDITOR_SRC = "/vendor/fe-editor/index.html";

/**
 * No-arg wrapper shell.ts calls. Renders the iframe-based editor mount
 * with v1-final defaults (browser-native, no cloud sandbox, Sucrase
 * preview). The iframe smoke hook is `data-testid="fe-editor-root"`.
 */
export function editorMountHtml(): string {
  return `<section class="fe-editor-host" data-testid="fe-editor-host" data-panel="editor" data-editor-mode="on" data-v1-final="true" data-cloud-sandbox="false">
  <header class="fe-editor-host-head">
    <span class="fe-editor-host-ico" data-lucide="Code2" aria-hidden="true"></span>
    <span class="fe-editor-host-title">React 编辑器 · Onlook v1-final · 浏览器原生</span>
    <span class="fe-editor-host-status" data-testid="fe-editor-status">CLI 写盘路径 · 预览 Sucrase</span>
  </header>
  <div class="fe-editor-host-frame" data-editor-host>
    <iframe
      data-testid="${EDITOR_ROOT_TESTID}"
      id="fe-editor-root"
      class="fe-editor-root"
      src="${DEFAULT_EDITOR_SRC}"
      title="frontendengineer React editor (Onlook v1-final, browser-native, Sucrase preview)"
      referrerpolicy="no-referrer"
      sandbox="allow-scripts allow-forms allow-popups"
    ></iframe>
    <div class="fe-editor-host-overlay" data-testid="fe-editor-overlay" hidden>
      <span class="fe-editor-host-overlay-ico" data-lucide="Loader" aria-hidden="true"></span>
      <span class="fe-editor-host-overlay-text">正在加载 React 编辑器…</span>
    </div>
  </div>
  <p class="fe-muted" data-testid="fe-editor-hint">本地 React 预览 · Sucrase · 无云沙箱 · 仅 CLI 写盘</p>
</section>`;
}

/**
 * Boot script injected after the mount. Hands the CLI handshake token to
 * the editor iframe via a well-known attribute + a `__FE_EDITOR_BOOT__`
 * hook the editor package can call once it loads. The plugin never calls
 * git or writes user code directly — it only seeds the editor and lets
 * the CLI write path handle commits (see changesetPanel.ts).
 */
export function editorMountBootScript(token: string): string {
  return `
(function(){
  var host = document.getElementById('fe-editor-root');
  if (!host) return;
  host.setAttribute('data-fe-token', ${JSON.stringify(token)});
  host.setAttribute('data-fe-ready', '0');
  host.setAttribute('data-fe-cloud-sandbox', 'false');
  host.setAttribute('data-fe-write-path', 'cli');
  window.__FE_EDITOR_BOOT__ = function(api){
    if (!api || typeof api.mountEditor !== 'function') return;
    api.mountEditor(host, {
      handshakeToken: ${JSON.stringify(token)},
      allowedOrigins: [location.origin],
      cloudSandbox: false,
      writePath: 'cli',
      previewTranspiler: 'sucrase',
      onReady: function(){ host.setAttribute('data-fe-ready', '1'); }
    });
  };
})();`;
}

export interface EditorMountModel {
  editorSrc: string;
  workspaceRoot: string;
  uiLibrary: "radix" | "none";
  connection: "connected" | "offline-zip" | "exporting";
  editorMode: boolean;
  locale: "zh" | "en";
}

/**
 * Richer renderer for fixtures / tests that want to vary the iframe src,
 * workspace root, UI library, connection, and locale. shell.ts uses the
 * no-arg `editorMountHtml()`; this is the explicit-model variant.
 */
export function renderEditorMount(model: EditorMountModel): string {
  if (!model.editorMode) return "";
  const src = model.editorSrc || DEFAULT_EDITOR_SRC;
  const title =
    model.locale === "en"
      ? "frontendengineer React editor (Onlook v1-final, browser-native, Sucrase preview)"
      : "frontendengineer React 编辑器（Onlook v1-final · 浏览器原生 · 预览 Sucrase）";
  const status =
    model.connection === "connected"
      ? model.locale === "en"
        ? "CLI connected · can write"
        : "已连接 CLI · 可写盘"
      : model.connection === "exporting"
        ? model.locale === "en"
          ? "Exporting…"
          : "正在导出…"
        : model.locale === "en"
          ? "Offline · preview works, write via zip"
          : "断线 · 预览可用，落盘走 zip";
  return `<section class="fe-editor-host" data-testid="fe-editor-host" data-panel="editor" data-editor-mode="on" data-v1-final="true" data-cloud-sandbox="false" data-connection="${model.connection}" data-ui-library="${model.uiLibrary}" data-locale="${model.locale}">
  <header class="fe-editor-host-head">
    <span class="fe-editor-host-ico" data-lucide="Code2" aria-hidden="true"></span>
    <span class="fe-editor-host-title">${escape(title)}</span>
    <span class="fe-editor-host-status" data-testid="fe-editor-status">${escape(status)}</span>
  </header>
  <div class="fe-editor-host-frame" data-editor-host data-workspace-root="${escape(model.workspaceRoot)}">
    <iframe
      data-testid="${EDITOR_ROOT_TESTID}"
      id="fe-editor-root"
      class="fe-editor-root"
      src="${escape(src)}"
      title="${escape(title)}"
      referrerpolicy="no-referrer"
      sandbox="allow-scripts allow-forms allow-popups"
    ></iframe>
  </div>
  <p class="fe-muted" data-testid="fe-editor-hint">本地 React 预览 · Sucrase · 无云沙箱 · 仅 CLI 写盘</p>
</section>`;
}

/** Bootstrap message sent to the editor iframe once it loads. */
export function editorBootstrapMessage(model: EditorMountModel): {
  source: string;
  type: string;
  payload: Record<string, unknown>;
} {
  return {
    source: "frontendengineer",
    type: "editor.bootstrap",
    payload: {
      workspaceRoot: model.workspaceRoot,
      uiLibrary: model.uiLibrary,
      connection: model.connection,
      locale: model.locale,
      cloudSandbox: false,
      writePath: "cli",
      previewTranspiler: "sucrase",
    },
  };
}

/** Smoke check: true when the host page looks like it has an editor root. */
export function editorRootPresent(html: string): boolean {
  return html.includes(`data-testid="${EDITOR_ROOT_TESTID}"`);
}

function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
