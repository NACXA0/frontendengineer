#!/usr/bin/env node
/** Bundle React + Radix Themes UI for the plugin iframe. */
import * as esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const entry = path.join(root, "packages/plugin/src/ui/radix/main.tsx");
const outfile = path.join(root, "packages/plugin/dist/ui/fe-radix.js");

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  outfile,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  jsx: "automatic",
  loader: {
    ".css": "css",
    ".ttf": "file",
    ".woff": "file",
    ".woff2": "file",
  },
  minify: true,
  logLevel: "info",
});

console.log("[bundle-plugin-ui] →", outfile);
