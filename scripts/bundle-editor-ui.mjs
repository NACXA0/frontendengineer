#!/usr/bin/env node
/** Bundle Onlook Desktop editor SPA for plugin / local preview. */
import * as esbuild from "esbuild";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const editorRoot = path.join(root, "packages/editor");
const entry = path.join(editorRoot, "src/app/main.tsx");
const outdir = path.join(editorRoot, "dist/app");

fs.mkdirSync(outdir, { recursive: true });

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  outfile: path.join(outdir, "fe-onlook-editor.js"),
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  jsx: "automatic",
  loader: {
    ".css": "css",
    ".svg": "dataurl",
    ".png": "dataurl",
    ".json": "json",
  },
  minify: false,
  sourcemap: true,
  logLevel: "info",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
});

const html = `<!doctype html>
<html lang="zh-Hans" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>frontendengineer · Onlook Desktop</title>
  <link rel="stylesheet" href="./fe-onlook-editor.css" />
</head>
<body>
  <div id="fe-onlook-root" data-testid="fe-onlook-root"></div>
  <script type="module" src="./fe-onlook-editor.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(outdir, "index.html"), html);
console.log("[bundle-editor-ui] →", outdir);
