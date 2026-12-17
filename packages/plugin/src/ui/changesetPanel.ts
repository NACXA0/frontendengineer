/**
 * Changeset panel — shows a diff + suggested commit message for the
 * current export's file changes. Confirm to apply (writes go through
 * the CLI write path via the existing sync pathway), or copy the
 * commit message. Never auto-commits.
 *
 * Onlook v1-final: browser-native, no cloud sandbox, CLI write path
 * only. The plugin never calls git directly — it asks the CLI to
 * apply the changeset on confirm.
 */
import { escape, loc, type Locale } from "./shellInternal.js";

export interface ChangesetFile {
  path: string;
  /** "added" | "modified" | "deleted" | "renamed" | "unchanged" */
  status: "added" | "modified" | "deleted" | "renamed" | "unchanged";
  /** Optional unified diff fragment (already-escaped by caller). */
  diff?: string;
  /** Old path for renamed. */
  oldPath?: string;
}

export interface ChangesetModel {
  files: ChangesetFile[];
  /** Suggested commit message (single-line summary). */
  suggestedCommit: string;
  /** Optional body (bulleted). */
  suggestedBody?: string[];
  /** Locale for chrome labels. */
  locale: Locale;
  /** True while waiting for CLI ack on confirm. */
  pending: boolean;
  /** Last hint (e.g. "已发送给 CLI" / "已复制"). */
  hint: string;
  /** Whether copy-to-clipboard is allowed in this context. */
  canCopy: boolean;
}

function statusTone(
  status: ChangesetFile["status"],
): "info" | "warn" | "block" {
  if (status === "deleted" || status === "renamed") return "block";
  if (status === "modified") return "warn";
  return "info";
}

function statusLabel(
  status: ChangesetFile["status"],
  locale: Locale,
): string {
  switch (status) {
    case "added":
      return loc("新增", "Added", locale);
    case "modified":
      return loc("修改", "Modified", locale);
    case "deleted":
      return loc("删除", "Deleted", locale);
    case "renamed":
      return loc("重命名", "Renamed", locale);
    default:
      return loc("不变", "Unchanged", locale);
  }
}

function statusIcon(status: ChangesetFile["status"]): string {
  switch (status) {
    case "added":
      return "FilePlus2";
    case "modified":
      return "FilePen";
    case "deleted":
      return "FileX2";
    case "renamed":
      return "FileOutput";
    default:
      return "File";
  }
}

function buildSuggestedCommit(files: ChangesetFile[], locale: Locale): string {
  if (files.length === 0) return loc("chore: 空变更集", "chore: empty changeset", locale);
  const added = files.filter((f) => f.status === "added").length;
  const modified = files.filter((f) => f.status === "modified").length;
  const deleted = files.filter((f) => f.status === "deleted").length;
  const renamed = files.filter((f) => f.status === "renamed").length;
  const parts: string[] = [];
  if (added) parts.push(`+${added}`);
  if (modified) parts.push(`~${modified}`);
  if (deleted) parts.push(`-${deleted}`);
  if (renamed) parts.push(`>${renamed}`);
  const summary = parts.join(" ");
  const scope = "frontendengineer";
  return `feat(${scope}): export ${summary} files`;
}

export function renderChangesetPanel(model: ChangesetModel): string {
  const locale = model.locale;
  const files = model.files;
  const suggested = model.suggestedCommit || buildSuggestedCommit(files, locale);
  const body = (model.suggestedBody ?? []).map((l) => `  - ${l}`).join("\n");
  const commitBlock = body ? `${suggested}\n\n${body}` : suggested;

  if (files.length === 0) {
    return `<section class="fe-changeset fe-changeset--empty" data-testid="panel-changeset" data-pending="${model.pending ? "true" : "false"}">
  <header class="fe-changeset-head">
    <span class="fe-changeset-ico" data-lucide="GitCommitHorizontal" aria-hidden="true"></span>
    <h2>${loc("变更集", "Changeset", locale)}</h2>
  </header>
  <p class="empty">${loc("本次导出没有可写入的文件变更。", "No file changes to write this export.", locale)}</p>
  ${model.hint ? `<p class="fe-changeset-hint" data-testid="changeset-hint">${escape(model.hint)}</p>` : ""}
</section>`;
  }

  const fileRows = files
    .map((f) => {
      const tone = statusTone(f.status);
      const label = statusLabel(f.status, locale);
      const icon = statusIcon(f.status);
      const path = escape(f.path);
      const oldPath = f.oldPath ? escape(f.oldPath) : "";
      const diff = f.diff ?? "";
      const diffBlock = diff
        ? `<pre class="fe-changeset-diff" data-testid="changeset-diff-${path}">${diff}</pre>`
        : "";
      return `<li class="fe-changeset-file fe-changeset-file--${tone}" data-testid="changeset-file-${path}" data-status="${f.status}">
        <span class="fe-changeset-file-ico" data-lucide="${icon}" aria-hidden="true"></span>
        <span class="fe-changeset-file-status">${escape(label)}</span>
        <code class="fe-changeset-file-path">${oldPath ? `${oldPath} → ` : ""}${path}</code>
        ${diffBlock}
      </li>`;
    })
    .join("");

  return `<section class="fe-changeset" data-testid="panel-changeset" data-pending="${model.pending ? "true" : "false"}">
  <header class="fe-changeset-head">
    <span class="fe-changeset-ico" data-lucide="GitCommitHorizontal" aria-hidden="true"></span>
    <h2>${loc("变更集", "Changeset", locale)}</h2>
    <span class="fe-changeset-meta">${files.length} ${loc("个文件", "files", locale)}</span>
  </header>
  <ul class="fe-changeset-list" data-testid="changeset-list">${fileRows}</ul>
  <div class="fe-changeset-commit">
    <h3>${loc("建议提交信息", "Suggested commit", locale)}</h3>
    <pre class="fe-changeset-commit-msg" data-testid="changeset-commit-msg">${escape(commitBlock)}</pre>
  </div>
  <div class="fe-changeset-actions">
    <button type="button" class="fe-primary" data-testid="changeset-confirm" data-changeset-confirm ${model.pending ? "disabled" : ""}>${loc("确认并写入", "Confirm and write", locale)}</button>
    <button type="button" class="fe-secondary" data-testid="changeset-copy" data-changeset-copy ${model.canCopy ? "" : "disabled"}>${loc("复制提交信息", "Copy commit message", locale)}</button>
  </div>
  <p class="fe-changeset-note" data-testid="changeset-note">${loc("不会自动提交。确认后由 CLI 写盘路径落盘。", "Never auto-commits. Confirming routes through the CLI write path.", locale)}</p>
  ${model.hint ? `<p class="fe-changeset-hint" data-testid="changeset-hint">${escape(model.hint)}</p>` : ""}
</section>`;
}

/** Compose a suggested commit message from a files list. */
export function suggestCommitForFiles(files: ChangesetFile[], locale: Locale): string {
  return buildSuggestedCommit(files, locale);
}

/** Copy-only payload builder — fixtures assert against this exact string. */
export function commitMessagePayload(model: ChangesetModel, locale: Locale): string {
  const suggested = model.suggestedCommit || buildSuggestedCommit(model.files, locale);
  const body = (model.suggestedBody ?? []).map((l) => `  - ${l}`).join("\n");
  return body ? `${suggested}\n\n${body}` : suggested;
}
