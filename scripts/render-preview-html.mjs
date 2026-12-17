#!/usr/bin/env node
/**
 * Fresh-process renderer for local UI preview.
 * Default: Onlook Desktop editor SPA host page.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const shellDist = path.join(root, "packages/plugin/dist/ui/shell.js");

const shell = await import(pathToFileURL(shellDist).href);
const model = shell.createInitialModel();
model.useReactEditor = true;
model.viewMode = "edit";
model.connection = "offline-zip";
model.state = "compiled";
model.workspaceRoot = root;
model.auditSummary = "Onlook Desktop 本地预览";

process.stdout.write(shell.renderShell(model));
