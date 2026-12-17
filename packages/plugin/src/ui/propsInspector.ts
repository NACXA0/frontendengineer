/**
 * Props inspector for annotated main components.
 *
 * Renders the editable-props panel for a selected annotated main component.
 * Edits flow through the same sync pathway messages the rest of the plugin
 * uses (see `propsInspectorCommit` and the `box.patch` / `library.override`
 * patterns in messageRouter.ts), and persist back to Penpot pluginData via
 * `adapter/pluginData.ts`.
 *
 * shell.ts calls `propsInspectorHtml(annotation, registryEmpty)` and inserts
 * the result into the right inspector. The panel is additive
 * (`data-testid="fe-props-inspector"`).
 */
import {
  type ComponentAnnotation,
  type EditablePropDef,
  type SlotBinding,
  validateEditableProp,
} from "frontendengineer-core";
import {
  canWritePluginData,
  isMainComponentShape,
  writeAnnotationToShape,
  type PluginDataShape,
} from "../adapter/pluginData.js";

/** HTML-attr-safe escape (matches shell convention). */
function escapeAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * shell.ts-facing renderer.
 * @param ann  annotation on the selected main component, or null
 * @param registryEmpty  true when the registry has no annotations yet
 *   (drives the "登记第一个组件" empty-state copy)
 */
export function propsInspectorHtml(
  ann: ComponentAnnotation | null,
  registryEmpty: boolean,
): string {
  if (registryEmpty) {
    return `<section data-testid="fe-props-inspector" class="fe-props-inspector" data-state="empty-registry">
  <p data-testid="fe-registry-empty">登记第一个组件</p>
  <p class="fe-muted">在画布上选中一个主组件，从「登记」面板开始建立设计 → 代码绑定。</p>
</section>`;
  }
  if (!ann) {
    return `<section data-testid="fe-props-inspector" class="fe-props-inspector" data-state="no-annotation">
  <p data-i18n="annotate_first">先标注一个组件</p>
  <p class="fe-muted">实例继承自主组件，或当前选中未标注。</p>
</section>`;
  }

  const fields = ann.editableProps.map((p) => propField(p)).join("");
  const slots = ann.slots.map((s) => slotField(s)).join("");
  const locked = ann.lockedPaths
    .map((p) => `<code class="fe-props-locked">${escapeAttr(p)}</code>`)
    .join("");
  return `<section data-testid="fe-props-inspector" class="fe-props-inspector" data-state="annotated" data-main-id="${escapeAttr(ann.componentId)}" data-code-target="${escapeAttr(ann.codeTarget.path + "#" + ann.codeTarget.exportName)}">
  <header class="fe-props-head">
    <span class="fe-props-ico" data-lucide="Settings" aria-hidden="true"></span>
    <span class="fe-props-title">Props · ${escapeAttr(ann.codeTarget.exportName)}</span>
    <code class="fe-props-target">${escapeAttr(ann.codeTarget.path)}</code>
  </header>
  <form data-testid="fe-props-form" data-sync-origin="penpot" data-sync-channel="fe-sync">${fields}</form>
  ${slots ? `<details class="fe-props-slots" open><summary>槽位 Slots</summary><div data-testid="fe-props-slots">${slots}</div></details>` : ""}
  ${locked ? `<details class="fe-props-locked-paths"><summary>锁定路径 Locked</summary><div class="fe-props-locked-list" data-testid="fe-props-locked">${locked}</div></details>` : ""}
  <p class="fe-muted">变更经 fe-sync 通路同步，并写入 pluginData。仅 CLI 写盘。</p>
</section>`;
}

function propField(p: EditablePropDef): string {
  const name = escapeAttr(p.name);
  const testId = `prop-${name}`;
  if (p.type === "enum" && p.enumValues) {
    const opts = p.enumValues
      .map(
        (v) =>
          `<option value="${escapeAttr(v)}" ${p.value === v ? "selected" : ""}>${escapeAttr(v)}</option>`,
      )
      .join("");
    return `<label class="fe-props-field">${name}<select name="${name}" data-prop="${name}" data-prop-type="enum" data-testid="${testId}">${opts}</select></label>`;
  }
  if (p.type === "boolean") {
    return `<label class="fe-props-field fe-props-field--bool"><input type="checkbox" name="${name}" data-prop="${name}" data-prop-type="boolean" data-testid="${testId}" ${p.value ? "checked" : ""}/> ${name}</label>`;
  }
  if (p.type === "number") {
    return `<label class="fe-props-field">${name}<input type="number" name="${name}" data-prop="${name}" data-prop-type="number" data-testid="${testId}" value="${escapeAttr(String(p.value ?? 0))}"/></label>`;
  }
  return `<label class="fe-props-field">${name}<input type="text" name="${name}" data-prop="${name}" data-prop-type="string" data-testid="${testId}" value="${escapeAttr(String(p.value ?? ""))}"/></label>`;
}

