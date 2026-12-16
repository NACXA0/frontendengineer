#!/usr/bin/env node
/**
 * Fresh-process renderer for plugin shell HTML.
 * Avoids Node ESM cache where shell.js?t=… still resolves stale ./boxEdit.js.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const shellDist = path.join(root, "packages/plugin/dist/ui/shell.js");
const boxEditDist = path.join(root, "packages/plugin/dist/ui/boxEdit.js");

const shell = await import(pathToFileURL(shellDist).href);
const boxes = await import(pathToFileURL(boxEditDist).href);

const model = shell.createInitialModel();
model.boxes = boxes.demoBoxTree();
model.viewMode = "edit";
model.selectedId = "cta";
model.leftPanel = "navigator";
model.workspaceRoot = root;
model.projectUiLibrary = "radix";
model.auditSummary =
  "本地预览 · 编辑 Tab → 大纲/组件 · Alt+点击跳转 IDE（改 src 自动重建刷新）";
model.connection = "offline-zip";
model.state = "compiled";

process.stdout.write(shell.renderShell(model));
