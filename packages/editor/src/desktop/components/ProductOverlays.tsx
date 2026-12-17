/**
 * Changeset (standing), quality report, confirm gate, template picker, backup mismatch.
 * Shared confirm overlay for human edits, agent propose_edit, and undo.
 */
import { useDesktopStore } from "../../seams/desktop/store.js";
import { useI18n } from "../../i18n/index.js";
import { jumpRangeForShape } from "../../seams/desktop/sourceMapDesktop.js";

export function ProductOverlays() {
  return (
    <>
      <ChangesetPanel />
      <QualityReportPanel />
      <ConfirmGate />
      <PluginFlushBanner />
      <TemplatePicker />
      <BackupMismatchDialog />
    </>
  );
}

function ChangesetPanel() {
  const { t } = useI18n();
  const open = useDesktopStore((s) => s.changesetOpen);
  const setOpen = useDesktopStore((s) => s.setChangesetOpen);
  const entries = useDesktopStore((s) => s.changeset);
  const clear = useDesktopStore((s) => s.clearChangeset);

  if (!open) return null;

  return (
    <div className="ds-overlay" data-testid="changeset-panel" role="dialog">
      <div className="ds-overlay-card">
        <header className="ds-overlay-head">
          <strong>{t("changeset.title")}</strong>
          <button type="button" className="ds-btn ghost" onClick={() => setOpen(false)}>
            ×
          </button>
        </header>
        {entries.length === 0 ? (
          <p className="ds-artifacts-empty">{t("changeset.empty")}</p>
        ) : (
          <ul className="ds-changeset-list">
            {entries.map((e) => (
              <li key={e.id}>
                <span className="ds-comp-lib">{e.kind}</span> {e.summary}
                <div className="ds-comp-lib">{e.paths.join(", ")}</div>
              </li>
            ))}
          </ul>
        )}
        <footer className="ds-overlay-foot">
          <button
            type="button"
            className="ds-btn"
            data-testid="changeset-copy"
            onClick={() => {
              const body = entries.map((e) => `- ${e.summary}`).join("\n");
              void navigator.clipboard?.writeText(body);
            }}
          >
            {t("changeset.copy")}
          </button>
          <button
            type="button"
            className="ds-btn is-active"
            data-testid="changeset-confirm"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("fe-changeset-commit", { detail: { entries } }));
              clear();
            }}
          >
            {t("changeset.confirm")}
          </button>
        </footer>
      </div>
    </div>
  );
}

