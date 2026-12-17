#!/usr/bin/env node
/**
 * Local plugin UI preview with hot reload (no Penpot required).
 * Usage: node scripts/dev-preview.mjs [port]
 *
 * - CSS always read from packages/plugin/src/ui/shell.css
 * - JS modules loaded from dist with mtime cache-bust (edit → rebuild → refresh)
 * - Watches src + dist; pushes SSE reload to the browser
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const port = Number(process.argv[2] || process.env.PORT || 5177);
const cssPath = path.join(root, "packages/plugin/src/ui/shell.css");
const shellSrc = path.join(root, "packages/plugin/src/ui/shell.ts");
const boxSrc = path.join(root, "packages/plugin/src/ui/boxEdit.ts");
const catalogSrc = path.join(root, "packages/plugin/src/ui/htmlCatalog.ts");
const shellDist = path.join(root, "packages/plugin/dist/ui/shell.js");
const boxEditDist = path.join(root, "packages/plugin/dist/ui/boxEdit.js");

const sseClients = new Set();
let rebuildTimer = null;
let rebuilding = false;

function mtime(p) {
  try {
    return fs.statSync(p).mtimeMs;
  } catch {
    return 0;
  }
}

function srcNewerThanDist() {
  return (
    mtime(shellSrc) > mtime(shellDist) ||
    mtime(boxSrc) > mtime(boxEditDist) ||
    mtime(catalogSrc) > mtime(boxEditDist) ||
    (mtime(cssPath) > 0 && !fs.existsSync(shellDist))
  );
}

function rebuildPlugin() {
  if (rebuilding) return Promise.resolve(false);
  rebuilding = true;
  console.log("[preview] rebuilding @frontendengineer/plugin …");
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", "build", "-w", "@frontendengineer/plugin"], {
      cwd: root,
      stdio: "inherit",
      shell: false,
    });
    child.on("close", (code) => {
      rebuilding = false;
      if (code === 0) {
        console.log("[preview] rebuild ok — browser will refresh");
        broadcastReload();
        resolve(true);
      } else {
        console.error("[preview] rebuild failed, code", code);
        resolve(false);
      }
    });
  });
}

function scheduleRebuild() {
  if (rebuildTimer) clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    void rebuildPlugin();
  }, 200);
}

function broadcastReload() {
  for (const res of sseClients) {
    try {
      res.write(`data: reload\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

const renderScript = path.join(root, "scripts/render-preview-html.mjs");

/** Render shell HTML in a child process so ESM graph is never stale after rebuild. */
function renderShellHtml() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [renderScript], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    child.stderr.on("data", (chunk) => {
      err += chunk;
    });
    child.on("close", (code) => {
      if (code === 0) resolve(out);
      else reject(new Error(err || `render-preview-html exited ${code}`));
    });
  });
}

async function buildHtml() {
  if (srcNewerThanDist()) {
    await rebuildPlugin();
  }
  const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, "utf8") : "";
  let html;
  if (fs.existsSync(shellDist) && fs.existsSync(boxEditDist)) {
    html = await renderShellHtml();
  } else {
    html = fallbackHtml();
  }
  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="\.\/shell\.css"\s*\/?>/,
    `<style>\n${css}\n</style>`,
  );
  // Mark local preview so the iframe can run client-side undo/redo
  html = html.replace(
    /class="fe-shell/,
    'data-preview-host="1" class="fe-shell',
  );
  // live reload client
  if (!html.includes("__fe_livereload")) {
    html = html.replace(
      "</body>",
      `<script id="__fe_livereload">
(function(){
  try{
    var es=new EventSource("/__reload");
    es.onmessage=function(){ location.reload(); };
  }catch(e){}
})();
</script></body>`,
    );
  }
  return html;
}

function fallbackHtml() {
  return `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"/><title>frontendengineer</title></head>
<body><p>缺少 dist。预览会尝试自动 <code>npm run build -w @frontendengineer/plugin</code>，或先执行菜单「构建安装包」。</p></body></html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url || "/";
    if (url.startsWith("/__reload")) {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(": ok\n\n");
      sseClients.add(res);
      req.on("close", () => sseClients.delete(res));
      return;
    }
    if (url === "/shell.css") {
      res.writeHead(200, {
        "Content-Type": "text/css; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(fs.readFileSync(cssPath));
      return;
    }
    // Local vendor: Radix bundle + interact.js (offline-friendly)
    if (url.startsWith("/vendor/")) {
      const map = {
        "/vendor/interact.min.js": path.join(
          root,
          "node_modules/interactjs/dist/interact.min.js",
        ),
        "/vendor/fe-radix.js": path.join(root, "packages/plugin/dist/ui/fe-radix.js"),
        "/vendor/fe-radix.css": path.join(root, "packages/plugin/dist/ui/fe-radix.css"),
        "/vendor/fe-onlook-editor.js": path.join(
          root,
          "packages/editor/dist/app/fe-onlook-editor.js",
        ),
        "/vendor/fe-onlook-editor.css": path.join(
          root,
          "packages/editor/dist/app/fe-onlook-editor.css",
        ),
        "/vendor/fe-onlook-editor.js.map": path.join(
          root,
          "packages/editor/dist/app/fe-onlook-editor.js.map",
        ),
      };
      let filePath = map[url.split("?")[0]];
      if (filePath && fs.existsSync(filePath)) {
        const ext = path.extname(filePath);
        const type =
          ext === ".css"
            ? "text/css; charset=utf-8"
            : ext === ".js" || ext === ".map"
              ? "text/javascript; charset=utf-8"
              : "application/octet-stream";
        res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
        res.end(fs.readFileSync(filePath));
        return;
      }
      res.writeHead(404);
      res.end("vendor not found");
      return;
    }
    const html = await buildHtml();
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(e && e.stack ? e.stack : e));
  }
});

function watchTree(dir) {
  if (!fs.existsSync(dir)) return;
  try {
    fs.watch(dir, { recursive: true }, (_event, filename) => {
      if (!filename) return;
      if (filename.endsWith(".ts") || filename.endsWith(".css")) {
        console.log("[preview] changed:", filename);
        scheduleRebuild();
      }
    });
  } catch {
    // recursive watch may be unsupported; fall back to key files
    for (const f of [shellSrc, boxSrc, catalogSrc, cssPath]) {
      if (fs.existsSync(f)) {
        fs.watch(f, () => scheduleRebuild());
      }
    }
  }
}

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error(
      `[preview] 端口 ${port} 已被占用（127.0.0.1:${port}）。\n` +
        `  结束旧进程:  fuser -k ${port}/tcp\n` +
        `  或换端口:    PREVIEW_PORT=5178 ./START.sh   /   npm run ui:dev -- 5178`,
    );
    process.exit(1);
  }
  throw err;
});

server.listen(port, "127.0.0.1", async () => {
  const url = `http://127.0.0.1:${port}/`;
  if (srcNewerThanDist() || !fs.existsSync(shellDist)) {
    await rebuildPlugin();
  }
  console.log(`frontendengineer UI preview → ${url}`);
  console.log("热重载：修改 packages/plugin/src/ui/* 会自动重建并刷新浏览器");
  console.log("Ctrl+C 结束");
  watchTree(path.join(root, "packages/plugin/src/ui"));
  try {
    const require = createRequire(import.meta.url);
    const { execFile } = require("node:child_process");
    execFile("xdg-open", [url], () => {});
  } catch {
    /* ignore */
  }
});
