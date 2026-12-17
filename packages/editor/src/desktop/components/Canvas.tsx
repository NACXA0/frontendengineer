/**
 * Canvas gestures adapted from Onlook main:
 * - frame / artifact: rubber-band draw, then disarm to select
 * - text: click-to-place, then select
 * - image: file picker in toolbar (no arm here)
 * - select: move nodes via chrome / label (frames); guest elements move inside iframe
 * Window pointer seat while drawing so pointerup is not lost to the iframe.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useDesktopStore } from "../../seams/desktop/store.js";
import { InlineElementChat } from "../chat/InlineElementChat.js";
import { FramePreview } from "./FramePreview.js";
import { BottomToolbar } from "./BottomToolbar.js";
import { useI18n } from "../../i18n/index.js";
import { snapModifierHeld, snapMove, type AlignGuide } from "../snap.js";

const DRAWN_TOOLS = new Set(["frame", "artifact"]);

function CanvasTextNode({
  id,
  text,
  selected,
}: {
  id: string;
  text: string;
  selected: boolean;
}) {
  const updateNodeText = useDesktopStore((s) => s.updateNodeText);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  useEffect(() => {
    if (!editing) setDraft(text);
  }, [text, editing]);

  if (editing) {
    return (
      <textarea
        className="ds-canvas-text-edit"
        data-testid={`ds-text-edit-${id}`}
        value={draft}
        autoFocus
        rows={2}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          updateNodeText(id, draft);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            (e.target as HTMLTextAreaElement).blur();
          }
          if (e.key === "Escape") {
            setDraft(text);
            setEditing(false);
          }
        }}
        onPointerDown={(e) => e.stopPropagation()}
      />
    );
  }

  return (
    <div
      className={`ds-canvas-text ${selected ? "is-selected" : ""}`}
      data-testid={`ds-text-${id}`}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
    >
      {text}
    </div>
  );
}

export function Canvas() {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const scale = useDesktopStore((s) => s.scale);
  const pan = useDesktopStore((s) => s.pan);
  const setPan = useDesktopStore((s) => s.setPan);
  const zoomBy = useDesktopStore((s) => s.zoomBy);
  const tool = useDesktopStore((s) => s.tool);
  const mode = useDesktopStore((s) => s.mode);
  const nodes = useDesktopStore((s) => s.nodes);
  const selectedNodeId = useDesktopStore((s) => s.selectedNodeId);
  const selectNode = useDesktopStore((s) => s.selectNode);
  const moveNode = useDesktopStore((s) => s.moveNode);
  const beginDraw = useDesktopStore((s) => s.beginDraw);
  const updateDraw = useDesktopStore((s) => s.updateDraw);
  const endDraw = useDesktopStore((s) => s.endDraw);
  const placeTextAt = useDesktopStore((s) => s.placeTextAt);
  const drawing = useDesktopStore((s) => s.drawing);
  const resetCamera = useDesktopStore((s) => s.resetCamera);
  const viewport = useDesktopStore((s) => s.viewport);
  const renderRoot = useDesktopStore((s) => s.renderRoot);

  const [guides, setGuides] = useState<AlignGuide[]>([]);
  const dragRef = useRef<{
    kind: "pan" | "node";
    id?: string;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
  } | null>(null);
  const drawingRef = useRef(false);

  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = wrapRef.current!.getBoundingClientRect();
      return {
        x: (clientX - rect.left - pan.x) / scale,
        y: (clientY - rect.top - pan.y) / scale,
      };
    },
    [pan, scale],
  );

  // Onlook frameDrawWindowSeat — keep draw alive across iframe boundaries.
  useEffect(() => {
    if (!drawing) {
      drawingRef.current = false;
      return;
    }
    drawingRef.current = true;
    const onMove = (e: PointerEvent) => {
      if (!drawingRef.current) return;
      const w = toWorld(e.clientX, e.clientY);
      updateDraw(w.x, w.y);
    };
    const onUp = () => {
      if (!drawingRef.current) return;
      drawingRef.current = false;
      endDraw();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [drawing, toWorld, updateDraw, endDraw]);

  const onWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoomBy(-e.deltaY * 0.001);
      return;
    }
    setPan({ x: pan.x - e.deltaX, y: pan.y - e.deltaY });
  };

  const startNodeDrag = (id: string, clientX: number, clientY: number, target: HTMLElement) => {
    const node = nodes.find((n) => n.id === id);
    if (!node) return;
    selectNode(id);
    dragRef.current = {
      kind: "node",
      id,
      sx: clientX,
      sy: clientY,
      ox: node.x,
      oy: node.y,
    };
    target.setPointerCapture?.(
      (window.event as PointerEvent | undefined)?.pointerId ?? 1,
    );
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (mode === "preview") return;
    const target = e.target as HTMLElement;

    // Frame / node chrome drag handle — works even while iframe is picking.
    const handle = target.closest("[data-node-drag]") as HTMLElement | null;
    if (tool === "select" && handle) {
      const id = handle.getAttribute("data-node-drag");
      if (id) {
        e.preventDefault();
        e.stopPropagation();
        const node = nodes.find((n) => n.id === id);
        if (!node) return;
        selectNode(id);
        dragRef.current = {
          kind: "node",
          id,
          sx: e.clientX,
          sy: e.clientY,
          ox: node.x,
          oy: node.y,
        };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
    }

    const nodeEl = target.closest("[data-node-id]") as HTMLElement | null;

    if (tool === "pan" || e.button === 1 || (e.button === 0 && e.altKey)) {
      dragRef.current = { kind: "pan", sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    // Non-frame nodes: drag body. Frames: only via label/chrome (iframe owns content).
    if (tool === "select" && nodeEl) {
      const id = nodeEl.dataset.nodeId!;
      const node = nodes.find((n) => n.id === id);
      if (!node) return;
      if (node.kind === "frame") {
        // Clicking frame body without chrome — select only (picking happens in iframe).
        if (!(target as HTMLElement).closest("[data-node-drag]")) {
          selectNode(id);
          return;
        }
      }
      selectNode(id);
      dragRef.current = {
        kind: "node",
        id,
        sx: e.clientX,
        sy: e.clientY,
        ox: node.x,
        oy: node.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (tool === "select" && !nodeEl) {
      selectNode(null);
      return;
    }

    // Onlook text: click-to-place (no rubber-band).
    if (tool === "text") {
      const w = toWorld(e.clientX, e.clientY);
      placeTextAt(w.x, w.y);
      return;
    }

    // Onlook drawn tools: frame / artifact.
    if (DRAWN_TOOLS.has(tool)) {
      const w = toWorld(e.clientX, e.clientY);
      beginDraw(tool, w.x, w.y);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    // Drawing updates via window seat; local move still updates for responsiveness.
    if (drawing) {
      const w = toWorld(e.clientX, e.clientY);
      updateDraw(w.x, w.y);
      return;
    }
    const d = dragRef.current;
    if (!d) return;
    if (d.kind === "pan") {
      setPan({ x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) });
    } else if (d.kind === "node" && d.id) {
      const node = nodes.find((n) => n.id === d.id);
      if (!node) return;
      const rawX = d.ox + (e.clientX - d.sx) / scale;
      const rawY = d.oy + (e.clientY - d.sy) / scale;
      const targets = nodes
        .filter((n) => n.id !== d.id)
        .map((n) => ({ x: n.x, y: n.y, w: n.width, h: n.height }));
      const sn = snapMove(
        { x: rawX, y: rawY, w: node.width, h: node.height },
        targets,
        undefined,
        snapModifierHeld(e),
      );
      moveNode(d.id, sn.x, sn.y);
      setGuides(sn.guides);
    }
  };

  const onPointerUp = () => {
    if (drawing) endDraw();
    if (dragRef.current?.kind === "node" && dragRef.current.id) {
      useDesktopStore.getState().pushHistory();
    }
    dragRef.current = null;
    setGuides([]);
  };

  void startNodeDrag;

  return (
    <div
      className="ds-canvas-wrap"
      ref={wrapRef}
      data-testid="ds-canvas"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{
        cursor:
          tool === "pan"
            ? "grab"
            : tool === "select"
              ? "default"
              : tool === "text"
                ? "text"
                : "crosshair",
      }}
    >
      <div
        style={{
          position: "absolute",
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        {nodes.map((node) => {
          const isFrame = node.kind === "frame";
          const frameWidth = isFrame ? viewport : node.width;
          const rootLabel =
            renderRoot.kind === "main"
              ? `Main · ${renderRoot.id}`
              : renderRoot.kind === "instance"
                ? `Instance · ${renderRoot.id}`
                : node.name;
          return (
            <div
              key={node.id}
              data-node-id={node.id}
              data-render-root={isFrame ? renderRoot.kind : undefined}
              className={`ds-node ${node.kind === "text" ? "text-node" : ""} ${node.kind === "image" ? "image-node" : ""} ${node.kind === "artifact" ? "artifact" : ""} ${selectedNodeId === node.id ? "is-selected" : ""}`}
              style={{
                left: node.x,
                top: node.y,
                width: frameWidth,
                height: node.height,
              }}
              data-testid={`ds-node-${node.id}`}
            >
              <div
                className="ds-node-label"
                data-node-drag={node.id}
                title={t("canvas.node.drag")}
                data-testid={`ds-node-drag-${node.id}`}
              >
                {isFrame ? rootLabel : node.name}
              </div>
              {isFrame ? (
                <FramePreview frameId={node.id} />
              ) : node.kind === "text" ? (
                <CanvasTextNode
                  id={node.id}
                  text={node.text ?? t("canvas.text.sample")}
                  selected={selectedNodeId === node.id}
                />
              ) : node.kind === "image" ? (
                node.src ? (
                  <img src={node.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  t("canvas.image.placeholder")
                )
              ) : (
                <div style={{ padding: 12, fontSize: 12, opacity: 0.8 }}>{node.name}</div>
              )}
            </div>
          );
        })}
        {drawing ? (
          <div
            className="ds-draw-rect"
            style={{
              left: Math.min(drawing.x0, drawing.x1),
              top: Math.min(drawing.y0, drawing.y1),
              width: Math.abs(drawing.x1 - drawing.x0),
              height: Math.abs(drawing.y1 - drawing.y0),
            }}
          />
        ) : null}
        {guides.map((g, i) =>
          g.axis === "v" ? (
            <div
              key={`gv-${i}`}
              className="ds-align-guide ds-align-guide-v"
              data-testid="align-guide-v"
              style={{
                left: g.pos,
                top: g.from ?? 0,
                height: Math.max(24, (g.to ?? 0) - (g.from ?? 0)),
              }}
            />
          ) : (
            <div
              key={`gh-${i}`}
              className="ds-align-guide ds-align-guide-h"
              data-testid="align-guide-h"
              style={{
                top: g.pos,
                left: g.from ?? 0,
                width: Math.max(24, (g.to ?? 0) - (g.from ?? 0)),
              }}
            />
          ),
        )}
        {/* Inline AI orb only — Style/Settings/Zones live in the inspector sidebar. */}
        {(() => {
          const frame = nodes.find((n) => n.id === selectedNodeId && n.kind === "frame");
          if (!frame) return null;
          return (
            <div
              style={{
                position: "absolute",
                left: frame.x,
                top: frame.y,
                width: frame.width,
                height: frame.height,
                pointerEvents: "none",
                zIndex: 20,
              }}
            >
              <InlineElementChat />
            </div>
          );
        })()}
      </div>

      <BottomToolbar />
      <div className="ds-status" data-testid="ds-status">
        {t("status.local", { pct: Math.round(scale * 100) })}
        {guides.length > 0 ? ` · ${t("inspector.snap.hint")}` : ""}
      </div>
      <button
        type="button"
        className="ds-btn ds-recenter"
        onClick={resetCamera}
        data-testid="ds-recenter"
        aria-label={t("canvas.recenter")}
      >
        {t("canvas.recenter")}
      </button>
    </div>
  );
}
