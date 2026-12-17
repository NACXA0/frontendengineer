/**
 * Desktop product event bridge — import, convert, annotate, associate, register,
 * agent propose_edit, sync writes. All disk writes append the standing changeset;
 * non-contract / agent / undo share the confirm gate. MCP has no separate write path.
 */
import { diffAnnotationStores, type AnnotationLite } from "./annotationDiff.js";
import { codeTargetForComponent, shouldSkipConvert } from "./codeTarget.js";
import { jumpRangeForShape } from "./sourceMapDesktop.js";
import { useDesktopStore } from "./store.js";

const ASSOCIATED_KEY = "fe-associated-ids";

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}`;
}

function readAssociated(): Set<string> {
  try {
    const raw = sessionStorage.getItem(ASSOCIATED_KEY);
    if (!raw) return new Set(useDesktopStore.getState().associatedIds);
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set(useDesktopStore.getState().associatedIds);
  }
}

function writeAssociated(ids: Set<string>) {
  const list = [...ids];
  useDesktopStore.setState({ associatedIds: list });
  try {
    sessionStorage.setItem(ASSOCIATED_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function installProductBridge(): () => void {
  const store = useDesktopStore;

  const onImportDesign = () => {
    const selected = store.getState().selectedDom;
    if (!selected) {
      store.getState().enqueueConfirm({
        id: uid("imp"),
        summary: "Select a shape, then Import from design",
        payload: { kind: "import-design" },
      });
      return;
    }
    const ids = readAssociated();
    ids.add(selected.domId);
    writeAssociated(ids);
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "import",
      summary: `Import design selection ${selected.domId}`,
      paths: ["annotations.json"],
      at: Date.now(),
    });
    window.dispatchEvent(
      new CustomEvent("fe-annotate-backup", {
        detail: { shapeId: selected.domId, action: "import-design" },
      }),
    );
  };

  const onImportComponent = () => {
    const path = "src/components/ui/button.tsx";
    const selected = store.getState().selectedDom;
    if (selected) {
      const ids = readAssociated();
      ids.add(selected.domId);
      writeAssociated(ids);
    }
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "associate",
      summary: `Associate repo component ${path}`,
      paths: [path, "annotations.json"],
      at: Date.now(),
    });
    store.getState().jumpToCode(path, 1, 12);
  };

  const onAnnotate = (e: Event) => {
    const detail = (e as CustomEvent<{ shapeId: string }>).detail;
    if (!detail?.shapeId) return;
    if (!store.getState().pluginDataProbeOk) return;
    const target = codeTargetForComponent(
      detail.shapeId === "btn-main" ? "Button" : detail.shapeId,
    );
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "annotate",
      summary: `Annotate ${detail.shapeId} → ${target.file}`,
      paths: [target.file, "annotations.json"],
      at: Date.now(),
    });
    const list = store.getState().registeredComponents;
    if (!list.some((c) => c.id === target.exportName)) {
      store.getState().setRegisteredComponents([
        ...list,
        { id: target.exportName, name: target.exportName, codePath: `${target.path}#${target.exportName}` },
      ]);
    }
    window.dispatchEvent(
      new CustomEvent("fe-annotate-backup", {
        detail: { shapeId: detail.shapeId, action: "annotate", codeTarget: target },
      }),
    );
    // Backup mismatch dialog only when a real compare is requested (fe-backup-check),
    // never auto-pop on annotate / component click.
  };

  const onAssociate = (e: Event) => {
    const detail = (e as CustomEvent<{ shapeId: string; codePath?: string }>).detail;
    if (!detail?.shapeId) return;
    const ids = readAssociated();
    ids.add(detail.shapeId);
    writeAssociated(ids);
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "associate",
      summary: `Associate ${detail.shapeId}`,
      paths: ["annotations.json", detail.codePath ?? "src/components/SampleBoard.tsx"],
      at: Date.now(),
    });
    window.dispatchEvent(
      new CustomEvent("fe-annotate-backup", {
        detail: { shapeId: detail.shapeId, action: "associate" },
      }),
    );
  };

  const onRegister = (e: Event) => {
    const detail = (e as CustomEvent<{ shapeId: string; name?: string }>).detail;
    if (!detail?.shapeId) return;
    if (!store.getState().pluginDataProbeOk) return;
    const name = detail.name ?? detail.shapeId;
    const target = codeTargetForComponent(name);
    const list = store.getState().registeredComponents;
    if (!list.some((c) => c.id === name)) {
      store.getState().setRegisteredComponents([
        ...list,
        { id: name, name, codePath: `${target.path}#${name}` },
      ]);
    }
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "register",
      summary: `Register ${name}`,
      paths: [target.file, "annotations.json"],
      at: Date.now(),
    });
    window.dispatchEvent(
      new CustomEvent("fe-annotate-backup", {
        detail: { shapeId: detail.shapeId, action: "register", codeTarget: target },
      }),
    );
  };

  const onConvert = (e: Event) => {
    const detail = (e as CustomEvent<{ shapeId: string; ambiguous?: boolean }>).detail;
    if (!detail?.shapeId) return;
    const associated = readAssociated();
    if (shouldSkipConvert(associated, detail.shapeId)) {
      store.getState().appendChangeset({
        id: uid("cs"),
        kind: "export",
        summary: `Skip convert (already associated) ${detail.shapeId}`,
        paths: [],
        at: Date.now(),
      });
      return;
    }
    if (detail.ambiguous) {
      store.getState().setTemplatePicker({
        shapeId: detail.shapeId,
        open: true,
      });
      return;
    }
    const target = codeTargetForComponent(
      detail.shapeId === "btn-main" ? "Button" : detail.shapeId.replace(/^./, (c) => c.toUpperCase()),
    );
    associated.add(detail.shapeId);
    writeAssociated(associated);
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "export",
      summary: `Convert ${detail.shapeId} → ${target.file}`,
      paths: [target.file, "annotations.json"],
      at: Date.now(),
    });
    store.getState().jumpToCode(target.file, 1, 20);
  };

  const onTemplatePick = (e: Event) => {
    const detail = (e as CustomEvent<{ shapeId: string; choice: "carousel" | "error-stack" | "keep-as-is" }>).detail;
    if (!detail) return;
    store.getState().setTemplatePicker(null);
    const associated = readAssociated();
    associated.add(detail.shapeId);
    writeAssociated(associated);
    const target = codeTargetForComponent(detail.shapeId);
    const note =
      detail.choice === "keep-as-is"
        ? "absolute container (keep-as-is)"
        : detail.choice === "carousel"
          ? "carousel"
          : "error-stack";
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "export",
      summary: `Template ${note} for ${detail.shapeId} → ${target.file}`,
      paths: [target.file, "annotations.json"],
      at: Date.now(),
    });
  };

  const onSyncWrite = (e: Event) => {
    const detail = (e as CustomEvent).detail as {
      shapeId: string;
      field: string;
      nextValue: unknown;
      origin: string;
      contractField: boolean;
    };
    if (!detail) return;
    if (!detail.contractField) {
      store.getState().enqueueConfirm({
        id: uid("gate"),
        summary: `Non-contract write ${detail.field} on ${detail.shapeId}`,
        payload: detail,
      });
      return;
    }
    // Phase-1 silent path: pluginData editableProps + slot text only.
    window.dispatchEvent(
      new CustomEvent("fe-plugin-write", {
        detail: { ...detail, channel: "fe-sync" },
      }),
    );
  };

  const onConfirmAccept = (e: Event) => {
    const item = (e as CustomEvent).detail as { payload: unknown };
    window.dispatchEvent(
      new CustomEvent("fe-plugin-write", {
        detail: { ...(item?.payload as object), via: "confirm-gate" },
      }),
    );
    store.getState().appendChangeset({
      id: uid("cs"),
      kind: "agent",
      summary: "Confirm-gate write accepted",
      paths: ["annotations.json"],
      at: Date.now(),
    });
  };

  const onAgentPropose = (e: Event) => {
    const detail = (e as CustomEvent<{ summary: string; payload: unknown }>).detail;
    store.getState().enqueueConfirm({
      id: uid("agent"),
      summary: detail?.summary ?? "Agent propose_edit",
      payload: detail?.payload ?? detail,
    });
  };

  const onBackupCheck = () => {
    // Demo mismatch: backup older, pluginData newer — user must pick; never auto-overwrite cloud.
    const backupAnn: AnnotationLite = {
      schemaVersion: 1,
      componentId: "Button",
      codeTarget: { path: "src/components/ui/button", exportName: "Button" },
      slots: [{ name: "label", text: "Continue" }],
      editableProps: [{ name: "variant", type: "enum", value: "outline" }],
      lockedPaths: ["root.className"],
      fieldVersions: { variant: 1 },
      updatedAt: "2020-01-01T00:00:00.000Z",
    };
    const liveAnn: AnnotationLite = {
      ...backupAnn,
      editableProps: [{ name: "variant", type: "enum", value: "solid" }],
      fieldVersions: { variant: 3 },
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const mismatches = diffAnnotationStores(
      {
        schemaVersion: 1,
        exportedAt: "2020-01-01T00:00:00.000Z",
        annotations: { "btn-main": backupAnn },
      },
      { "btn-main": liveAnn },
    );
    if (mismatches.length) {
      store.getState().setBackupMismatches(mismatches);
    }
  };

  const onJumpShape = (e: Event) => {
    const shapeId = (e as CustomEvent<{ shapeId: string }>).detail?.shapeId;
    if (!shapeId) return;
    const range = jumpRangeForShape(shapeId);
    if (range) store.getState().jumpToCode(range.path, range.startLine, range.endLine);
  };

  const onSelectionEcho = (e: Event) => {
    const detail = (e as CustomEvent<{ origin: string }>).detail;
    // Echo suppression: ignore selectionChange we originated.
    if (detail?.origin === "editor") return;
  };

  window.addEventListener("fe-import-design", onImportDesign);
  window.addEventListener("fe-import-component", onImportComponent);
  window.addEventListener("fe-annotate-shape", onAnnotate);
  window.addEventListener("fe-associate-shape", onAssociate);
  window.addEventListener("fe-register-shape", onRegister);
  window.addEventListener("fe-convert-node", onConvert);
  window.addEventListener("fe-template-pick", onTemplatePick);
  window.addEventListener("fe-sync-write", onSyncWrite);
  window.addEventListener("fe-confirm-accept", onConfirmAccept);
  window.addEventListener("fe-agent-propose-edit", onAgentPropose);
  window.addEventListener("fe-backup-check", onBackupCheck);
  window.addEventListener("fe-jump-shape", onJumpShape);
  window.addEventListener("fe-selection-sync", onSelectionEcho);

  // Debounced focus pull (300ms).
  let pullTimer: ReturnType<typeof setTimeout> | null = null;
  const onFocus = () => {
    if (pullTimer) clearTimeout(pullTimer);
    pullTimer = setTimeout(() => {
      store.getState().markPulled();
      window.dispatchEvent(new CustomEvent("fe-focus-pull"));
    }, 300);
  };
  window.addEventListener("focus", onFocus);

  // Seed associated from registered sample.
  writeAssociated(new Set(["btn-main", ...store.getState().associatedIds]));

  return () => {
    window.removeEventListener("fe-import-design", onImportDesign);
    window.removeEventListener("fe-import-component", onImportComponent);
    window.removeEventListener("fe-annotate-shape", onAnnotate);
    window.removeEventListener("fe-associate-shape", onAssociate);
    window.removeEventListener("fe-register-shape", onRegister);
    window.removeEventListener("fe-convert-node", onConvert);
    window.removeEventListener("fe-template-pick", onTemplatePick);
    window.removeEventListener("fe-sync-write", onSyncWrite);
    window.removeEventListener("fe-confirm-accept", onConfirmAccept);
    window.removeEventListener("fe-agent-propose-edit", onAgentPropose);
    window.removeEventListener("fe-backup-check", onBackupCheck);
    window.removeEventListener("fe-jump-shape", onJumpShape);
    window.removeEventListener("fe-selection-sync", onSelectionEcho);
    window.removeEventListener("focus", onFocus);
    if (pullTimer) clearTimeout(pullTimer);
  };
}
