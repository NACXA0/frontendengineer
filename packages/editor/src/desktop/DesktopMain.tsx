import { useCallback, useEffect } from "react";
import { LocaleProvider } from "../i18n/index.js";
import { useDesktopStore } from "../seams/desktop/store.js";
import { TopBar } from "./components/TopBar.js";
import { Rail } from "./components/Rail.js";
import { LeftPanel } from "./components/LeftPanel.js";
import { Canvas } from "./components/Canvas.js";
import { ChatPanel } from "./chat/ChatPanel.js";
import { InspectorPanel } from "./components/InspectorPanel.js";
import { ResizeHandle } from "./components/ResizeHandle.js";
import { RegionErrorBoundary } from "./components/ErrorBoundary.js";
import { ProductOverlays } from "./components/ProductOverlays.js";
import { bootPluginDataProbe } from "../seams/desktop/bootProbe.js";
import { installProductBridge } from "../seams/desktop/productBridge.js";
import "./theme.css";

/**
 * Onlook Desktop layout — Rail | Left(+resize) | Canvas | Inspector(+resize) | Chat(+resize).
 * Inspector restores the Webflow-era foldable edit sidebar, left of Project Chat.
 */
function Shell() {
  const leftPanel = useDesktopStore((s) => s.leftPanel);
  const leftPanelWidth = useDesktopStore((s) => s.leftPanelWidth);
  const setLeftPanelWidth = useDesktopStore((s) => s.setLeftPanelWidth);
  const chatOpen = useDesktopStore((s) => s.chatOpen);
  const chatWidth = useDesktopStore((s) => s.chatWidth);
  const setChatWidth = useDesktopStore((s) => s.setChatWidth);
  const inspectorOpen = useDesktopStore((s) => s.inspectorOpen);
  const setInspectorWidth = useDesktopStore((s) => s.setInspectorWidth);
  const setTool = useDesktopStore((s) => s.setTool);
  const setMode = useDesktopStore((s) => s.setMode);
  const undo = useDesktopStore((s) => s.undo);
  const redo = useDesktopStore((s) => s.redo);
  const clearElementSelections = useDesktopStore((s) => s.clearElementSelections);

  const onLeftResize = useCallback(
    (delta: number) => setLeftPanelWidth(useDesktopStore.getState().leftPanelWidth + delta),
    [setLeftPanelWidth],
  );
  const onInspectorResize = useCallback(
    (delta: number) => setInspectorWidth(useDesktopStore.getState().inspectorWidth + delta),
    [setInspectorWidth],
  );
  const onChatResize = useCallback(
    (delta: number) => setChatWidth(useDesktopStore.getState().chatWidth + delta),
    [setChatWidth],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (key === "v") setTool("select");
      if (key === "h") setTool("pan");
      if (key === "b") setTool("frame");
      if (key === "t") setTool("text");
      if (key === "a") setTool("artifact");
      if (key === "d") setMode("design");
      if (key === "p") setMode("preview");
      if (key === "escape") clearElementSelections();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setTool, setMode, undo, redo, clearElementSelections]);

  // Keep a usable canvas strip — inspector+chat+left used to crush it to 0px (black void).
  useEffect(() => {
    const RAIL = 68;
    const HANDLE = 4;
    const MIN_CANVAS = 280;
    const clampLayout = () => {
      const st = useDesktopStore.getState();
      const handles =
        HANDLE * ((st.leftPanel ? 1 : 0) + (st.inspectorOpen ? 1 : 0) + (st.chatOpen ? 1 : 0));
      let budget =
        window.innerWidth -
        RAIL -
        handles -
        MIN_CANVAS -
        (st.leftPanel ? st.leftPanelWidth : 0);
      if (budget >= (st.inspectorOpen ? st.inspectorWidth : 0) + (st.chatOpen ? st.chatWidth : 0)) {
        return;
      }
      let insp = st.inspectorOpen ? st.inspectorWidth : 0;
      let chat = st.chatOpen ? st.chatWidth : 0;
      // Shrink chat first, then inspector, then left.
      if (st.chatOpen && insp + chat > budget) {
        chat = Math.max(200, budget - insp);
        budget -= chat;
      } else if (st.chatOpen) {
        budget -= chat;
      }
      if (st.inspectorOpen && insp > budget) {
        insp = Math.max(200, budget);
      }
      const patch: Partial<{ chatWidth: number; inspectorWidth: number; leftPanelWidth: number }> =
        {};
      if (st.chatOpen && chat !== st.chatWidth) patch.chatWidth = Math.round(chat);
      if (st.inspectorOpen && insp !== st.inspectorWidth) patch.inspectorWidth = Math.round(insp);
      const used =
        (st.leftPanel ? st.leftPanelWidth : 0) +
        (st.inspectorOpen ? (patch.inspectorWidth ?? st.inspectorWidth) : 0) +
        (st.chatOpen ? (patch.chatWidth ?? st.chatWidth) : 0) +
        RAIL +
        handles +
        MIN_CANVAS;
      if (st.leftPanel && used > window.innerWidth) {
        patch.leftPanelWidth = Math.max(
          180,
          st.leftPanelWidth - (used - window.innerWidth),
        );
      }
      if (Object.keys(patch).length) useDesktopStore.setState(patch);
    };
    clampLayout();
    window.addEventListener("resize", clampLayout);
    return () => window.removeEventListener("resize", clampLayout);
  }, [leftPanel, chatOpen, inspectorOpen, leftPanelWidth, chatWidth]);

  return (
    <div className="ds-root" data-testid="ds-main" data-editor="onlook-desktop">
      <TopBar />
      <div className="ds-body">
        <Rail />
        {leftPanel ? (
          <>
            <div
              style={{
                width: leftPanelWidth,
                flex: "0 0 auto",
                height: "100%",
                display: "flex",
                minHeight: 0,
                minWidth: 0,
              }}
              data-testid="sidebar"
            >
              <RegionErrorBoundary region="sidebar">
                <div style={{ width: "100%", display: "flex", minHeight: 0, minWidth: 0 }}>
                  <LeftPanel />
                </div>
              </RegionErrorBoundary>
            </div>
            <ResizeHandle edge="right" onDrag={onLeftResize} testId="resize-left-panel" />
          </>
        ) : null}
        <RegionErrorBoundary region="canvas">
          <Canvas />
        </RegionErrorBoundary>
        {inspectorOpen ? (
          <>
            <ResizeHandle edge="left" onDrag={onInspectorResize} testId="resize-inspector" />
            <RegionErrorBoundary region="inspector">
              <InspectorPanel />
            </RegionErrorBoundary>
          </>
        ) : null}
        {chatOpen ? (
          <>
            <ResizeHandle edge="left" onDrag={onChatResize} testId="resize-chat" />
            <RegionErrorBoundary region="chat">
              <ChatPanel width={chatWidth} />
            </RegionErrorBoundary>
          </>
        ) : null}
      </div>
      <ProductOverlays />
    </div>
  );
}

export function DesktopMain() {
  useEffect(() => {
    (window as unknown as { __FE_DESKTOP_STORE__?: typeof useDesktopStore }).__FE_DESKTOP_STORE__ =
      useDesktopStore;
    bootPluginDataProbe();
    const teardown = installProductBridge();
    return teardown;
  }, []);
  return (
    <LocaleProvider initial="zh">
      <Shell />
    </LocaleProvider>
  );
}

export default DesktopMain;
