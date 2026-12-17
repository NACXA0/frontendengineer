/**
 * Onlook main rail: Logo → Files / Artifacts / Code → (blank) Components → Help.
 * Components sits in the former blank above Help; it does not replace Artifacts.
 */
import { Files, Boxes, Code2, Component } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore, type LeftPanelView } from "../../seams/desktop/store.js";
import { LogoMenu } from "./LogoMenu.js";
import { RailHelp } from "./RailHelp.js";

const VIEWS: {
  id: Exclude<NonNullable<LeftPanelView>, "help" | "pages" | "components">;
  icon: typeof Files;
  labelKey: "rail.files" | "rail.artifacts" | "rail.code";
  captionKey: "rail.files" | "rail.artifacts.caption" | "rail.code";
}[] = [
  { id: "designs", icon: Files, labelKey: "rail.files", captionKey: "rail.files" },
  { id: "artifacts", icon: Boxes, labelKey: "rail.artifacts", captionKey: "rail.artifacts.caption" },
  { id: "code", icon: Code2, labelKey: "rail.code", captionKey: "rail.code" },
];

export function Rail() {
  const { t } = useI18n();
  const leftPanel = useDesktopStore((s) => s.leftPanel);
  const setLeft = useDesktopStore((s) => s.setLeftPanel);

  return (
    <nav className="ds-rail" data-testid="canvas-rail" aria-label={t("rail.label")}>
      <LogoMenu />
      <div className="ds-rail-rule" data-testid="rail-rule" aria-hidden />
      <div
        className="ds-rail-views"
        role="group"
        aria-label={t("rail.views.label")}
        data-testid="rail-views"
      >
        {VIEWS.map((v) => {
          const Icon = v.icon;
          const active = leftPanel === v.id;
          return (
            <div key={v.id} className="ds-rail-item">
              <button
                type="button"
                className={active ? "is-active" : ""}
                title={t(v.labelKey)}
                aria-label={t(v.labelKey)}
                aria-pressed={active}
                data-testid={`rail-view-${v.id}`}
                onClick={() => {
                  if (leftPanel !== v.id) setLeft(v.id);
                }}
              >
                <Icon size={18} />
              </button>
              <span className={`ds-rail-caption ${active ? "is-active" : ""}`} aria-hidden>
                {t(v.captionKey)}
              </span>
            </div>
          );
        })}
      </div>
      {/* Blank above Help — Components only */}
      <div className="ds-rail-item ds-rail-extra" data-testid="rail-extra-components">
        <button
          type="button"
          className={leftPanel === "components" ? "is-active" : ""}
          title={t("rail.components")}
          aria-label={t("rail.components")}
          aria-pressed={leftPanel === "components"}
          data-testid="rail-view-components"
          onClick={() => {
            if (leftPanel !== "components") setLeft("components");
          }}
        >
          <Component size={18} />
        </button>
        <span
          className={`ds-rail-caption ${leftPanel === "components" ? "is-active" : ""}`}
          aria-hidden
        >
          {t("rail.components.caption")}
        </span>
      </div>
      <RailHelp />
    </nav>
  );
}
