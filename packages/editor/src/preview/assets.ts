/**
 * §6 preview assets — inline small bitmaps/SVGs as data URIs and copy large
 * ones to a `public/` path the iframe can fetch. Declares a font fallback stack
 * so missing fonts degrade gracefully instead of flashing invisible text.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Inline threshold — 32KB. Below this we data-URI, above we serve from public/. */
export const INLINE_BYTES = 32 * 1024;

export interface ResolvedAsset {
  /** Original logical path or URL. */
  source: string;
  /** Either a `data:` URI or a path under public/ the iframe can fetch. */
  resolvedUrl: string;
  /** True when the asset was inlined. */
  inlined: boolean;
  /** MIME type of the asset. */
  mime: string;
  /** Byte length of the original asset. */
  bytes: number;
}

/** Resolve a single asset: inline if small, otherwise write to public/. */
export function resolveAsset(
  source: string,
  content: Buffer,
  publicDir: string,
): ResolvedAsset {
  const mime = sniffMime(source);
  const bytes = content.byteLength;
  if (bytes <= INLINE_BYTES) {
    return {
      source,
      resolvedUrl: dataUri(content, mime),
      inlined: true,
      mime,
      bytes,
    };
  }
  const targetPath = path.join(publicDir, sanitizePublicName(source));
  if (!existsSync(publicDir)) mkdirSync(publicDir, { recursive: true });
  if (!existsSync(targetPath)) writeFileSync(targetPath, content);
  return {
    source,
    resolvedUrl: `/${sanitizePublicName(source)}`,
    inlined: false,
    mime,
    bytes,
  };
}

/** Resolve every asset in a manifest. Returns a specifier → URL map. */
export function resolveAssetManifest(
  manifest: Array<{ path: string; content: Buffer }>,
  publicDir: string,
): Record<string, ResolvedAsset> {
  const out: Record<string, ResolvedAsset> = {};
  for (const entry of manifest) {
    out[entry.path] = resolveAsset(entry.path, entry.content, publicDir);
  }
  return out;
}

function dataUri(content: Buffer, mime: string): string {
  return `data:${mime};base64,${content.toString("base64")}`;
}

function sanitizePublicName(source: string): string {
  // Strip scheme, keep the trailing path, replace unsafe chars.
  const stripped = source.replace(/^[a-z]+:\/\//, "");
  const safe = stripped.replace(/[^a-zA-Z0-9._/-]/g, "_");
  // Collapse any leading slash to keep the path relative to public/.
  return safe.replace(/^\/+/, "");
}

/** Sniff MIME from extension. Conservative defaults. */
export function sniffMime(source: string): string {
  const lower = source.toLowerCase();
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".avif")) return "image/avif";
  if (lower.endsWith(".woff2")) return "font/woff2";
  if (lower.endsWith(".woff")) return "font/woff";
  if (lower.endsWith(".ttf")) return "font/ttf";
  if (lower.endsWith(".otf")) return "font/otf";
  return "application/octet-stream";
}

export interface FontSpec {
  /** Font family name as referenced in CSS. */
  family: string;
  /** Resolved URL (or data URI) of the font file. */
  url: string;
  /** Weight the @font-face should declare. */
  weight?: number | string;
  /** Style the @font-face should declare. */
  style?: string;
}

/**
 * Build a @font-face CSS block plus the declared fallback stack. Fonts that
 * fail to load fall back to the next entry in the stack, so text stays
 * visible even when a custom font is missing.
 */
export function buildFontFaceCss(fonts: FontSpec[]): {
  css: string;
  fallbackStack: string;
} {
  const faces: string[] = [];
  const families: string[] = [];
  for (const f of fonts) {
    const weight = f.weight ?? 400;
    const style = f.style ?? "normal";
    faces.push(
      `@font-face { font-family: ${f.family}; font-weight: ${weight}; font-style: ${style}; src: url(${f.url}) format('woff2'); }`,
    );
    if (!families.includes(f.family)) families.push(f.family);
  }
  // Always append a safe system fallback so text never disappears.
  const systemStack =
    "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const fallbackStack =
    families.length > 0 ? `${families.join(", ")}, ${systemStack}` : systemStack;
  return { css: faces.join("\n"), fallbackStack };
}

/** Load a font file from disk into a FontSpec (inlined if small). */
export function loadFontFromDisk(
  fontPath: string,
  family: string,
  publicDir: string,
  weight: number | string = 400,
  style = "normal",
): FontSpec {
  if (!existsSync(fontPath)) {
    // Missing font — return a spec that resolves to nothing; the fallback
    // stack keeps text visible. This is the §22 G2 missing-font behavior.
    return { family, url: "", weight, style };
  }
  const content = readFileSync(fontPath);
  const resolved = resolveAsset(fontPath, content, publicDir);
  return { family, url: resolved.resolvedUrl, weight, style };
}