function slotField(s: SlotBinding): string {
  const name = escapeAttr(s.name);
  return `<div class="fe-props-slot" data-testid="fe-props-slot-${name}" data-slot-name="${name}">
    <code>slot:${name}</code>
    <input type="text" data-slot="${name}" data-slot-field="shapeId" value="${escapeAttr(s.shapeId ?? "")}" placeholder="shapeId" />
    <input type="text" data-slot="${name}" data-slot-field="text" value="${escapeAttr(s.text ?? "")}" placeholder="text" />
  </div>`;
}

/**
 * Build the sync message payload after a blur/change. This is the same
 * pathway messages the rest of the plugin UI emits (`box.patch` /
 * `library.override`); the messageRouter handles the actual write-back.
 */
export function propsInspectorCommit(
  shapeId: string,
  prop: string,
  value: unknown,
  version: number,
  token: string,
): {
  channel: string;
  token: string;
  origin: "penpot" | "editor";
  shapeId: string;
  field: string;
  value: unknown;
  version: number;
  timestamp: string;
} {
  return {
    channel: "fe-sync",
    token,
    origin: "penpot",
    shapeId,
    field: `editableProps.${prop}`,
    value,
    version,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Apply an editable-prop edit and persist the annotation back to the
 * shape's pluginData via `adapter/pluginData.ts`. Returns the updated
 * annotation so the caller can re-render. Used by messageRouter when it
 * receives a `props.commit` message.
 */
export function applyPropEdit(
  shape: PluginDataShape | null,
  annotation: ComponentAnnotation,
  propName: string,
  nextValue: string | number | boolean,
): {
  ok: boolean;
  annotation: ComponentAnnotation;
  reason?: string;
} {
  const def = annotation.editableProps.find((p) => p.name === propName);
  if (!def) return { ok: false, annotation, reason: "unknown prop" };
  const validated = validateEditableProp(def, nextValue);
  if (!validated.ok) return { ok: false, annotation, reason: validated.reason };
  const updated: ComponentAnnotation = {
    ...annotation,
    editableProps: annotation.editableProps.map((p) =>
      p.name === propName ? { ...p, value: validated.value } : p,
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: "editor",
    fieldVersions: {
      ...annotation.fieldVersions,
      [`editableProps.${propName}`]:
        (annotation.fieldVersions?.[`editableProps.${propName}`] ?? 0) + 1,
    },
  };
  if (!shape || !canWritePluginData(shape)) {
    return { ok: false, annotation: updated, reason: "shape has no pluginData writer" };
  }
  const written = writeAnnotationToShape(shape, updated);
  if (!written.ok) return { ok: false, annotation: updated, reason: written.reason };
  return { ok: true, annotation: updated };
}

/** Apply a slot edit (shapeId / text). */
export function applySlotEdit(
  shape: PluginDataShape | null,
  annotation: ComponentAnnotation,
  slotName: string,
  patch: Partial<SlotBinding>,
): { ok: boolean; annotation: ComponentAnnotation; reason?: string } {
  if (!annotation.slots.some((s) => s.name === slotName)) {
    return { ok: false, annotation, reason: "unknown slot" };
  }
  const updated: ComponentAnnotation = {
    ...annotation,
    slots: annotation.slots.map((s) => (s.name === slotName ? { ...s, ...patch } : s)),
    updatedAt: new Date().toISOString(),
    updatedBy: "editor",
    fieldVersions: {
      ...annotation.fieldVersions,
      [`slots.${slotName}`]: (annotation.fieldVersions?.[`slots.${slotName}`] ?? 0) + 1,
    },
  };
  if (!shape || !canWritePluginData(shape)) {
    return { ok: false, annotation: updated, reason: "shape has no pluginData writer" };
  }
  const written = writeAnnotationToShape(shape, updated);
  if (!written.ok) return { ok: false, annotation: updated, reason: written.reason };
  return { ok: true, annotation: updated };
}

/** Whether the shape can host an annotation write. */
export function canAnnotate(shape: PluginDataShape | null): boolean {
  return !!shape && isMainComponentShape(shape) && canWritePluginData(shape);
}
