/**
 * §6 preview iframe — build the sandboxed iframe HTML that hosts the compiled
 * preview. Two hard requirements:
 *
 *   1. **Handshake token + origin check.** The iframe only accepts postMessage
 *      payloads that carry the handshake token and whose `event.origin` is the
 *      parent's expected origin. This blocks injected iframes from arbitrating
 *      the design surface.
 *   2. **Tailwind JIT runtime stub + @theme CSS vars.** The editor ships a
 *      Tailwind v4 JIT runtime stub (no full Tailwind in the iframe) that
 *      consumes a `@theme { --color-*: ...; }` block the editor injects from
 *      ProjectConfig, so design tokens flow into the preview without a build.
 */

export interface IframeOptions {
  /** Handshake token shared with the parent. */
  token: string;
  /** Expected parent origin for postMessage origin checks. */
  parentOrigin: string;
  /** Compiled JS bundle from the preview pipeline. */
  js: string;
  /** Import map (JSON-serializable) from the preview pipeline. */
  importMap: Record<string, Record<string, string>>;
  /** @theme CSS variables block, e.g. { "--color-primary": "#3b82f6" }. */
  themeVars?: Record<string, string>;
  /** Extra CSS (font faces, etc.) to inject in <head>. */
  extraCss?: string;
  /** Tailwind class allowlist to generate on the fly (JIT stub). */
  tailwindClasses?: string[];
}

/** Build the full iframe HTML document as a string. */
export function buildIframeHtml(options: IframeOptions): string {
  const {
    token,
    parentOrigin,
    js,
    importMap,
    themeVars = {},
    extraCss = "",
    tailwindClasses = [],
  } = options;

  const themeCss = buildThemeCss(themeVars);
  const tailwindStub = buildTailwindJitStub(tailwindClasses);
  const importMapTag = `<script type="importmap">${JSON.stringify(importMap)}</script>`;
  const bootstrap = buildBootstrapScript(token, parentOrigin);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>frontendengineer preview</title>
  ${importMapTag}
  <style id="fe-theme">${themeCss}</style>
  <style id="fe-extra">${extraCss}</style>
  <style id="fe-tailwind">${tailwindStub.css}</style>
  <script>${bootstrap}</script>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    ${bootstrap.trim().length ? "" : ""}
    // Handshake guard wraps the user bundle.
    (function () {
      var HANDSHAKE = ${JSON.stringify(token)};
      var ALLOWED_ORIGIN = ${JSON.stringify(parentOrigin)};
      self.__fe_handshake = { token: HANDSHAKE, origin: ALLOWED_ORIGIN };
      try {
        ${js}
      } catch (err) {
        // Surface the error to the parent for the gray-failure panel.
        self.parent.postMessage({
          source: "frontendengineer:preview",
          token: HANDSHAKE,
          kind: "runtime-error",
          error: String(err && err.stack || err)
        }, ALLOWED_ORIGIN);
      }
    })();
  </script>
</body>
</html>`;
}

/** Build the @theme CSS variables block. */
export function buildThemeCss(vars: Record<string, string>): string {
  const entries = Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n");
  return `:root {\n${entries}\n}`;
}

/** Build a Tailwind JIT runtime stub for a class allowlist. */
export function buildTailwindJitStub(classes: string[]): { css: string } {
  // Minimal stub: emit one CSS rule per known utility class. Real Tailwind v4
  // JIT runs in the editor process; the iframe only needs the compiled output.
  const rules: string[] = [];
  for (const cls of classes) {
    const rule = stubForClass(cls);
    if (rule) rules.push(rule);
  }
  return { css: rules.join("\n") };
}

function stubForClass(cls: string): string | null {
  // A very small subset — the real JIT stub is richer, but this is enough for
  // the preview to lay out correctly. Unknown classes are skipped (Tailwind
  // JIT would simply not generate them).
  const m = cls.match(/^([a-z]+)-(.+)$/);
  if (!m) return null;
  const [, prefix, value] = m;
  switch (prefix) {
    case "flex":
      return `.flex { display: flex; }`;
    case "block":
      return `.block { display: block; }`;
    case "grid":
      return `.grid { display: grid; }`;
    case "hidden":
      return `.hidden { display: none; }`;
    case "p":
      return `.p-${value} { padding: ${parseSpacing(value)}; }`;
    case "m":
      return `.m-${value} { margin: ${parseSpacing(value)}; }`;
    case "gap":
      return `.gap-${value} { gap: ${parseSpacing(value)}; }`;
    case "bg":
      return `.bg-${value} { background-color: ${parseColor(value)}; }`;
    case "text":
      return `.text-${value} { color: ${parseColor(value)}; }`;
    case "w":
      return `.w-${value} { width: ${parseSize(value)}; }`;
    case "h":
      return `.h-${value} { height: ${parseSize(value)}; }`;
    case "rounded":
      return `.rounded${value ? `-${value}` : ""} { border-radius: ${parseRadius(value)}; }`;
    default:
      return null;
  }
}

function parseSpacing(v: string): string {
  if (v === "px") return "1px";
  if (/^\d+$/.test(v)) return `${parseInt(v, 10) * 0.25}rem`;
  return v;
}
function parseColor(v: string): string {
  // Theme refs like "primary" resolve to var(--color-primary) when present.
  if (v.startsWith("[") && v.endsWith("]")) return v.slice(1, -1);
  return `var(--color-${v}, ${v})`;
}
function parseSize(v: string): string {
  if (v === "full") return "100%";
  if (v === "auto") return "auto";
  if (/^\d+$/.test(v)) return `${parseInt(v, 10) * 0.25}rem`;
  return v;
}
function parseRadius(v: string): string {
  if (!v) return "0.25rem";
  if (v === "full") return "9999px";
  return parseSize(v);
}

/**
 * Build the parent-side bootstrap script that installs the postMessage guard.
 * This is injected by the editor's host page (NOT the iframe) so the parent
 * can verify replies.
 */
export function buildBootstrapScript(token: string, parentOrigin: string): string {
  return `
    (function () {
      var TOKEN = ${JSON.stringify(token)};
      var ORIGIN = ${JSON.stringify(parentOrigin)};
      self.addEventListener("message", function (ev) {
        if (ev.origin !== ORIGIN) return;
        var data = ev.data || {};
        if (data.token !== TOKEN) return;
        if (data.source !== "frontendengineer:preview") return;
        // Dispatch to editor chrome.
        self.__fe_inbox = self.__fe_inbox || [];
        self.__fe_inbox.push(data);
      });
    })();
  `;
}

/** Verify an incoming postMessage event against the handshake token + origin. */
export function verifyHandshake(
  event: MessageEvent,
  expectedToken: string,
  expectedOrigin: string,
): boolean {
  if (event.origin !== expectedOrigin) return false;
  const data = event.data as { token?: string; source?: string } | null;
  if (!data || typeof data !== "object") return false;
  if (data.token !== expectedToken) return false;
  if (data.source !== "frontendengineer:preview") return false;
  return true;
}

/** Generate a fresh handshake token (used when none is provided). */
export function generateHandshakeToken(): string {
  // Browser-safe random — fall back to Math.random in non-crypto contexts.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `fe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
