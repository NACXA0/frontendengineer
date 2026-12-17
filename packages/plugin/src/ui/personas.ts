/**
 * Personas — declares which primary surfaces designer vs engineer see,
 * the double-confirm rules for override / orphan-delete, and the
 * status-message templates (info / warn / block only — see core
 * `StatusMessage`).
 *
 * This module is the single source of truth for persona chrome rules;
 * shell.ts and messageRouter.ts consult it before rendering a panel
 * or dispatching a confirm dialog so the rules never drift between
 * the two.
 */
import { type StatusLevel, type StatusMessage } from "frontendengineer-core";
import { escape, loc, type Locale } from "./shellInternal.js";

export type PersonaId = "designer" | "engineer";

export interface PersonaSurface {
  /** Left-rail panels this persona sees by default. */
  primaryPanels: readonly string[];
  /** Right-inspector focus for this persona. */
  inspector: string;
  /** Whether the changeset panel is in primary chrome for this persona. */
  changesetPrimary: boolean;
  /** Whether the loss report is the default post-convert view. */
  lossReportDefault: boolean;
  /** Whether the embedded React editor mount is in primary chrome. */
  editorMountPrimary: boolean;
}

export const PERSONA_SURFACES: Record<PersonaId, PersonaSurface> = {
  designer: {
    primaryPanels: ["add", "pages", "components", "navigator", "assets"] as const,
    inspector: "props-inspector",
    changesetPrimary: false,
    lossReportDefault: true,
    editorMountPrimary: true,
  },
  engineer: {
    primaryPanels: ["navigator", "components", "libraries"] as const,
    inspector: "props-inspector",
    changesetPrimary: true,
    lossReportDefault: true,
    editorMountPrimary: true,
  },
};

export function isPersonaId(v: unknown): v is PersonaId {
  return v === "designer" || v === "engineer";
}

/** Default persona when no override is set. */
export const DEFAULT_PERSONA: PersonaId = "designer";

/** Confirm-level rules. Double-confirm for override / orphan delete only. */
export type ConfirmLevel = "single" | "double" | "none";

export interface ConfirmRule {
  /** Stable id fixtures can assert on. */
  id: string;
  /** Trigger category requiring confirmation. */
  category: "override" | "orphan-delete" | "remove-annotation" | "promote-instance";
  level: ConfirmLevel;
  /** Localized copy explaining what the confirm guards. */
  copy: (locale: Locale) => { title: string; body: string };
}

export const CONFIRM_RULES: Record<ConfirmRule["category"], ConfirmRule> = {
  override: {
    id: "confirm-override",
    category: "override",
    level: "double",
    copy: (locale) => ({
      title: loc("覆盖库 / override？", "Override library / override?", locale),
      body: loc(
        "覆盖后会写回主组件，影响所有实例。第二次确认才会落盘。",
        "Overriding writes back to the main component and affects all instances. The second confirm is what writes.",
        locale,
      ),
    }),
  },
  "orphan-delete": {
    id: "confirm-orphan-delete",
    category: "orphan-delete",
    level: "double",
    copy: (locale) => ({
      title: loc("删除孤立标注？", "Delete orphan annotation?", locale),
      body: loc(
        "孤立标注对应的形状已不在画布。删除后无法从注册表回捞。第二次确认才会移除。",
        "The shape backing this orphan annotation is gone from canvas. Deleting it loses registry re-binding. The second confirm is what removes.",
        locale,
      ),
    }),
  },
  "remove-annotation": {
    id: "confirm-remove-annotation",
    category: "remove-annotation",
    level: "single",
    copy: (locale) => ({
      title: loc("移除标注？", "Remove annotation?", locale),
      body: loc(
        "标注从 pluginData 移除，对应代码绑定保留在 registry 直到下次导出。",
        "Annotation is removed from pluginData. The code binding stays in registry until the next export.",
        locale,
      ),
    }),
  },
  "promote-instance": {
    id: "confirm-promote-instance",
    category: "promote-instance",
    level: "double",
    copy: (locale) => ({
      title: loc("将实例提升为主组件？", "Promote instance to main?", locale),
      body: loc(
        "提升后实例变主组件，原主组件的标注迁移过来。第二次确认才会改写画布结构。",
        "Promotion turns the instance into a main component and migrates the original main's annotation. The second confirm is what restructures canvas.",
        locale,
      ),
    }),
  },
};

export function confirmLevelFor(
  category: ConfirmRule["category"],
): ConfirmLevel {
  return CONFIRM_RULES[category].level;
}

