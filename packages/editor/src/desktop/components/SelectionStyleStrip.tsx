/**
 * Selection-anchored strip for direct visual edits (Onlook has no Webflow right inspector).
 * Text content + font size / color / background sit here; AI chat stays in the orb / right rail.
 * Zone contract (editableProps / slots) stays compact below styles.
 */
import { useEffect, useState } from "react";
import { useDesktopStore } from "../../seams/desktop/store.js";
import { useI18n } from "../../i18n/index.js";
import { SelectionZoneCard } from "./SelectionZoneCard.js";

const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "32px"];
const COLORS = ["#18181b", "#ffffff", "#ef4444", "#3b82f6", "#22c55e", "#a855f7"];
const BGS = ["transparent", "#ffffff", "#f4f4f5", "#18181b", "#fee2e2", "#dbeafe"];

function postGuestStyle(frameId: string | null, domId: string, style: Record<string, string>) {
  window.dispatchEvent(
    new CustomEvent("fe-apply-style", {
      detail: { frameId, domId, style },
    }),
  );
}

export function SelectionStyleStrip() {
  const { t } = useI18n();
  const selectedDom = useDesktopStore((s) => s.selectedDom);
  const selectedNodeId = useDesktopStore((s) => s.selectedNodeId);
  const nodes = useDesktopStore((s) => s.nodes);
  const updateNodeText = useDesktopStore((s) => s.updateNodeText);
  const elementSelections = useDesktopStore((s) => s.elementSelections);
  const [text, setText] = useState("");

  const canvasText = nodes.find((n) => n.id === selectedNodeId && n.kind === "text");
  const guestText =
    elementSelections[0]?.evidence.textContent ??
    (selectedDom?.tagName === "p" || selectedDom?.tagName === "span" || selectedDom?.tagName === "h1"
      ? ""
      : "");

  useEffect(() => {
    if (canvasText) setText(canvasText.text ?? "");
    else setText(guestText || "");
  }, [canvasText?.id, canvasText?.text, guestText, selectedDom?.domId]);

  if (!selectedDom && !canvasText) return null;

  const apply = (style: Record<string, string>) => {
    if (!selectedDom) return;
    postGuestStyle(selectedNodeId, selectedDom.domId, style);
  };

  const top = Math.max(8, (selectedDom?.rect.top ?? 8) + (selectedDom?.rect.height ?? 0) + 8);
  const left = Math.max(8, selectedDom?.rect.left ?? 24);

  return (
    <div
      className="ds-style-strip"
      data-testid="selection-style-strip"
      style={{
        position: "absolute",
        top: selectedDom ? top : 8,
        left: selectedDom ? left : 8,
        pointerEvents: "auto",
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="ds-style-strip-row">
        <label className="ds-style-field">
          <span>{t("style.text")}</span>
          <input
            className="ds-input"
            data-testid="style-text-input"
            value={text}
            placeholder={t("style.text.placeholder")}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => {
              if (canvasText) {
                if (text !== (canvasText.text ?? "")) updateNodeText(canvasText.id, text);
                return;
              }
              if (!selectedDom) return;
              postGuestStyle(selectedNodeId, selectedDom.domId, {});
              window.dispatchEvent(
                new CustomEvent("fe-apply-text", {
                  detail: { frameId: selectedNodeId, domId: selectedDom.domId, text },
                }),
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
          />
        </label>
      </div>
      {selectedDom ? (
        <>
          <div className="ds-style-strip-row">
            <span className="ds-style-label">{t("style.fontSize")}</span>
            <select
              className="ds-input"
              data-testid="style-font-size"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                apply({ fontSize: e.target.value });
              }}
            >
              <option value="">{t("style.pick")}</option>
              {FONT_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="ds-style-strip-row">
            <span className="ds-style-label">{t("style.color")}</span>
            <div className="ds-swatches">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="ds-swatch"
                  style={{ background: c }}
                  title={c}
                  data-testid={`style-color-${c}`}
                  onClick={() => apply({ color: c })}
                />
              ))}
            </div>
          </div>
          <div className="ds-style-strip-row">
            <span className="ds-style-label">{t("style.background")}</span>
            <div className="ds-swatches">
              {BGS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="ds-swatch"
                  style={{
                    background: c === "transparent" ? "repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 50%/8px 8px" : c,
                  }}
                  title={c}
                  data-testid={`style-bg-${c}`}
                  onClick={() => apply({ background: c, backgroundColor: c === "transparent" ? "" : c })}
                />
              ))}
            </div>
          </div>
          <p className="ds-style-hint">{t("style.onlookHint")}</p>
          <SelectionZoneCard />
        </>
      ) : null}
    </div>
  );
}
