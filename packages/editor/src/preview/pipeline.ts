/**
 * §6 preview pipeline — compile a TSX preview file (and its relative imports)
 * into a single JS bundle the sandboxed iframe can execute, with an import map
 * covering react, react-dom, and any registered component adapter.
 *
 * The pipeline:
 *   1. Resolve the entry TSX file and walk relative imports recursively.
 *   2. Sucrase-compile each file (TSX → JS).
 *   3. Build an import map mapping bare specifiers → virtual module URLs.
 *   4. Any npm specifier that is NOT in the import map (i.e. not registered)
 *      is recorded as a *gray failure* with file + line, and the import is
 *      replaced with a stub that throws on use. The preview still renders;
 *      the affected subtree shows a gray placeholder.
 */

import { transform, type Options } from "sucrase";

export interface PipelineAsset {
  /** Logical path inside the preview workspace (POSIX). */
  path: string;
  /** Original source content (TSX/TS). */
  source: string;
}

export interface PipelineError {
  /** File where the gray failure was detected. */
  file: string;
  /** 1-based line number of the offending import. */
  line: number;
  /** The bare specifier that could not be resolved. */
  specifier: string;
}

export interface PipelineResult {
  /** Concatenated, compiled JS for the entry module and its deps. */
  js: string;
  /** Import map blob the iframe should install before evaluating `js`. */
  importMap: Record<string, Record<string, string>>;
  /** Gray failures (unregistered npm imports) — never throws. */
  errors: PipelineError[];
}

/** Bare specifiers we always know how to satisfy. */
export interface RegisteredComponents {
  /** Map of bare specifier → virtual URL (e.g. "@/ui/Button" → "blob:..."). */
  [specifier: string]: string;
}

export interface PipelineOptions {
  /** Entry file logical path. */
  entryPath: string;
  /** All files in the preview workspace (entry + relatives). */
  assets: PipelineAsset[];
  /** Bare-specifier → virtual-URL map for react/react-dom/components. */
  registered: RegisteredComponents;
  /**
   * Resolve a relative import (`./foo`, `../bar`) to an absolute logical path.
   * Default implementation walks the provided `assets` list.
   */
  resolver?: (fromPath: string, specifier: string, assets: PipelineAsset[]) => string | null;
}

const SUCRASE_OPTIONS: Options = {
  transforms: ["typescript", "jsx"],
  jsxRuntime: "automatic",
  production: true,
};

/** Pre-bundled local chunks — never fetch from CDN in the preview pipeline. */
const CORE_BUILTINS: RegisteredComponents = {
  react: "/vendor/react.js",
  "react-dom": "/vendor/react-dom.js",
  "react/jsx-runtime": "/vendor/react-jsx-runtime.js",
};

/**
 * Default resolver — finds a relative import in the assets list, trying the
 * exact specifier and then with .tsx/.ts/.jsx/.js extensions and an /index.
 */
export function defaultResolver(
  fromPath: string,
  specifier: string,
  assets: PipelineAsset[],
): string | null {
  if (!specifier.startsWith(".")) return null;
  const baseDir = posixDir(fromPath);
  const target = normalizePosixPath(`${baseDir}/${specifier}`);
  const candidates = [
    target,
    `${target}.tsx`,
    `${target}.ts`,
    `${target}.jsx`,
    `${target}.js`,
    `${target}/index.tsx`,
    `${target}/index.ts`,
    `${target}/index.jsx`,
    `${target}/index.js`,
  ];
  const known = new Set(assets.map((a) => a.path));
  for (const c of candidates) {
    if (known.has(c)) return c;
  }
  return null;
}

export function compilePreview(options: PipelineOptions): PipelineResult {
  const resolver = options.resolver ?? defaultResolver;
  const importMap: Record<string, Record<string, string>> = {
    imports: { ...CORE_BUILTINS, ...options.registered },
  };
  const errors: PipelineError[] = [];
  const visited = new Set<string>();
  const compiledModules: string[] = [];

  const assetMap = new Map(options.assets.map((a) => [a.path, a]));
  const stack: string[] = [options.entryPath];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const asset = assetMap.get(current);
    if (!asset) {
      // Entry or imported file not provided — record as gray failure at line 1.
      errors.push({ file: current, line: 1, specifier: "<missing-file>" });
      continue;
    }

    const compiled = transform(asset.source, SUCRASE_OPTIONS).code;
    const rewritten = rewriteImports(compiled, current, asset.source, importMap, errors, resolver, options.assets);
    compiledModules.push(`// --- ${current} ---\n${rewritten}`);

    // Push child modules onto the stack. The resolver handles relative ones;
    // bare specifiers are either in the import map (satisfied) or recorded as
    // gray failures by rewriteImports.
    for (const dep of extractRelativeImports(asset.source)) {
      const resolved = resolver(current, dep.specifier, options.assets);
      if (resolved && !visited.has(resolved)) {
        stack.push(resolved);
      }
    }
  }

  const js = compiledModules.join("\n\n");
  return { js, importMap, errors };
}

