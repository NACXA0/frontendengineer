/**
 * Loss report view — the default post-convert view.
 *
 * Renders severity tiers (ignore / suggest-annotate / block), offers a
 * jump-to-annotate action per item, and shows the suggest-count
 * reduction as annotations land this session (baseline vs current).
 *
 * Severity badges use Lucide icons (not Onlook brand). Status messages
 * use only info / warn / block templates (see personas.ts).
 */
import {
  type LossReport,
  type LossReportItem,
  type LossSeverity,
} from "frontendengineer-core";
import { escape, loc, type Locale } from "./shellInternal.js";

export type LossReportViewMode = "default-post-convert";

export interface LossReportViewModel {
  report: LossReport;
  mode: LossReportViewMode;
  locale: Locale;
  /** True when annotations are allowed to be applied from this view. */
  canAnnotate: boolean;
  /** Currently selected loss item id, if any (for fixture focus). */
  selectedItemId: string | null;
}

const SEVERITY_ORDER: LossSeverity[] = ["block", "suggest-annotate", "ignore"];

const SEVERITY_META: Record<
  LossSeverity,
  { icon: string; zh: string; en: string; tone: "block" | "warn" | "info" }
> = {
  block: { icon: "OctagonAlert", zh: "阻断", en: "Block", tone: "block" },
  "suggest-annotate": {
    icon: "BookmarkPlus",
    zh: "建议标注",
    en: "Suggest annotate",
    tone: "warn",
  },
  ignore: { icon: "Info", zh: "忽略", en: "Ignore", tone: "info" },
};

function severityLabel(sev: LossSeverity, locale: Locale): string {
  const m = SEVERITY_META[sev];
  return loc(m.zh, m.en, locale);
}

function severityIcon(sev: LossSeverity): string {
  return SEVERITY_META[sev].icon;
}

function severityTone(sev: LossSeverity): "block" | "warn" | "info" {
  return SEVERITY_META[sev].tone;
}

/** Sort by severity (block first), then stable by id. */
function sortItems(items: LossReportItem[]): LossReportItem[] {
  return [...items].sort((a, b) => {
    const ai = SEVERITY_ORDER.indexOf(a.severity);
    const bi = SEVERITY_ORDER.indexOf(b.severity);
    if (ai !== bi) return ai - bi;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export function renderLossReportView(model: LossReportViewModel): string {
  const locale = model.locale;
  const report = model.report;
  const items = sortItems(report.items);
  const counts = SEVERITY_ORDER.map((sev) => ({
    sev,
    n: report.items.filter((i) => i.severity === sev).length,
  }));
  const reduction = report.baselineSuggestCount - report.currentSuggestCount;
  const reductionLabel =
    reduction > 0
      ? loc(
          `本会话建议项已减少 ${reduction}`,
          `Suggest items reduced by ${reduction} this session`,
          locale,
        )
      : loc(
          "尚未减少建议项",
          "No suggest items reduced yet",
          locale,
        );

  if (items.length === 0) {
    return `<section class="fe-loss" data-testid="panel-loss-report" data-mode="default-post-convert" data-empty="true">
  <header class="fe-loss-head">
    <span class="fe-loss-ico" data-lucide="CircleCheck" aria-hidden="true"></span>
    <h2>${loc("损失报告", "Loss Report", locale)}</h2>
  </header>
  <p class="empty">${loc("导出干净，无损失项。", "Clean export — no loss items.", locale)}</p>
  <p class="fe-loss-reduction" data-testid="loss-reduction">${escape(reductionLabel)}</p>
</section>`;
  }

  const tierChips = counts
    .map(
      (c) =>
        `<span class="fe-loss-tier fe-loss-tier--${severityTone(c.sev)}" data-testid="loss-tier-${c.sev}">
          <span class="fe-loss-tier-ico" data-lucide="${severityIcon(c.sev)}" aria-hidden="true"></span>
          <span class="fe-loss-tier-label">${escape(severityLabel(c.sev, locale))}</span>
          <span class="fe-loss-tier-count">${c.n}</span>
        </span>`,
    )
    .join("");

  const rows = items
    .map((it) => {
      const tone = severityTone(it.severity);
      const selected = model.selectedItemId === it.id ? " is-selected" : "";
      const canJump =
        model.canAnnotate && (it.severity === "suggest-annotate" || it.severity === "block");
      const jump = canJump
        ? `<button type="button" class="fe-secondary fe-secondary-inline" data-testid="loss-jump-${escape(it.id)}" data-loss-jump="${escape(it.id)}" data-shape-id="${escape(it.shapeId)}">${loc("去标注", "Annotate", locale)}</button>`
        : "";
      const suggested = it.suggestedComponentId
        ? `<code class="fe-loss-suggest" data-testid="loss-suggest-${escape(it.id)}">${escape(it.suggestedComponentId)}</code>`
        : "";
      return `<li class="fe-loss-row fe-loss-row--${tone}${selected}" data-testid="loss-row-${escape(it.id)}" data-severity="${escape(it.severity)}" data-shape-id="${escape(it.shapeId)}">
        <span class="fe-loss-row-ico" data-lucide="${severityIcon(it.severity)}" aria-hidden="true"></span>
        <div class="fe-loss-row-body">
          <div class="fe-loss-row-head">
            <code class="fe-loss-code">${escape(it.code)}</code>
            ${suggested}
          </div>
          <p class="fe-loss-detail">${escape(it.detail)}</p>
        </div>
        <div class="fe-loss-row-actions">${jump}</div>
      </li>`;
    })
    .join("");

  return `<section class="fe-loss" data-testid="panel-loss-report" data-mode="default-post-convert" data-empty="false">
  <header class="fe-loss-head">
    <span class="fe-loss-ico" data-lucide="TriangleAlert" aria-hidden="true"></span>
    <h2>${loc("损失报告", "Loss Report", locale)}</h2>
    <span class="fe-loss-reduction" data-testid="loss-reduction">${escape(reductionLabel)}</span>
  </header>
  <div class="fe-loss-tiers" data-testid="loss-tiers">${tierChips}</div>
  <ul class="fe-loss-list" data-testid="loss-list">${rows}</ul>
</section>`;
}

/** Apply a jump-to-annotate selection; returns the focused shapeId. */
export function lossReportJumpTarget(
  report: LossReport,
  itemId: string,
): { shapeId: string; suggestedComponentId?: string } | null {
  const item = report.items.find((i) => i.id === itemId);
  if (!item) return null;
  return {
    shapeId: item.shapeId,
    suggestedComponentId: item.suggestedComponentId,
  };
}

/**
 * shell.ts-facing wrapper. shell.ts calls `lossReportHtml(report)` with a
 * `LossReport`-shaped object; we delegate to the richer renderer with the
 * default zh locale and annotate enabled.
 */
export function lossReportHtml(
  report: LossReport,
  opts: { locale?: "zh" | "en"; canAnnotate?: boolean } = {},
): string {
  return renderLossReportView({
    report,
    mode: "default-post-convert",
    locale: opts.locale ?? "zh",
    canAnnotate: opts.canAnnotate ?? true,
    selectedItemId: null,
  });
}
