/**
 * Three-zone props on the existing selection overlay — not a new column.
 * Phase-1: editableProps + slot text blur → pluginData / slot write.
 * Layout canvas props are phase-2 (confirm).
 */
import { useDesktopStore } from "../../seams/desktop/store.js";
import { useI18n } from "../../i18n/index.js";
import { codeTargetForComponent, shouldSkipConvert } from "../../seams/desktop/codeTarget.js";
import { jumpRangeForShape } from "../../seams/desktop/sourceMapDesktop.js";

export function SelectionZoneCard() {
  const { t } = useI18n();
  const zones = useDesktopStore((s) => s.selectionZones);
  const selectedDom = useDesktopStore((s) => s.selectedDom);
  const probeOk = useDesktopStore((s) => s.pluginDataProbeOk);
  const connection = useDesktopStore((s) => s.connection);
  const pushUndoSync = useDesktopStore((s) => s.pushUndoSync);
  const enqueuePendingWrite = useDesktopStore((s) => s.enqueuePendingWrite);
  const enqueueConfirm = useDesktopStore((s) => s.enqueueConfirm);
  const jumpToCode = useDesktopStore((s) => s.jumpToCode);
  const registered = useDesktopStore((s) => s.registeredComponents);
  const appendChangeset = useDesktopStore((s) => s.appendChangeset);
  const associatedIds = useDesktopStore((s) => s.associatedIds);

  if (!selectedDom) return null;

  const readonly = zones?.readonly ?? false;
  const reason = zones?.readonlyReason;

  const commitContract = (field: string, previousValue: unknown, nextValue: unknown) => {
    const entry = {
      id: `u-${Date.now()}`,
      origin: "editor" as const,
      pushed: connection !== "plugin-closed",
      shapeId: selectedDom.domId,
      field,
      previousValue,
      nextValue,
      contractField: true,
    };
    pushUndoSync(entry);
    if (connection === "plugin-closed") {
      enqueuePendingWrite(entry);
      return;
    }
    if (!probeOk) {
      enqueueConfirm({
        id: entry.id,
        summary: t("probe.blocked"),
        payload: entry,
      });
      return;
    }
    window.dispatchEvent(new CustomEvent("fe-sync-write", { detail: entry }));
  };

  const jump = () => {
    const range = jumpRangeForShape(selectedDom.domId);
    if (range) {
      jumpToCode(range.path, range.startLine, range.endLine);
      return;
    }
    const hit = registered.find(
      (c) =>
        selectedDom.domId.includes(c.id.toLowerCase()) ||
        c.name.toLowerCase() === selectedDom.tagName,
    );
    const path = hit?.codePath.split("#")[0] ?? "src/components/SampleBoard.tsx";
    const file = path.endsWith(".tsx") ? path : `${path}.tsx`;
    jumpToCode(file, 1, 12);
  };

  return (
    <div className="ds-zone-card" data-testid="selection-zone-card">
      <div className="ds-zone-head">
        <strong>
          &lt;{selectedDom.tagName}&gt; · {selectedDom.domId}
        </strong>
        {readonly ? (
          <span className="ds-zone-readonly">
            {reason === "map-instance"
              ? t("zone.mapInstance")
              : reason === "unannotated"
                ? t("zone.unannotated")
                : t("zone.editOnMain")}
          </span>
        ) : null}
      </div>

      {!zones || zones.readonlyReason === "unannotated" ? (
        <div className="ds-zone-empty">
          <p>{t("zone.annotateFirst")}</p>
          <button
            type="button"
            className="ds-btn"
            disabled={!probeOk}
            title={!probeOk ? t("probe.blocked") : undefined}
            data-testid="zone-annotate"
            onClick={() => {
              if (!probeOk) return;
              window.dispatchEvent(
                new CustomEvent("fe-annotate-shape", { detail: { shapeId: selectedDom.domId } }),
              );
            }}
          >
            {t("zone.annotate")}
          </button>
          <button
            type="button"
            className="ds-btn ghost"
            disabled={!probeOk}
            data-testid="zone-register"
            onClick={() => {
              if (!probeOk) return;
              window.dispatchEvent(
                new CustomEvent("fe-register-shape", {
                  detail: { shapeId: selectedDom.domId, name: selectedDom.tagName },
                }),
              );
            }}
          >
            {t("zone.register")}
          </button>
        </div>
      ) : (
        <>
          <div className="ds-zone-section">
            <div className="ds-section-label">{t("zone.editable")}</div>
            {(zones.editableProps ?? []).map((p) => (
              <label key={p.name} className="ds-zone-row">
                <span>{p.name}</span>
                <input
                  className="ds-input"
                  defaultValue={String(p.value ?? "")}
                  disabled={readonly}
                  data-testid={`zone-prop-${p.name}`}
                  onBlur={(e) => {
                    if (e.target.value === String(p.value ?? "")) return;
                    commitContract(`prop:${p.name}`, p.value, e.target.value);
                  }}
                />
              </label>
            ))}
          </div>
          <div className="ds-zone-section">
            <div className="ds-section-label">{t("zone.slots")}</div>
            {(zones.slots ?? []).map((s) => (
              <label key={s.name} className="ds-zone-row">
                <span>slot:{s.name}</span>
                <input
                  className="ds-input"
                  defaultValue={s.text}
                  disabled={readonly}
                  data-testid={`zone-slot-${s.name}`}
                  onBlur={(e) => {
                    if (e.target.value === s.text) return;
                    commitContract(`slot:${s.name}`, s.text, e.target.value);
                  }}
                />
              </label>
            ))}
          </div>
          <div className="ds-zone-section">
            <div className="ds-section-label">{t("zone.locked")}</div>
            {(zones.lockedPaths ?? []).length === 0 ? (
              <p className="ds-artifacts-empty">{t("zone.locked.empty")}</p>
            ) : (
              <ul className="ds-zone-locked">
                {zones.lockedPaths.map((path) => (
                  <li key={path}>
                    <code>{path}</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="ds-zone-section">
            <div className="ds-section-label">{t("zone.layout")}</div>
            <p className="ds-artifacts-empty">{t("zone.layout.phase2")}</p>
            {["display", "direction", "gap"].map((field) => (
              <label key={field} className="ds-zone-row">
                <span>{field}</span>
                <input
                  className="ds-input"
                  defaultValue={zones.layout?.[field] ?? ""}
                  data-testid={`zone-layout-${field}`}
                  onBlur={(e) => {
                    if (!e.target.value) return;
                    enqueueConfirm({
                      id: `layout-${field}-${Date.now()}`,
                      summary: t("zone.layout.confirm", { field }),
                      payload: {
                        shapeId: selectedDom.domId,
                        field: `layout:${field}`,
                        nextValue: e.target.value,
                        contractField: false,
                        origin: "editor",
                      },
                    });
                  }}
                />
              </label>
            ))}
          </div>
        </>
      )}

      <div className="ds-zone-actions">
        <button type="button" className="ds-btn ghost" data-testid="zone-jump-code" onClick={jump}>
          {t("zone.jumpCode")}
        </button>
        <button
          type="button"
          className="ds-btn ghost"
          data-testid="zone-associate"
          disabled={!probeOk}
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("fe-associate-shape", {
                detail: { shapeId: selectedDom.domId },
              }),
            );
          }}
        >
          {t("zone.associate")}
        </button>
        <button
          type="button"
          className="ds-btn ghost"
          data-testid="zone-register-action"
          disabled={!probeOk}
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("fe-register-shape", {
                detail: { shapeId: selectedDom.domId, name: selectedDom.tagName },
              }),
            );
          }}
        >
          {t("zone.register")}
        </button>
        <button
          type="button"
          className="ds-btn ghost"
          data-testid="zone-convert"
          onClick={() => {
            const associated = new Set(associatedIds);
            if (shouldSkipConvert(associated, selectedDom.domId)) {
              appendChangeset({
                id: `cs-skip-${Date.now()}`,
                kind: "export",
                summary: `Skip convert (associated) ${selectedDom.domId}`,
                paths: [],
                at: Date.now(),
              });
              return;
            }
            const target = codeTargetForComponent(
              selectedDom.domId === "btn-main" ? "Button" : selectedDom.tagName,
            );
            const ambiguous =
              selectedDom.domId.includes("overlap") || selectedDom.tagName === "section";
            window.dispatchEvent(
              new CustomEvent("fe-convert-node", {
                detail: {
                  shapeId: selectedDom.domId,
                  codeTarget: target.file,
                  ambiguous,
                },
              }),
            );
          }}
        >
          {t("zone.convert")}
        </button>
      </div>
    </div>
  );
}