interface ExtractedImport {
  specifier: string;
  line: number;
}

/** Extract relative (`./`, `../`) imports from source with their line numbers. */
export function extractRelativeImports(source: string): ExtractedImport[] {
  const out: ExtractedImport[] = [];
  const lines = source.split(/\r?\n/);
  const importRe = /(?:import|export)\s+(?:[^'"]*\s+from\s+)?['"](\.\.?\/[^'"]+)['"]/g;
  lines.forEach((line, i) => {
    let match: RegExpExecArray | null;
    importRe.lastIndex = 0;
    while ((match = importRe.exec(line)) !== null) {
      out.push({ specifier: match[1], line: i + 1 });
    }
  });
  return out;
}

/** Extract bare (non-relative) imports with their line numbers. */
export function extractBareImports(source: string): ExtractedImport[] {
  const out: ExtractedImport[] = [];
  const lines = source.split(/\r?\n/);
  const importRe = /(?:import|export)\s+(?:[^'"]*\s+from\s+)?['"]([^'"./][^'"]*)['"]/g;
  lines.forEach((line, i) => {
    let match: RegExpExecArray | null;
    importRe.lastIndex = 0;
    while ((match = importRe.exec(line)) !== null) {
      const specifier = match[1];
      // Skip relative imports — those are handled by the relative path.
      if (specifier.startsWith(".")) return;
      // Strip deep path on the bare specifier for the lookup, but keep the
      // full specifier for the error report.
      out.push({ specifier, line: i + 1 });
    }
  });
  return out;
}

function rewriteImports(
  compiled: string,
  filePath: string,
  source: string,
  importMap: Record<string, Record<string, string>>,
  errors: PipelineError[],
  resolver: NonNullable<PipelineOptions["resolver"]>,
  assets: PipelineAsset[],
): string {
  let out = compiled;

  // We rewrite on the *source* import lines (Sucrase preserves them) so we can
  // line-map errors precisely. Operate line-by-line over the compiled output
  // and re-map using the original source's import positions.
  const sourceImports = [
    ...extractRelativeImports(source),
    ...extractBareImports(source),
  ];

  for (const imp of sourceImports) {
    const isRelative = imp.specifier.startsWith(".");
    if (isRelative) {
      const resolved = resolver(filePath, imp.specifier, assets);
      if (!resolved) {
        // Relative import missing — gray failure, stub it out.
        errors.push({ file: filePath, line: imp.line, specifier: imp.specifier });
        out = stubImport(out, imp.specifier);
        continue;
      }
      // Replace the relative specifier with a stable virtual URL.
      const virtualUrl = `virtual:${resolved}`;
      addImportMapEntry(importMap, imp.specifier, virtualUrl);
      out = replaceSpecifier(out, imp.specifier, virtualUrl);
      continue;
    }

    // Bare specifier — strip deep path for lookup, keep full for error.
    const bare = bareRoot(imp.specifier);
    if (importMap.imports[bare] || importMap.imports[imp.specifier]) {
      // Satisfied by built-ins or registered components. Nothing to do.
      continue;
    }

    // Unregistered npm import → gray failure with file + line, stub it.
    errors.push({ file: filePath, line: imp.line, specifier: imp.specifier });
    out = stubImport(out, imp.specifier);
  }

  return out;
}

function addImportMapEntry(
  importMap: Record<string, Record<string, string>>,
  specifier: string,
  url: string,
): void {
  importMap.imports[specifier] = url;
}

function replaceSpecifier(code: string, from: string, to: string): string {
  // Replace import/export specifier strings only.
  const re = new RegExp(`(['"])${escapeRegExp(from)}\\1`, "g");
  return code.replace(re, `$1${to}$1`);
}

function stubImport(code: string, specifier: string): string {
  // Replace `from "specifier"` with `from "<stub:specifier>"` and rely on the
  // iframe runtime to install a throwing stub at that key. This keeps the
  // module syntactically valid so the rest of the file still loads.
  const stubKey = `stub:${specifier}`;
  return replaceSpecifier(code, specifier, stubKey);
}

function bareRoot(specifier: string): string {
  const slashIdx = specifier.indexOf("/");
  if (slashIdx <= 0) return specifier; // scoped or top-level only
  if (specifier.startsWith("@")) {
    const secondSlash = specifier.indexOf("/", slashIdx + 1);
    return secondSlash === -1 ? specifier : specifier.slice(0, secondSlash);
  }
  return specifier.slice(0, slashIdx);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function posixDir(p: string): string {
  const normalized = p.replace(/\\/g, "/");
  const idx = normalized.lastIndexOf("/");
  return idx === -1 ? "." : normalized.slice(0, idx);
}

function normalizePosixPath(p: string): string {
  const parts: string[] = [];
  for (const seg of p.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") {
      if (parts.length > 0 && parts[parts.length - 1] !== "..") parts.pop();
      else parts.push("..");
      continue;
    }
    parts.push(seg);
  }
  return parts.join("/");
}
