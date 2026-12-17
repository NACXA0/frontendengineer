import { useState } from "react";
import {
  MousePointer2,
  Eye,
  Undo2,
  Redo2,
  MessageSquare,
  Download,
  PanelRight,
  Monitor,
  Tablet,
  Smartphone,
} from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import {
  VIEWPORT_PRESETS,
  VIEWPORT_TYPICAL,
  presetForWidth,
  type ViewportPresetId,
} from "../../seams/desktop/productTypes.js";
import type { MessageKey } from "../../i18n/en.js";
import { FreshnessMark } from "./FreshnessMark.js";

const PRESET_ICONS: Record<ViewportPresetId, typeof Monitor> = {
  desktop: Monitor,
  tablet: Tablet,
  "mobile-landscape": Smartphone,
  "mobile-portrait": Smartphone,
};

export function TopBar() {
  const { t, locale, setLocale } = useI18n();
  const mode = useDesktopStore((s) => s.mode);
  const setMode = useDesktopStore((s) => s.setMode);
  const undo = useDesktopStore((s) => s.undo);
  const redo = useDesktopStore((s) => s.redo);
  const canUndo =
    useDesktopStore((s) => s.historyPast.length > 0) ||
    useDesktopStore((s) => s.undoSyncStack.length > 0);
  const canRedo = useDesktopStore((s) => s.historyFuture.length > 0);
  const chatOpen = useDesktopStore((s) => s.chatOpen);
  const toggleChat = useDesktopStore((s) => s.toggleChat);
  const inspectorOpen = useDesktopStore((s) => s.inspectorOpen);
  const toggleInspector = useDesktopStore((s) => s.toggleInspector);
  const viewport = useDesktopStore((s) => s.viewport);
  const setViewport = useDesktopStore((s) => s.setViewport);
  const [customOpen, setCustomOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState(String(viewport));
  const activePreset = presetForWidth(viewport);
  const setConnection = useDesktopStore((s) => s.setConnection);
  const appendChangeset = useDesktopStore((s) => s.appendChangeset);
  const changeset = useDesktopStore((s) => s.changeset);
  const setChangesetOpen = useDesktopStore((s) => s.setChangesetOpen);
  const setQualityReportOpen = useDesktopStore((s) => s.setQualityReportOpen);
  const followViewport = useDesktopStore((s) => s.followViewport);
  const setFollowViewport = useDesktopStore((s) => s.setFollowViewport);

  const onExport = () => {
    setConnection("exporting");
    window.setTimeout(() => {
      appendChangeset({
        id: `cs-export-${Date.now()}`,
        kind: "export",
        summary: t("export.done"),
        paths: ["src/"],
        at: Date.now(),
      });
      setConnection("connected");
      // Quality report is the post-export reading surface — changeset stays closed until opened.
      setQualityReportOpen(true);
    }, 400);
  };

  return (
    <header className="ds-top" data-testid="ds-top-bar">
      <div className="ds-top-slot ds-top-left">
        <strong data-testid="ds-project">{t("topbar.project")}</strong>
        <span style={{ color: "var(--fg-dim)" }}>/</span>
        <span style={{ color: "var(--fg-muted)", fontFamily: "var(--mono)" }}>main</span>
      </div>

      <div className="ds-seg ds-top-center" data-testid="ds-mode-toggle">
        <button
          type="button"
          className={`ds-btn ghost ${mode === "design" ? "is-active" : ""}`}
          onClick={() => setMode("design")}
          data-testid="ds-mode-design"
        >
          <MousePointer2 size={14} />
          {t("canvas.mode.design")}
        </button>
        <button
          type="button"
          className={`ds-btn ghost ${mode === "preview" ? "is-active" : ""}`}
          onClick={() => setMode("preview")}
          data-testid="ds-mode-preview"
        >
          <Eye size={14} />
          {t("canvas.mode.preview")}
        </button>
      </div>

      <div className="ds-top-slot ds-top-right">
        <div className="ds-viewport-wrap" data-testid="ds-viewport">
          <div className="ds-seg ds-viewport-presets" role="radiogroup" aria-label={t("topbar.viewport")}>
            {VIEWPORT_PRESETS.map((p) => {
              const Icon = PRESET_ICONS[p.id];
              const active = activePreset === p.id;
              const landscape = p.id === "mobile-landscape";
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`ds-btn ghost ${active ? "is-active" : ""}`}
                  title={`${t(p.labelKey as MessageKey)} · ${p.width}×${p.height}`}
                  aria-label={t(p.labelKey as MessageKey)}
                  data-testid={`ds-viewport-${p.id}`}
                  onClick={() => {
                    setCustomOpen(false);
                    setViewport(p.width, { height: p.height });
                    setCustomDraft(String(p.width));
                  }}
                >
                  <Icon
                    size={14}
                    style={landscape ? { transform: "rotate(90deg)" } : undefined}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>
          <div className="ds-viewport-custom">
            <button
              type="button"
              className={`ds-btn ghost ds-viewport-width ${activePreset === "custom" ? "is-active" : ""}`}
              title={t("topbar.viewport.custom")}
              aria-expanded={customOpen}
              data-testid="ds-viewport-custom-toggle"
              onClick={() => {
                setCustomDraft(String(viewport));
                setCustomOpen((o) => !o);
              }}
            >
              {viewport}
            </button>
            {customOpen ? (
              <div className="ds-viewport-menu" data-testid="ds-viewport-menu" role="listbox">
                <form
                  className="ds-viewport-custom-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(customDraft);
                    if (!Number.isFinite(n)) return;
                    setViewport(n);
                    setCustomOpen(false);
                  }}
                >
                  <input
                    className="ds-input"
                    type="number"
                    min={240}
                    max={3840}
                    value={customDraft}
                    aria-label={t("topbar.viewport.custom")}
                    data-testid="ds-viewport-custom-input"
                    onChange={(e) => setCustomDraft(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="ds-btn">
                    {t("topbar.viewport.apply")}
                  </button>
                </form>
                <div className="ds-viewport-typical-label">{t("topbar.viewport.typical")}</div>
                <div className="ds-viewport-typical">
                  {VIEWPORT_TYPICAL.map((w) => (
                    <button
                      key={w}
                      type="button"
                      role="option"
                      className={`ds-btn ghost ${viewport === w ? "is-active" : ""}`}
                      data-testid={`ds-viewport-typical-${w}`}
                      onClick={() => {
                        setViewport(w);
                        setCustomDraft(String(w));
                        setCustomOpen(false);
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          className={`ds-btn ghost ${followViewport ? "is-active" : ""}`}
          title={t("topbar.followViewport")}
          aria-pressed={followViewport}
          data-testid="ds-follow-viewport"
          onClick={() => setFollowViewport(!followViewport)}
        >
          {t("topbar.follow.short")}
        </button>
        <FreshnessMark />
        {changeset.length > 0 ? (
          <button
            type="button"
            className="ds-btn ghost"
            data-testid="ds-changeset-open"
            title={t("changeset.title")}
            aria-label={t("changeset.title")}
            onClick={() => setChangesetOpen(true)}
          >
            {t("changeset.badge", { n: changeset.length })}
          </button>
        ) : null}
        <button
          type="button"
          className="ds-btn ghost"
          data-testid="ds-export"
          title={t("topbar.export")}
          aria-label={t("topbar.export")}
          onClick={onExport}
        >
          <Download size={14} />
          {t("topbar.export")}
        </button>
        <div className="ds-seg" data-testid="ds-locale" title={t("topbar.locale")}>
          <button
            type="button"
            className={`ds-btn ghost ${locale === "zh" ? "is-active" : ""}`}
            onClick={() => setLocale("zh")}
            data-testid="ds-locale-zh"
          >
            {t("topbar.locale.zh")}
          </button>
          <button
            type="button"
            className={`ds-btn ghost ${locale === "en" ? "is-active" : ""}`}
            onClick={() => setLocale("en")}
            data-testid="ds-locale-en"
          >
            {t("topbar.locale.en")}
          </button>
        </div>
        <button
          type="button"
          className={`ds-btn ghost ${inspectorOpen ? "is-active" : ""}`}
          onClick={toggleInspector}
          aria-label={t("inspector.title")}
          data-testid="ds-inspector-toggle"
          title={t("inspector.title")}
        >
          <PanelRight size={14} />
        </button>
        <button
          type="button"
          className={`ds-btn ghost ${chatOpen ? "is-active" : ""}`}
          onClick={toggleChat}
          aria-label={t("chat.title")}
          data-testid="ds-chat-toggle"
          title={t("chat.title")}
        >
          <MessageSquare size={14} />
        </button>
        <button
          type="button"
          className="ds-btn ghost"
          disabled={!canUndo}
          onClick={undo}
          aria-label={t("topbar.undo")}
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          className="ds-btn ghost"
          disabled={!canRedo}
          onClick={redo}
          aria-label={t("topbar.redo")}
        >
          <Redo2 size={14} />
        </button>
      </div>
    </header>
  );
}