/** Render a confirm dialog fragment (used by shell.ts as an overlay). */
export function renderConfirmDialog(
  category: ConfirmRule["category"],
  locale: Locale,
  state: ConfirmLevel extends never ? never : "single" | "double",
): string {
  const rule = CONFIRM_RULES[category];
  const copy = rule.copy(locale);
  const isDouble = rule.level === "double";
  const firstLabel = isDouble ? loc("下一步", "Next", locale) : loc("确认", "Confirm", locale);
  return `<div class="fe-confirm" data-testid="confirm-dialog" data-category="${category}" data-level="${rule.level}" data-state="${state}">
    <div class="fe-confirm-body">
      <h3 class="fe-confirm-title">${escape(copy.title)}</h3>
      <p class="fe-confirm-text">${escape(copy.body)}</p>
    </div>
    <div class="fe-confirm-actions">
      <button type="button" class="fe-secondary" data-testid="confirm-cancel" data-confirm-cancel>${loc("取消", "Cancel", locale)}</button>
      ${isDouble && state === "single"
        ? `<button type="button" class="fe-primary" data-testid="confirm-next" data-confirm-next>${escape(firstLabel)}</button>`
        : `<button type="button" class="fe-primary fe-confirm--danger" data-testid="confirm-final" data-confirm-final>${escape(firstLabel)}</button>`}
    </div>
  </div>`;
}

/** Status message templates — only info / warn / block levels are allowed. */
export interface StatusTemplates {
  /** Used when an override succeeds after double-confirm. */
  overrideApplied: StatusMessage;
  /** Used when an orphan-delete completes after double-confirm. */
  orphanDeleted: StatusMessage;
  /** Used when the changeset is queued through CLI write path. */
  changesetQueued: StatusMessage;
  /** Used when CLI is disconnected but preview/zip still works. */
  cliDisconnected: StatusMessage;
  /** Used when shape-change subscription is unavailable (v1-final default). */
  noSubscription: StatusMessage;
}

export const STATUS_TEMPLATES: StatusTemplates = {
  overrideApplied: {
    level: "info",
    info: "Override applied to main component.",
  },
  orphanDeleted: {
    level: "warn",
    info: "Orphan annotation removed from registry.",
    warn: "The backing shape is gone from canvas. Registry re-binding is no longer possible.",
  },
  changesetQueued: {
    level: "info",
    info: "Changeset queued through CLI write path.",
  },
  cliDisconnected: {
    level: "warn",
    info: "CLI disconnected — preview and zip export still work.",
    warn: "Sync and CLI write path unavailable until reconnect. Reconnect picks up registry.changed.",
  },
  noSubscription: {
    level: "info",
    info: "Pulling shapes on user submit / regenerate. No live shape-change subscription in this Penpot runtime.",
  },
};

/** Assert that a status message only uses allowed levels. */
export function assertStatusLevel(m: StatusMessage): StatusLevel {
  if (m.level !== "info" && m.level !== "warn" && m.level !== "block") {
    throw new Error(`disallowed status level: ${m.level as string}`);
  }
  return m.level;
}

/** Render a status message as a banner fragment. */
export function renderStatusBanner(m: StatusMessage): string {
  const level = assertStatusLevel(m);
  const icon =
    level === "block" ? "OctagonAlert" : level === "warn" ? "TriangleAlert" : "Info";
  return `<aside class="fe-status fe-status--${level}" data-testid="status-banner" data-level="${level}">
    <span class="fe-status-ico" data-lucide="${icon}" aria-hidden="true"></span>
    <div class="fe-status-body">
      <p class="fe-status-info">${escape(m.info)}</p>
      ${m.warn ? `<p class="fe-status-warn">${escape(m.warn)}</p>` : ""}
      ${m.block ? `<p class="fe-status-block">${escape(m.block)}</p>` : ""}
    </div>
  </aside>`;
}

/** Render the persona surface legend (used by docs / fixtures). */
export function renderPersonaLegend(locale: Locale): string {
  const rows = (Object.keys(PERSONA_SURFACES) as PersonaId[]).map((id) => {
    const s = PERSONA_SURFACES[id];
    const label = id === "designer" ? loc("设计师", "Designer", locale) : loc("工程使用者", "Engineer", locale);
    const panels = s.primaryPanels.map((p) => `<code>${escape(p)}</code>`).join("");
    return `<li class="fe-persona" data-testid="persona-${id}">
      <strong>${escape(label)}</strong>
      <div class="fe-persona-panels">${panels}</div>
      <span class="fe-persona-meta">${s.changesetPrimary ? loc("变更集主面板", "Changeset primary", locale) : loc("变更集次面板", "Changeset secondary", locale)} · ${s.editorMountPrimary ? loc("编辑器主面板", "Editor primary", locale) : loc("编辑器次面板", "Editor secondary", locale)}</span>
    </li>`;
  }).join("");
  return `<ul class="fe-persona-legend" data-testid="persona-legend">${rows}</ul>`;
}
