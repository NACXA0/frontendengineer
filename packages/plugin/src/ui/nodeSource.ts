/**
 * Build annotated read-only source for the selected node.
 * Three comment kinds: @fe immutable | @fe prop | @fe content
 */

import {
  findAdapter,
  findAdapterComponent,
  RADIX_ADAPTER,
  type AdapterManifest,
} from "./adapters.js";
import { boxToProps, type BoxNode } from "./boxEdit.js";
import { isContainerTag, isTextishTag, type HtmlTag } from "./htmlCatalog.js";

export function buildNodeSource(
  node: BoxNode,
  opts: { projectUiLibrary?: string; adapter?: AdapterManifest | null } = {},
): string {
  const props = boxToProps(node);
  const tag = props.tag as HtmlTag;
  const libId =
    props.libraryOverride && props.libraryOverride !== ""
      ? props.libraryOverride
      : opts.projectUiLibrary || "radix";
  const adapter =
    opts.adapter ?? findAdapter(libId) ?? (libId === "radix" ? RADIX_ADAPTER : undefined);
  const comp = findAdapterComponent(adapter?.id ?? libId, tag);
  const lines: string[] = [];

  lines.push("// @fe immutable 不可改：组件基础结构");
  if (adapter?.importFrom && comp) {
    lines.push(`import { ${comp.name} } from "${adapter.importFrom}";`);
    lines.push("");
    lines.push(`export function ${safeIdent(props.label || props.id)}() {`);
    lines.push(`  return (`);
    lines.push(`    <${comp.name}`);
  } else {
    lines.push(`export function ${safeIdent(props.label || props.id)}() {`);
    lines.push(`  return (`);
    lines.push(`    <${tag}`);
  }

  lines.push("      // @fe prop 可改：参数");
  if (props.className) lines.push(`      className="${escapeAttr(props.className)}"`);
  if (props.elementId) lines.push(`      id="${escapeAttr(props.elementId)}"`);
  if (props.href) lines.push(`      href="${escapeAttr(props.href)}"`);
  if (props.target) lines.push(`      target="${escapeAttr(props.target)}"`);
  if (props.src) lines.push(`      src="${escapeAttr(props.src)}"`);
  if (props.alt) lines.push(`      alt="${escapeAttr(props.alt)}"`);
  if (props.visibility === "hidden") lines.push(`      hidden`);
  if (props.color) lines.push(`      style={{ color: "${escapeAttr(props.color)}" }}`);
  if (props.width) lines.push(`      // width: ${props.width}`);
  if (props.height) lines.push(`      // height: ${props.height}`);
  if (comp) {
    for (const f of comp.fields) {
      const v = node.adapterProps?.[f.name];
      if (v != null && v !== "") {
        lines.push(`      ${f.name}={${JSON.stringify(v)}}`);
      } else if (f.type === "enum" && f.options?.[0]) {
        lines.push(`      ${f.name}="${f.options[0].value}"`);
      }
    }
  }

  const content =
    props.textContent ||
    (tag === "img" ? props.alt : "") ||
    "";
  const showContent =
    Boolean(content) &&
    (isTextishTag(tag) || tag === "img" || tag === "button" || tag === "a");

  if (tag === "img" || tag === "input") {
    lines.push(`    />`);
    if (showContent && tag === "img" && props.alt) {
      lines.push("    // @fe content 可改：填充内容");
      lines.push(`    // alt: ${props.alt}`);
    }
  } else {
    lines.push(`    >`);
    if (showContent) {
      lines.push("      // @fe content 可改：填充内容");
      lines.push(`      ${escapeText(content)}`);
    } else if (!isContainerTag(tag)) {
      /* no content block for void-like */
    }
    if (adapter?.importFrom && comp) {
      lines.push(`    </${comp.name}>`);
    } else {
      lines.push(`    </${tag}>`);
    }
  }

  lines.push(`  );`);
  lines.push(`}`);
  return lines.join("\n");
}

function safeIdent(s: string): string {
  const t = s.replace(/[^a-zA-Z0-9_]/g, "_") || "Node";
  return /^[0-9]/.test(t) ? `N_${t}` : t;
}

function escapeAttr(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function escapeText(s: string): string {
  return s.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
