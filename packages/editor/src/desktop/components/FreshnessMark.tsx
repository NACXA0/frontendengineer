import { useDesktopStore } from "../../seams/desktop/store.js";
import { FRESHNESS_LABELS, type FreshnessState } from "../../freshness.js";
import { useI18n } from "../../i18n/index.js";

function glyphFor(state: FreshnessState): string {
  switch (state) {
    case "synced":
      return "●";
    case "design-changed":
    case "code-changed":
      return "○";
    case "pending-adjudication":
      return "▲";
    case "orphan":
      return "✕";
    case "library-stale":
      return "●";
    default:
      return "●";
  }
}

export function FreshnessMark() {
  const { t } = useI18n();
  const freshness = useDesktopStore((s) => s.freshness);
  const setOpen = useDesktopStore((s) => s.setQualityReportOpen);
  const label = FRESHNESS_LABELS[freshness] ?? freshness;

  return (
    <button
      type="button"
      className={`ds-freshness ds-freshness--${freshness}`}
      data-testid="ds-freshness"
      data-shape={glyphFor(freshness)}
      title={label}
      aria-label={label}
      onClick={() => setOpen(true)}
    >
      <span className="ds-freshness-glyph" aria-hidden>
        {glyphFor(freshness)}
      </span>
      {freshness === "library-stale" ? (
        <span className="ds-freshness-badge" aria-hidden>
          !
        </span>
      ) : null}
      <span className="ds-sr-only">{t("freshness.open")}</span>
    </button>
  );
}
