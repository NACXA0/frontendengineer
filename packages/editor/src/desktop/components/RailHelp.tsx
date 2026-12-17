/**
 * Adapted from Onlook main `rail/RailHelp.tsx` — foot opens a popover, does not replace left panel.
 */
import { useEffect, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";

const DOCS = "https://docs.onlook.com/start/interface";
const ISSUES = "https://github.com/onlook-dev/onlook/issues";
const DISCUSSIONS = "https://github.com/onlook-dev/onlook/discussions";

type HelpAction = "docs" | "shortcuts" | "tour" | "reportIssue" | "requestFeature" | "settings";

const ITEMS: { action: HelpAction; labelKey: string }[] = [
  { action: "tour", labelKey: "rail.help.tour" },
  { action: "shortcuts", labelKey: "rail.help.shortcuts" },
  { action: "docs", labelKey: "rail.help.docs" },
  { action: "reportIssue", labelKey: "rail.help.reportIssue" },
  { action: "requestFeature", labelKey: "rail.help.requestFeature" },
  { action: "settings", labelKey: "menu.settings" },
];

export function RailHelp() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const setChatOpen = useDesktopStore((s) => s.setChatOpen);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = (action: HelpAction) => {
    setOpen(false);
    switch (action) {
      case "tour":
        setChatOpen(true);
        break;
      case "shortcuts":
        window.alert(t("help.body"));
        break;
      case "docs":
        window.open(DOCS, "_blank", "noopener");
        break;
      case "reportIssue":
        window.open(ISSUES, "_blank", "noopener");
        break;
      case "requestFeature":
        window.open(DISCUSSIONS, "_blank", "noopener");
        break;
      case "settings":
        setChatOpen(true);
        window.dispatchEvent(new CustomEvent("fe-editor-open-agent-apps"));
        break;
    }
  };

  return (
    <div className="ds-rail-foot" ref={rootRef} data-testid="ds-rail-help">
      <button
        type="button"
        className={open ? "is-active" : ""}
        title={t("rail.help")}
        aria-label={t("rail.help")}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="rail-help"
        onClick={() => setOpen((v) => !v)}
      >
        <HelpCircle size={18} />
      </button>
      <span className={`ds-rail-caption ${open ? "is-active" : ""}`} aria-hidden>
        {t("rail.help")}
      </span>
      {open ? (
        <div className="ds-logo-popover is-up" role="menu" data-testid="help-menu">
          {ITEMS.map((item) => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              className="ds-logo-item"
              data-testid="help-menu-item"
              data-action={item.action}
              onClick={() => run(item.action)}
            >
              <span>{t(item.labelKey as never)}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
