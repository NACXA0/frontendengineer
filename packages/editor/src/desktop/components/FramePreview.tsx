/**
 * Frame preview + Onlook-style element picker (guest overlays via postMessage).
 * Design mode: pick / hover / drag / resize / drop components.
 * Preview mode: page interacts; picker disarmed.
 */
import { useEffect, useMemo, useRef } from "react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import type { ElementEvidence } from "../../seams/desktop/evidence.js";
import { buildSampleFrameHtml, PREVIEW_TOKEN } from "../frame/guestPickerScript.js";

let lastDragHtml: string | null = null;

export function FramePreview({ frameId }: { frameId: string }) {
  const { t } = useI18n();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const selectedDom = useDesktopStore((s) => s.selectedDom);
  const addElementSelection = useDesktopStore((s) => s.addElementSelection);
  const mode = useDesktopStore((s) => s.mode);
  const tool = useDesktopStore((s) => s.tool);
  /** Stable srcDoc — do not rebuild on selection (that wiped overlays → felt broken). */
  const srcDoc = useMemo(() => buildSampleFrameHtml(null), []);

  const postGuest = (msg: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(
      { channel: "fe-preview", token: PREVIEW_TOKEN, ...msg },
      "*",
    );
  };

  useEffect(() => {
    postGuest({ type: mode === "design" && tool === "select" ? "arm" : "disarm" });
  }, [mode, tool]);

  useEffect(() => {
    postGuest({ type: "select", domId: selectedDom?.domId ?? null });
  }, [selectedDom?.domId]);

  useEffect(() => {
    const onDrag = (e: Event) => {
      const detail = (e as CustomEvent<{ html: string }>).detail;
      lastDragHtml = detail?.html ?? null;
    };
    const onInsert = (e: Event) => {
      const detail = (
        e as CustomEvent<{ html: string; point?: { x: number; y: number }; frameId?: string }>
      ).detail;
      if (!detail?.html) return;
      if (detail.frameId && detail.frameId !== frameId) return;
      postGuest({ type: "insert", html: detail.html, point: detail.point ?? { x: 48, y: 48 } });
    };
    const onStyle = (e: Event) => {
      const detail = (e as CustomEvent<{ frameId?: string; domId: string; style: Record<string, string> }>)
        .detail;
      if (!detail?.domId) return;
      if (detail.frameId && detail.frameId !== frameId) return;
      postGuest({ type: "applyStyle", domId: detail.domId, style: detail.style });
    };
    const onText = (e: Event) => {
      const detail = (e as CustomEvent<{ frameId?: string; domId: string; text: string }>).detail;
      if (!detail?.domId) return;
      if (detail.frameId && detail.frameId !== frameId) return;
      postGuest({ type: "applyText", domId: detail.domId, text: detail.text });
    };
    const onAttrs = (e: Event) => {
      const detail = (
        e as CustomEvent<{ frameId?: string; domId: string; attrs: Record<string, string> }>
      ).detail;
      if (!detail?.domId || !detail.attrs) return;
      if (detail.frameId && detail.frameId !== frameId) return;
      postGuest({ type: "applyAttrs", domId: detail.domId, attrs: detail.attrs });
    };
    const onDomMove = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          frameId?: string;
          domId: string;
          parentId: string | null;
          index: number;
        }>
      ).detail;
      if (!detail?.domId) return;
      if (detail.frameId && detail.frameId !== frameId) return;
      postGuest({
        type: "move",
        domId: detail.domId,
        parentId: detail.parentId,
        index: detail.index,
      });
    };
    window.addEventListener("fe-component-drag", onDrag);
    window.addEventListener("fe-component-insert", onInsert);
    window.addEventListener("fe-apply-style", onStyle);
    window.addEventListener("fe-apply-text", onText);
    window.addEventListener("fe-apply-attrs", onAttrs);
    window.addEventListener("fe-dom-move", onDomMove);
    return () => {
      window.removeEventListener("fe-component-drag", onDrag);
      window.removeEventListener("fe-component-insert", onInsert);
      window.removeEventListener("fe-apply-style", onStyle);
      window.removeEventListener("fe-apply-text", onText);
      window.removeEventListener("fe-apply-attrs", onAttrs);
      window.removeEventListener("fe-dom-move", onDomMove);
    };
  }, [frameId]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const d = ev.data;
      if (!d || d.channel !== "fe-preview" || d.token !== PREVIEW_TOKEN) return;
      if (iframeRef.current && ev.source && ev.source !== iframeRef.current.contentWindow) return;

      if (d.type === "ready") {
        postGuest({ type: mode === "design" && tool === "select" ? "arm" : "disarm" });
        postGuest({ type: "select", domId: selectedDom?.domId ?? null });
        return;
      }

      if (d.type === "dropRequest" && lastDragHtml) {
        postGuest({
          type: "insert",
          html: lastDragHtml,
          point: d.point ?? { x: 48, y: 48 },
        });
        return;
      }

      if (d.type === "clear") {
        useDesktopStore.setState({ selectedDom: null });
        return;
      }

      if (d.type === "deleted") {
        useDesktopStore.setState({
          selectedDom: null,
          elementSelections: useDesktopStore
            .getState()
            .elementSelections.filter((s) => s.evidence.id !== d.domId),
        });
        return;
      }

      if (d.type === "hit" || d.type === "moved" || d.type === "resized" || d.type === "inserted") {
        const evidence = d.evidence as ElementEvidence;
        if (!evidence?.id) return;
        if (d.type === "hit" || d.type === "inserted") {
          addElementSelection(evidence, frameId, Boolean(d.shiftKey));
        }
        const registered = useDesktopStore.getState().registeredComponents;
        const isBtn = evidence.id === "btn-main" || evidence.tag === "button";
        const isBadge = evidence.id === "badge-1";
        const main = registered.find((c) =>
          isBtn ? c.id === "Button" : isBadge ? c.id === "Badge" : false,
        );
        const r = d.rect ?? { top: 0, left: 0, width: 0, height: 0 };
        useDesktopStore.setState({
          selectedDom: {
            domId: evidence.id,
            tagName: evidence.tag,
            rect: {
              top: typeof r.top === "number" ? r.top : 0,
              left: typeof r.left === "number" ? r.left : 0,
              width: typeof r.width === "number" ? r.width : 0,
              height: typeof r.height === "number" ? r.height : 0,
            },
          },
          selectionZones: main
            ? {
                editableProps:
                  main.id === "Button"
                    ? [{ name: "variant", value: "solid", type: "enum" }]
                    : [],
                slots:
                  main.id === "Button" ? [{ name: "label", text: evidence.textContent || "Continue" }] : [],
                lockedPaths: ["root.className", "root.children.structure"],
                layout: {},
                readonly: false,
              }
            : {
                editableProps: [],
                slots: [],
                lockedPaths: [],
                layout: {},
                readonly: true,
                readonlyReason: "unannotated",
              },
          elementSelections:
            d.type === "moved" || d.type === "resized"
              ? useDesktopStore.getState().elementSelections.map((s) =>
                  s.evidence.id === evidence.id
                    ? { ...s, evidence: { ...s.evidence, ...evidence } }
                    : s,
                )
              : useDesktopStore.getState().elementSelections,
        });
        // Selection sync to Penpot — origin-tagged; viewport follow stays off unless enabled.
        window.dispatchEvent(
          new CustomEvent("fe-selection-sync", {
            detail: {
              origin: "editor",
              shapeId: evidence.id,
              followViewport: useDesktopStore.getState().followViewport,
            },
          }),
        );
        // Do not auto-open Code on pick — jump is an explicit zone-card action.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [addElementSelection, frameId, mode, tool, selectedDom?.domId]);

  const picking = mode === "design" && tool === "select";

  return (
    <div
      className="ds-frame-host"
      data-testid="ds-frame-host"
      style={{ position: "relative", width: "100%", height: "100%" }}
      onDragOver={(e) => {
        if (!picking) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(e) => {
        if (!picking) return;
        e.preventDefault();
        const html =
          e.dataTransfer.getData("application/x-fe-component-html") ||
          lastDragHtml ||
          "";
        if (!html) return;
        const rect = iframeRef.current?.getBoundingClientRect();
        const x = rect ? e.clientX - rect.left : 48;
        const y = rect ? e.clientY - rect.top : 48;
        postGuest({ type: "insert", html, point: { x, y } });
      }}
    >
      <iframe
        ref={iframeRef}
        title={frameId}
        data-testid="ds-frame-iframe"
        sandbox="allow-scripts allow-same-origin"
        srcDoc={srcDoc}
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          pointerEvents: picking ? "auto" : mode === "preview" ? "auto" : "none",
          background: "#fff",
        }}
      />
      {!picking && mode === "design" ? (
        <div
          className="ds-frame-shield"
          data-testid="frame-shield"
          style={{
            position: "absolute",
            inset: 0,
            cursor: "default",
            background: "transparent",
          }}
        />
      ) : null}
      {picking ? (
        <div className="ds-frame-hint" data-testid="ds-frame-pick-hint">
          {t("canvas.pick.hint")}
        </div>
      ) : null}
    </div>
  );
}
