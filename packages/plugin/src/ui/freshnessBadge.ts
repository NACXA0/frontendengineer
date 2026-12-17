/**
 * Freshness badge — renders the six freshness states (synced /
 * design-changed / code-changed / pending-adjudication / orphan /
 * library-stale). The shell includes this next to the sync hint so
 * each annotated main component surfaces its drift state at a glance.
 *
 * Per the brief: "render five/six states" — we support all six here.
 * Onlook v1-final has no cloud sandbox and no live shape-change
 * subscription in this codebase (see adapter/shapeEvents.ts), so the
 * badge is recomputed on user submit / regenerate, not on a live
 * subscription.
 */
import { type FreshnessState } from "frontendengineer-core";
import { escape, loc, type Locale } from "./shellInternal.js";

export interface FreshnessBadgeModel {
  state: FreshnessState;
  /** Counts of upstream changes since last sync (drives the dot). */
  changeCount?: number;
  /** Tooltip text shown on hover (300ms). */
  note?: string;
  locale: Locale;
}

const STATE_META: Record<
  FreshnessState,
  {
    icon: string;
    zh: string;
    en: string;
    tone: "ok" | "warn" | "block" | "info";
  }
> = {
  synced: { icon: "CircleCheck", zh: "已同步", en: "Synced", tone: "ok" },
  "design-changed": {
    icon: "PenLine",
    zh: "设计已变",
    en: "Design changed",
    tone: "warn",
  },
  "code-changed": {
    icon: "FileEdit",
    zh: "代码已变",
    en: "Code changed",
    tone: "warn",
  },
  "pending-adjudication": {
    icon: "Scale",
    zh: "待裁决",
    en: "Pending adjudication",
    tone: "block",
  },
  orphan: { icon: "Unlink", zh: "孤立", en: "Orphan", tone: "info" },
  "library-stale": {
    icon: "Library",
    zh: "库版本过期",
    en: "Library stale",
    tone: "block",
  },
};

export function freshnessStateLabel(state: FreshnessState, locale: Locale): string {
  const m = STATE_META[state];
  return loc(m.zh, m.en, locale);
}

export function renderFreshnessBadge(model: FreshnessBadgeModel): string {
  const m = STATE_META[model.state];
  const locale = model.locale;
  const label = freshnessStateLabel(model.state, locale);
  const n = model.changeCount ?? 0;
  const title = model.note
    ? escape(model.note)
    : escape(
        `${label}${n > 0 ? ` · ${n} ${loc("处变化", "changes", locale)}` : ""}`,
      );
  return `<span class="fe-freshness fe-freshness--${m.tone}" data-testid="freshness-badge" data-state="${escape(model.state)}" data-change-count="${n}" title="${title}" aria-label="${escape(label)}">
    <span class="fe-freshness-dot" aria-hidden="true"></span>
    <span class="fe-freshness-ico" data-lucide="${m.icon}" aria-hidden="true"></span>
    <span class="fe-freshness-label">${escape(label)}${n > 0 ? ` <span class="fe-freshness-count">· ${n}</span>` : ""}</span>
  </span>`;
}

/** Render all six states (used by the legend in docs / fixtures). */
export function renderFreshnessLegend(locale: Locale): string {
  const states: FreshnessState[] = [
    "synced",
    "design-changed",
    "code-changed",
    "pending-adjudication",
    "orphan",
    "library-stale",
  ];
  const items = states
    .map((s) => {
      const m = STATE_META[s];
      return `<span class="fe-freshness fe-freshness--${m.tone}" data-testid="freshness-legend-${s}" data-state="${s}" title="${escape(freshnessStateLabel(s, locale))}">
        <span class="fe-freshness-dot" aria-hidden="true"></span>
        <span class="fe-freshness-ico" data-lucide="${m.icon}" aria-hidden="true"></span>
        <span class="fe-freshness-label">${escape(freshnessStateLabel(s, locale))}</span>
      </span>`;
    })
    .join("");
  return `<div class="fe-freshness-legend" data-testid="freshness-legend">${items}</div>`;
}

/**
 * shell.ts-facing wrapper. shell.ts calls
 * `freshnessBadgeHtml(state, pageId)`; we delegate to the richer renderer,
 * tagging the badge with the page id for fixture focus.
 */
export function freshnessBadgeHtml(
  state: FreshnessState,
  pageId: string,
): string {
  return `<div data-fe-page-id="${escape(pageId)}">${renderFreshnessBadge({ state, locale: "zh" })}</div>`;
}
