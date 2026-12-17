/**
 * Empty-state copy for the plugin shell. Covers the three empty scenarios
 * called out in the brief: no annotations, empty registry, and CLI
 * disconnected. Each empty state surfaces exactly one primary action and
 * never tells the user to "do nothing".
 */
import { escape, type Locale } from "./shellInternal.js";

export type EmptyStateId =
  | "no-annotations"
  | "empty-registry"
  | "cli-disconnected";

export interface EmptyStateModel {
  id: EmptyStateId;
  locale: Locale;
  /** Optional extra detail (e.g. shape count, file path). */
  detail?: string;
}

const COPY: Record<
  EmptyStateId,
  {
    zh: { title: string; body: string; action: string };
    en: { title: string; body: string; action: string };
    icon: string;
    testId: string;
  }
> = {
  "no-annotations": {
    zh: {
      title: "当前选中没有标注",
      body: "在画布上选中一个主组件，再从「登记」面板开始。可编辑参数与槽位会显示在属性检查器。",
      action: "去登记",
    },
    en: {
      title: "No annotation on this selection",
      body: "Pick a main component on canvas, then start from the Register panel. Editable props and slots show up in the Props Inspector.",
      action: "Go to register",
    },
    icon: "BookmarkPlus",
    testId: "empty-no-annotations",
  },
  "empty-registry": {
    zh: {
      title: "还没有标注任何组件",
      body: "登记第一个组件以建立设计 → 代码的绑定。建议从主页 Hero / Card 等可重复结构开始。",
      action: "登记第一个组件",
    },
    en: {
      title: "No components annotated yet",
      body: "Register your first component to establish the design → code binding. Start with reusable structure like a Hero / Card.",
      action: "Register your first component",
    },
    icon: "Component",
    testId: "empty-registry",
  },
  "cli-disconnected": {
    zh: {
      title: "CLI 未连接",
      body: "预览与 zip 导出仍可用；同步与写盘走 CLI，需要重新连接。粘贴令牌或运行 npx frontendengineer watch。",
      action: "重新连接",
    },
    en: {
      title: "CLI disconnected",
      body: "Preview and zip export still work. Sync and write path need CLI reconnect. Paste the token or run npx frontendengineer watch.",
      action: "Reconnect",
    },
    icon: "Unplug",
    testId: "empty-cli-disconnected",
  },
};

export function renderEmptyState(model: EmptyStateModel): string {
  const c = COPY[model.id];
  const locale = model.locale;
  const t = locale === "en" ? c.en : c.zh;
  const detail = model.detail
    ? `<p class="fe-empty-detail" data-testid="${c.testId}-detail">${escape(model.detail)}</p>`
    : "";
  return `<section class="fe-empty" data-testid="${c.testId}" data-empty-id="${model.id}">
    <span class="fe-empty-ico" data-lucide="${c.icon}" aria-hidden="true"></span>
    <h3 class="fe-empty-title">${escape(t.title)}</h3>
    <p class="fe-empty-body">${escape(t.body)}</p>
    ${detail}
    <button type="button" class="fe-primary" data-testid="${c.testId}-action" data-empty-action="${model.id}">${escape(t.action)}</button>
  </section>`;
}

/** Convenience: render all three empty states (used by fixtures / docs). */
export function renderAllEmptyStates(locale: Locale): string {
  const ids: EmptyStateId[] = ["no-annotations", "empty-registry", "cli-disconnected"];
  return `<div class="fe-empty-states" data-testid="empty-states">${ids
    .map((id) => renderEmptyState({ id, locale }))
    .join("")}</div>`;
}

/**
 * shell.ts-facing wrapper. shell.ts calls `emptyStateHtml(id, count)`
 * (the second arg is an optional change/shape count surfaced in the
 * detail line). Delegates to the richer renderer with the zh locale.
 */
export function emptyStateHtml(
  id: EmptyStateId,
  count: number,
  opts: { locale?: Locale } = {},
): string {
  const detail = count > 0 ? `${count}` : undefined;
  return renderEmptyState({ id, locale: opts.locale ?? "zh", detail });
}
