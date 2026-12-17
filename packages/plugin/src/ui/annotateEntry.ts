/**
 * Annotate-entry panel — turns unannotated nodes into annotated main
 * components from the editor/shell. Empty registry copy reads "登记第一个组件".
 *
 * Edits flow through the same sync pathway as `propsInspector.ts`
 * (writes via `adapter/pluginData.ts`), and the panel emits the
 * `box.patch` / `library.override`-style messages the messageRouter
 * already handles.
 */
import {
  createAnnotation,
  type ComponentAnnotation,
  type SlotBinding,
  type EditablePropDef,
} from "frontendengineer-core";
import {
  canWritePluginData,
  isMainComponentShape,
  type PluginDataShape,
  writeAnnotationToShape,
} from "../adapter/pluginData.js";
import { escape, loc, type Locale } from "./shellInternal.js";

export interface AnnotateEntryModel {
  /** Currently selected shape, if any. */
  shape: PluginDataShape | null;
  /** Whether this would be the first annotation in the registry. */
  isEmptyRegistry: boolean;
  /** Default code target derived from selection / config. */
  defaultCodeTarget: { path: string; exportName: string };
  /** Existing annotation on the shape, if any (so we know edit vs create). */
  existing: ComponentAnnotation | null;
  /** Locale for chrome labels. */
  locale: Locale;
  /** Hint shown after a write attempt. */
  hint: string;
}

export function renderAnnotateEntry(model: AnnotateEntryModel): string {
  const locale = model.locale;
  const shape = model.shape;
  const isMain = shape ? isMainComponentShape(shape) : false;
  const canWrite = shape ? canWritePluginData(shape) : false;
  const empty = model.isEmptyRegistry;
  const title = empty
    ? loc("登记第一个组件", "Register your first component", locale)
    : loc("登记组件", "Register Component", locale);
  const head = `<section class="fe-annotate" data-testid="panel-annotate-entry" data-empty-registry="${empty ? "true" : "false"}" data-is-main="${isMain ? "true" : "false"}" data-can-write="${canWrite ? "true" : "false"}">
  <header class="fe-annotate-head">
    <span class="fe-annotate-ico" data-lucide="BookmarkPlus" aria-hidden="true"></span>
    <h2>${escape(title)}</h2>
  </header>`;
  if (!shape) {
    return `${head}
    <p class="empty">${loc("未选中形状。在画布或大纲上选中一个主组件。", "No shape selected. Pick a main component from canvas or outline.", locale)}</p>
  </section>`;
  }
  if (!isMain) {
    return `${head}
    <p class="empty">${loc("实例不能登记。请在主组件上登记。", "Instances cannot be registered. Register on the main component.", locale)}</p>
  </section>`;
  }
  const existing = model.existing;
  const actionLabel = existing
    ? loc("更新标注", "Update annotation", locale)
    : loc("登记", "Register", locale);
  const path = existing?.codeTarget.path ?? model.defaultCodeTarget.path;
  const exportName =
    existing?.codeTarget.exportName ?? model.defaultCodeTarget.exportName;
  const slotsHint = loc(
    "子形状名前缀 slot: 自动绑为槽位",
    "Child shapes named slot: bind automatically as slots",
    locale,
  );
  const propsHint = loc(
    "可编辑参数会出现在属性检查器",
    "Editable props appear in the Props Inspector",
    locale,
  );
  const lockedHint = loc(
    "锁定路径在导出时受保护，不参与 override",
    "Locked paths are protected at export and excluded from override",
    locale,
  );
  const slotsRows = (existing?.slots ?? [])
    .map((s: SlotBinding) => {
      const n = escape(s.name);
      return `<div class="fe-annotate-slot-row" data-testid="annotate-slot-${n}">
        <code>slot:${n}</code>
        <span>${escape(s.shapeId ?? "")}</span>
      </div>`;
    })
    .join("");
  const propsRows = (existing?.editableProps ?? [])
    .map((p: EditablePropDef) => {
      const n = escape(p.name);
      return `<div class="fe-annotate-prop-row" data-testid="annotate-prop-${n}">
        <code>${n}</code>
        <span>${escape(p.type)}</span>
      </div>`;
    })
    .join("");
  const lockedChips = (existing?.lockedPaths ?? [])
    .map((p) => `<code class="fe-annotate-locked">${escape(p)}</code>`)
    .join("");
  const hint = model.hint
    ? `<p class="fe-annotate-hint" data-testid="annotate-hint">${escape(model.hint)}</p>`
    : "";
  return `${head}
  <form class="fe-annotate-form" data-testid="annotate-form">
    <input type="hidden" name="shapeId" value="${escape(shape.id)}" />
    <label class="fe-annotate-row">
      <span>${loc("代码路径", "Code Path", locale)}</span>
      <input type="text" name="codeTargetPath" value="${escape(path)}" placeholder="src/components/Button.tsx" data-testid="annotate-path" />
    </label>
    <label class="fe-annotate-row">
      <span>${loc("导出名", "Export Name", locale)}</span>
      <input type="text" name="codeTargetExportName" value="${escape(exportName)}" placeholder="Button" data-testid="annotate-export" />
    </label>
    <div class="fe-annotate-sec">
      <h3>${loc("槽位", "Slots", locale)}</h3>
      <p class="fe-hint">${escape(slotsHint)}</p>
      <div class="fe-annotate-slot-list" data-testid="annotate-slot-list">${slotsRows || `<p class="empty">${loc("无槽位", "No slots", locale)}</p>`}</div>
    </div>
    <div class="fe-annotate-sec">
      <h3>${loc("可编辑参数", "Editable Props", locale)}</h3>
      <p class="fe-hint">${escape(propsHint)}</p>
      <div class="fe-annotate-prop-list" data-testid="annotate-prop-list">${propsRows || `<p class="empty">${loc("无参数", "No props", locale)}</p>`}</div>
    </div>
    <div class="fe-annotate-sec">
      <h3>${loc("锁定路径", "Locked Paths", locale)}</h3>
      <p class="fe-hint">${escape(lockedHint)}</p>
      <div class="fe-annotate-locked-list" data-testid="annotate-locked-list">${lockedChips || `<p class="empty">${loc("无锁定", "None locked", locale)}</p>`}</div>
    </div>
    <div class="fe-annotate-actions">
      <button type="button" class="fe-primary" data-testid="annotate-submit" ${canWrite ? "" : "disabled"}>${escape(actionLabel)}</button>
      ${existing ? `<button type="button" class="fe-secondary" data-testid="annotate-clear">${loc("移除标注", "Remove annotation", locale)}</button>` : ""}
    </div>
    ${!canWrite ? `<p class="fe-warn" data-testid="annotate-warn">${loc("该形状不支持 pluginData 写入。仅本机可写。", "This shape has no pluginData writer. Local-write only.", locale)}</p>` : ""}
    ${hint}
  </form>
</section>`;
}

