/**
 * Adapted from Onlook main `rail/LogoMenu.tsx` — mark opens an application menu.
 * Plugin host has no Electron `appCommands`; rows dispatch into our desktop store / UI.
 */
import { useEffect, useRef, useState } from "react";
import { Hexagon } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";

type LogoCommand =
  | "settings"
  | "new-chat"
  | "undo"
  | "redo"
  | "zoom-in"
  | "zoom-out"
  | "actual-size"
  | "zoom-to-fit"
  | "shortcuts"
  | "about";

interface MenuRow {
  id: LogoCommand;
  labelKey: string;
  keys?: string;
}

const GROUPS: MenuRow[][] = [
  [
    { id: "settings", labelKey: "menu.settings", keys: "⌘," },
    { id: "new-chat", labelKey: "menu.newChat" },
  ],
  [
    { id: "undo", labelKey: "topbar.undo", keys: "⌘Z" },
    { id: "redo", labelKey: "topbar.redo", keys: "⇧⌘Z" },
  ],
  [
    { id: "zoom-in", labelKey: "menu.zoomIn", keys: "⌘+" },
    { id: "zoom-out", labelKey: "menu.zoomOut", keys: "⌘-" },
    { id: "actual-size", labelKey: "menu.actualSize", keys: "⌘0" },
    { id: "zoom-to-fit", labelKey: "menu.zoomToFit", keys: "⇧1" },
  ],
  [
    { id: "shortcuts", labelKey: "rail.help.shortcuts" },
    { id: "about", labelKey: "menu.about" },
  ],
];

export function LogoMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const undo = useDesktopStore((s) => s.undo);
  const redo = useDesktopStore((s) => s.redo);
  const zoomBy = useDesktopStore((s) => s.zoomBy);
  const setScale = useDesktopStore((s) => s.setScale);
  const resetCamera = useDesktopStore((s) => s.resetCamera);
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

  const run = (cmd: LogoCommand) => {
    setOpen(false);
    switch (cmd) {
      case "settings":
        setChatOpen(true);
        window.dispatchEvent(new CustomEvent("fe-editor-open-agent-apps"));
        break;
      case "new-chat":
        useDesktopStore.setState({ chatMessages: [] });
        setChatOpen(true);
        break;
      case "undo":
        undo();
        break;
      case "redo":
        redo();
        break;
      case "zoom-in":
        zoomBy(0.1);
        break;
      case "zoom-out":
        zoomBy(-0.1);
        break;
      case "actual-size":
        setScale(1);
        break;
      case "zoom-to-fit":
        resetCamera();
        break;
      case "shortcuts":
        window.alert(t("help.body"));
        break;
      case "about":
        window.alert(t("menu.aboutBody"));
        break;
    }
  };

  return (
    <div className="ds-logo-menu" ref={rootRef} data-testid="ds-logo-menu">
      <button
        type="button"
        className={open ? "is-active" : ""}
        title={t("rail.logoMenu.tooltip")}
        aria-label={t("rail.mark")}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="rail-mark"
        onClick={() => setOpen((v) => !v)}
      >
        <Hexagon size={18} />
      </button>
      {open ? (
        <div className="ds-logo-popover" role="menu" data-testid="rail-logo-menu">
          {GROUPS.map((group, gi) => (
            <div key={gi} className="ds-logo-group" data-testid="rail-logo-menu-group">
              {gi > 0 ? <div className="ds-logo-rule" data-testid="rail-logo-menu-rule" /> : null}
              {group.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className="ds-logo-item"
                  data-testid="rail-logo-menu-item"
                  data-command={item.id}
                  onClick={() => run(item.id)}
                >
                  <span>{t(item.labelKey as never)}</span>
                  {item.keys ? <kbd>{item.keys}</kbd> : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
