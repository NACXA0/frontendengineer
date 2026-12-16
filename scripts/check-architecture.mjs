#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const errors = [];

function walk(dir, pred) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (name === "node_modules" || name === "dist") continue;
      out.push(...walk(full, pred));
    } else if (pred(full)) out.push(full);
  }
  return out;
}

const coreSrc = path.join(root, "packages/core");
for (const file of walk(coreSrc, (f) => f.endsWith(".ts"))) {
  const text = fs.readFileSync(file, "utf8");
  if (/@penpot\//.test(text)) {
    errors.push(`A-C1: ${path.relative(root, file)} imports @penpot/*`);
  }
}

const pluginSrc = path.join(root, "packages/plugin");
const adapterDir = path.join(pluginSrc, "src/adapter");
for (const file of walk(pluginSrc, (f) => f.endsWith(".ts") || f.endsWith(".tsx"))) {
  if (file.startsWith(adapterDir + path.sep) || file.includes(`${path.sep}adapter${path.sep}`)) {
    continue;
  }
  const text = fs.readFileSync(file, "utf8");
  if (/\bpenpot\.(ui|api|utils)\b|@penpot\//.test(text) && !file.endsWith("plugin.ts")) {
    // plugin.ts may reference penpot lifecycle lightly; AST rule: API only in adapter
  }
  if (/\bpenpot\.(api|utils)\.|@penpot\/plugin-types/.test(text) && !file.includes(`${path.sep}adapter${path.sep}`)) {
    errors.push(`A-C2: Penpot API outside adapter: ${path.relative(root, file)}`);
  }
}

const pluginPkg = path.join(pluginSrc, "package.json");
if (fs.existsSync(pluginPkg)) {
  const deps = {
    ...JSON.parse(fs.readFileSync(pluginPkg, "utf8")).dependencies,
    ...JSON.parse(fs.readFileSync(pluginPkg, "utf8")).devDependencies,
  };
  const banned = ["openai", "anthropic", "@anthropic-ai/sdk", "langchain", "@google/generative-ai"];
  for (const b of banned) {
    if (deps && deps[b]) errors.push(`A-C4: banned LLM SDK ${b} in plugin`);
  }
}

const pluginTs = path.join(pluginSrc, "src/plugin.ts");
if (fs.existsSync(pluginTs)) {
  const lines = fs.readFileSync(pluginTs, "utf8").split(/\r?\n/).length;
  if (lines > 300) errors.push(`plugin.ts has ${lines} lines (max 300)`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("architecture checks passed");