/** Build a fresh annotation from form-like input (used by messageRouter). */
export function buildAnnotationFromForm(
  shape: PluginDataShape,
  input: { codeTargetPath: string; codeTargetExportName: string; slots?: SlotBinding[]; editableProps?: EditablePropDef[]; lockedPaths?: string[] },
  registryVersion?: string,
): { ok: true; annotation: ComponentAnnotation } | { ok: false; reason: string } {
  const path = input.codeTargetPath?.trim();
  const exportName = input.codeTargetExportName?.trim();
  if (!path || !exportName) {
    return { ok: false, reason: "missing codeTarget" };
  }
  if (!canWritePluginData(shape)) {
    return { ok: false, reason: "shape has no pluginData writer" };
  }
  const annotation = createAnnotation({
    componentId: shape.id,
    codeTarget: { path, exportName },
    slots: input.slots ?? [],
    editableProps: input.editableProps ?? [],
    lockedPaths: input.lockedPaths ?? [],
    registryVersion,
    updatedAt: new Date().toISOString(),
    updatedBy: "editor",
  });
  return { ok: true, annotation };
}

/** Persist a fresh or updated annotation onto the shape's pluginData. */
export function commitAnnotation(
  shape: PluginDataShape,
  annotation: ComponentAnnotation,
): { ok: true } | { ok: false; reason: string } {
  return writeAnnotationToShape(shape, annotation);
}