function QualityReportPanel() {
  const { t } = useI18n();
  const open = useDesktopStore((s) => s.qualityReportOpen);
  const setOpen = useDesktopStore((s) => s.setQualityReportOpen);
  const jumpToCode = useDesktopStore((s) => s.jumpToCode);

  if (!open) return null;

  const items = [
    {
      id: "1",
      severity: "block",
      detail: t("quality.sample.block"),
      shapeId: "plain-div",
      path: "src/components/SampleBoard.tsx",
    },
    {
      id: "2",
      severity: "suggest",
      detail: t("quality.sample.suggest"),
      shapeId: "badge-1",
      path: "src/components/ui/badge.tsx",
    },
    {
      id: "3",
      severity: "ignore",
      detail: t("quality.sample.ignore"),
      shapeId: "plain-div",
      path: "src/components/SampleBoard.tsx",
    },
  ];

  return (
    <div className="ds-overlay" data-testid="quality-report" role="dialog">
      <div className="ds-overlay-card">
        <header className="ds-overlay-head">
          <strong>{t("quality.title")}</strong>
          <button type="button" className="ds-btn ghost" onClick={() => setOpen(false)}>
            ×
          </button>
        </header>
        <ul className="ds-changeset-list">
          {items.map((it) => (
            <li key={it.id}>
              <span className="ds-comp-lib">{it.severity}</span> {it.detail}
              <button
                type="button"
                className="ds-btn ghost"
                onClick={() => {
                  const range = jumpRangeForShape(it.shapeId);
                  if (range) jumpToCode(range.path, range.startLine, range.endLine);
                  else jumpToCode(it.path, 1, 8);
                  setOpen(false);
                }}
              >
                {t("quality.goAnnotate")}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ConfirmGate() {
  const { t } = useI18n();
  const queue = useDesktopStore((s) => s.confirmQueue);
  const resolve = useDesktopStore((s) => s.resolveConfirm);
  const head = queue[0];
  if (!head) return null;

  return (
    <div className="ds-overlay ds-overlay--gate" data-testid="confirm-gate" role="alertdialog">
      <div className="ds-overlay-card">
        <header className="ds-overlay-head">
          <strong>{t("confirm.title")}</strong>
        </header>
        <p>{head.summary}</p>
        <p className="ds-artifacts-empty">{t("confirm.sharedGate")}</p>
        <footer className="ds-overlay-foot">
          <button type="button" className="ds-btn ghost" onClick={() => resolve(head.id, false)}>
            {t("confirm.skip")}
          </button>
          <button
            type="button"
            className="ds-btn"
            data-testid="confirm-design"
            onClick={() => resolve(head.id, true)}
          >
            {t("confirm.designWins")}
          </button>
          <button
            type="button"
            className="ds-btn is-active"
            data-testid="confirm-code"
            onClick={() => resolve(head.id, true)}
          >
            {t("confirm.codeWins")}
          </button>
        </footer>
      </div>
    </div>
  );
}

function PluginFlushBanner() {
  const { t } = useI18n();
  const connection = useDesktopStore((s) => s.connection);
  const pending = useDesktopStore((s) => s.pendingWrites);
  const flush = useDesktopStore((s) => s.flushPendingWrites);
  const setConnection = useDesktopStore((s) => s.setConnection);
  const enqueueConfirm = useDesktopStore((s) => s.enqueueConfirm);

  if (pending.length === 0) return null;
  // Show while plugin-closed or after reopen — flush is always explicit confirm.
  if (connection !== "plugin-closed" && connection !== "connected") return null;

  return (
    <div className="ds-flush-banner" data-testid="plugin-flush-banner">
      <span>{t("connection.flushPending", { n: pending.length })}</span>
      <button
        type="button"
        className="ds-btn"
        onClick={() => {
          setConnection("connected");
          const items = flush();
          for (const item of items) {
            enqueueConfirm({
              id: item.id,
              summary: `Flush ${item.field} on ${item.shapeId}`,
              payload: item,
            });
          }
        }}
      >
        {t("connection.flush")}
      </button>
    </div>
  );
}

function TemplatePicker() {
  const { t } = useI18n();
  const picker = useDesktopStore((s) => s.templatePicker);
  const setPicker = useDesktopStore((s) => s.setTemplatePicker);
  if (!picker?.open) return null;

  const pick = (choice: "carousel" | "error-stack" | "keep-as-is") => {
    window.dispatchEvent(
      new CustomEvent("fe-template-pick", {
        detail: { shapeId: picker.shapeId, choice },
      }),
    );
  };

  return (
    <div className="ds-overlay" data-testid="template-picker" role="dialog">
      <div className="ds-overlay-card">
        <header className="ds-overlay-head">
          <strong>{t("template.title")}</strong>
          <button type="button" className="ds-btn ghost" onClick={() => setPicker(null)}>
            ×
          </button>
        </header>
        <p className="ds-artifacts-empty">{t("template.hint", { id: picker.shapeId })}</p>
        <div className="ds-zone-actions">
          <button type="button" className="ds-btn" data-testid="template-carousel" onClick={() => pick("carousel")}>
            {t("template.carousel")}
          </button>
          <button
            type="button"
            className="ds-btn"
            data-testid="template-error-stack"
            onClick={() => pick("error-stack")}
          >
            {t("template.errorStack")}
          </button>
          <button
            type="button"
            className="ds-btn is-active"
            data-testid="template-keep"
            onClick={() => pick("keep-as-is")}
          >
            {t("template.keepAsIs")}
          </button>
        </div>
      </div>
    </div>
  );
}

function BackupMismatchDialog() {
  const { t } = useI18n();
  const mismatches = useDesktopStore((s) => s.backupMismatches);
  const resolve = useDesktopStore((s) => s.resolveBackupMismatch);
  const setMismatches = useDesktopStore((s) => s.setBackupMismatches);
  const head = mismatches[0];
  if (!head) return null;

  return (
    <div className="ds-overlay ds-overlay--gate" data-testid="backup-mismatch" role="alertdialog">
      <div className="ds-overlay-card">
        <header className="ds-overlay-head">
          <strong>{t("backup.title")}</strong>
          <button type="button" className="ds-btn ghost" onClick={() => setMismatches([])}>
            ×
          </button>
        </header>
        <p>{t("backup.hint", { id: head.shapeId, newer: head.newer })}</p>
        <div className="ds-backup-diff">
          <div>
            <strong>{t("backup.side.local")}</strong>
            <pre>{JSON.stringify(head.backup, null, 2)}</pre>
          </div>
          <div>
            <strong>{t("backup.side.cloud")}</strong>
            <pre>{JSON.stringify(head.pluginData, null, 2)}</pre>
          </div>
        </div>
        <p className="ds-artifacts-empty">{t("backup.neverOverwrite")}</p>
        <footer className="ds-overlay-foot">
          <button
            type="button"
            className="ds-btn"
            data-testid="backup-use-local"
            disabled={head.newer === "pluginData"}
            title={head.newer === "pluginData" ? t("backup.blockedOlder") : undefined}
            onClick={() => resolve(head.shapeId, "backup")}
          >
            {t("backup.useLocal")}
          </button>
          <button
            type="button"
            className="ds-btn is-active"
            data-testid="backup-use-cloud"
            onClick={() => resolve(head.shapeId, "pluginData")}
          >
            {t("backup.useCloud")}
          </button>
        </footer>
      </div>
    </div>
  );
}
