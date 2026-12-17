/**
 * Adapted from Onlook main CanvasToolbar:
 * - select / pan are view tools
 * - frame / artifact are drawn (rubber-band) object tools; re-click disarms to select
 * - text is click-to-place (arms until click)
 * - image opens a file picker immediately — no armed mode (ONL-2486)
 */
import { useRef } from "react";
import {
  MousePointer2,
  Hand,
  AppWindow,
  Type,
  Image as ImageIcon,
  BoxSelect,
  CirclePlay,
} from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore, type CanvasTool } from "../../seams/desktop/store.js";
import type { ConnectionState } from "../../seams/desktop/productTypes.js";

const VIEW_TOOLS: {
  id: "select" | "pan";
  icon: typeof MousePointer2;
  label: "canvas.tool.select" | "canvas.tool.pan";
  tip: "canvas.tool.select.preview" | "canvas.tool.pan.preview";
}[] = [
  { id: "select", icon: MousePointer2, label: "canvas.tool.select", tip: "canvas.tool.select.preview" },
  { id: "pan", icon: Hand, label: "canvas.tool.pan", tip: "canvas.tool.pan.preview" },
];

const OBJECT_TOOLS: {
  id: "frame" | "text" | "artifact";
  icon: typeof AppWindow;
  label: "canvas.tool.frame" | "canvas.tool.text" | "canvas.tool.artifact";
  tip: "canvas.tool.frame.preview" | "canvas.tool.text.preview" | "canvas.tool.artifact.preview";
}[] = [
  { id: "frame", icon: AppWindow, label: "canvas.tool.frame", tip: "canvas.tool.frame.preview" },
  { id: "text", icon: Type, label: "canvas.tool.text", tip: "canvas.tool.text.preview" },
  { id: "artifact", icon: BoxSelect, label: "canvas.tool.artifact", tip: "canvas.tool.artifact.preview" },
];

function connectionLabel(
  c: ConnectionState,
  t: (k: never, p?: Record<string, string | number>) => string,
  lastPullAt: number | null,
): string {
  if (c === "connected") {
    const when = lastPullAt ? new Date(lastPullAt).toLocaleTimeString() : "—";
    return t("connection.connected" as never, { when });
  }
  if (c === "exporting") return t("connection.exporting" as never);
  if (c === "plugin-closed") return t("connection.pluginClosed" as never);
  return t("connection.offlineZip" as never);
}

export function BottomToolbar() {
  const { t } = useI18n();
  const tool = useDesktopStore((s) => s.tool);
  const setTool = useDesktopStore((s) => s.setTool);
  const mode = useDesktopStore((s) => s.mode);
  const connection = useDesktopStore((s) => s.connection);
  const lastPullAt = useDesktopStore((s) => s.lastPullAt);
  const placeImageAt = useDesktopStore((s) => s.placeImageAt);
  const pan = useDesktopStore((s) => s.pan);
  const scale = useDesktopStore((s) => s.scale);
  const fileRef = useRef<HTMLInputElement>(null);

  if (mode === "preview") return null;

  const armObject = (id: CanvasTool) => {
    // Onlook: re-click on an armed object tool disarms to select.
    if (tool === id) {
      setTool("select");
      return;
    }
    setTool(id);
  };

  const onPlaceImage = () => {
    fileRef.current?.click();
  };

  return (
    <div
      className="ds-toolbar"
      role="toolbar"
      aria-label={t("canvas.toolbar.label")}
      data-testid="ds-toolbar"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {VIEW_TOOLS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            className={`ds-btn ghost ${tool === item.id ? "is-active" : ""}`}
            title={t(item.tip)}
            aria-label={t(item.label)}
            data-testid={`ds-tool-${item.id}`}
            onClick={() => setTool(item.id)}
          >
            <Icon size={16} />
          </button>
        );
      })}
      <div className="divider" />
      {OBJECT_TOOLS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            className={`ds-btn ghost ${tool === item.id ? "is-active" : ""}`}
            title={t(item.tip)}
            aria-label={t(item.label)}
            data-testid={`ds-tool-${item.id}`}
            onClick={() => armObject(item.id)}
          >
            <Icon size={16} />
          </button>
        );
      })}
      <button
        type="button"
        className="ds-btn ghost"
        title={t("canvas.tool.image.preview")}
        aria-label={t("canvas.tool.image")}
        data-testid="ds-tool-image"
        onClick={onPlaceImage}
      >
        <ImageIcon size={16} />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        data-testid="ds-image-file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const url = URL.createObjectURL(file);
          // Place near viewport center (Onlook places into the view).
          const x = (200 - pan.x) / scale;
          const y = (160 - pan.y) / scale;
          placeImageAt(x, y, url);
        }}
      />
      <div className="divider" />
      <button
        type="button"
        className={`ds-btn ds-run-status ${connection === "connected" ? "is-active" : ""}`}
        title={connectionLabel(connection, t, lastPullAt)}
        aria-label={connectionLabel(connection, t, lastPullAt)}
        data-testid="ds-run-ready"
        data-connection={connection}
      >
        <CirclePlay size={16} />
        <span className="ds-run-label">{connectionLabel(connection, t, lastPullAt)}</span>
      </button>
    </div>
  );
}
