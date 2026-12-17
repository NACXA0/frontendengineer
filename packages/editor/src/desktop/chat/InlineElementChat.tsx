/**
 * Adapted from Onlook main InlineElementChat:
 * selection shows a collapsed orb; chat bubble expands only on orb click.
 * Zone / style controls live in SelectionStyleStrip — not inside the bubble —
 * so picking an element never steals focus from visual edit.
 */
import { useEffect, useRef } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import { ComposerChips } from "./ComposerChips.js";

/** Press outside inline → yield to chat panel (keep chips) or dismiss — ONL-2744. */
export function inlinePressOutcome(
  target: EventTarget | null,
): "keep" | "yield" | "dismiss" {
  if (!(target instanceof Element)) return "dismiss";
  if (target.closest('[data-testid="inline-element-anchor"]') !== null) return "keep";
  if (target.closest('[data-testid="selection-style-strip"]') !== null) return "keep";
  if (target.closest("[data-node-id]") !== null) return "keep";
  // Inspector / rails / chrome: editing selected element — never clear selection.
  if (target.closest("[data-fe-keep-selection]") !== null) return "keep";
  if (target.closest('[data-testid="inspector-panel"]') !== null) return "keep";
  if (target.closest('[data-testid="inspector-collapsed"]') !== null) return "keep";
  if (target.closest('[data-testid="sidebar"]') !== null) return "keep";
  if (target.closest(".ds-rail") !== null) return "keep";
  if (target.closest(".ds-top") !== null) return "keep";
  if (target.closest(".ds-toolbar") !== null) return "keep";
  if (target.closest('[data-testid="chat-panel"]') !== null) return "yield";
  if (target.closest("[data-chat-region]") !== null) return "yield";
  return "dismiss";
}

export function InlineElementChat() {
  const { t } = useI18n();
  const open = useDesktopStore((s) => s.inlineOpen);
  const expanded = useDesktopStore((s) => s.inlineExpanded);
  const draft = useDesktopStore((s) => s.inlineDraft);
  const setInlineDraft = useDesktopStore((s) => s.setInlineDraft);
  const setInlineOpen = useDesktopStore((s) => s.setInlineOpen);
  const setInlineExpanded = useDesktopStore((s) => s.setInlineExpanded);
  const sendChat = useDesktopStore((s) => s.sendChat);
  const elementSelections = useDesktopStore((s) => s.elementSelections);
  const clearElementSelections = useDesktopStore((s) => s.clearElementSelections);
  const selectedDom = useDesktopStore((s) => s.selectedDom);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Only focus when the user expands the bubble — never on pick.
  useEffect(() => {
    if (!expanded) return;
    inputRef.current?.focus();
  }, [expanded]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const outcome = inlinePressOutcome(e.target);
      if (outcome === "keep") return;
      if (outcome === "yield") {
        setInlineExpanded(false);
        return;
      }
      clearElementSelections();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (expanded) {
          setInlineExpanded(false);
          return;
        }
        clearElementSelections();
      }
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, expanded, setInlineExpanded, clearElementSelections]);

  if (!open || elementSelections.length === 0) return null;

  const canSend = draft.trim().length > 0 || elementSelections.length > 0;
  const top = Math.max(8, (selectedDom?.rect.top ?? 40) + (selectedDom?.rect.height ?? 0) + 12);
  const left = Math.max(8, selectedDom?.rect.left ?? 24);

  return (
    <div
      className={`ds-inline-chat ${expanded ? "is-expanded" : "is-orb"}`}
      data-testid="inline-element-anchor"
      style={{ top, left, pointerEvents: "none" }}
    >
      <button
        type="button"
        className="ds-inline-chat-ball"
        data-testid="inline-element-orb"
        title={t("chat.inline.orb")}
        aria-label={t("chat.inline.orb")}
        aria-expanded={expanded}
        style={{ pointerEvents: "auto" }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setInlineExpanded(!expanded)}
      >
        <Sparkles size={14} />
      </button>
      {expanded ? (
        <div
          className="inline-element-bubble"
          data-testid="inline-element-bubble"
          style={{ pointerEvents: "auto" }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <ComposerChips excludeAnchor />
          <textarea
            ref={inputRef}
            className="ds-inline-input"
            data-testid="inline-element-bubble-composer"
            rows={2}
            value={draft}
            placeholder={t("chat.inline.placeholder")}
            aria-label={t("chat.inline.label")}
            onChange={(e) => setInlineDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                setInlineExpanded(false);
                return;
              }
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!canSend) return;
                sendChat(draft, true);
                setInlineExpanded(false);
              }
            }}
          />
          <button
            type="button"
            className="ds-inline-send"
            data-testid="inline-element-bubble-send"
            disabled={!canSend}
            aria-label={t("chat.composer.send")}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (!canSend) return;
              sendChat(draft, true);
              setInlineExpanded(false);
            }}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            className="ds-btn ghost"
            style={{ position: "absolute", top: 4, right: 4, fontSize: "0.625rem" }}
            onClick={() => setInlineOpen(false)}
          >
            {t("chat.inline.collapse")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
