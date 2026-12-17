/**
 * Left panel — Files, Artifacts (Onlook), Components (blank-slot), Code.
 * Components uses ArtifactSidebar chrome; no standing product explainer.
 */
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { EditorView } from "@codemirror/view";
import { ChevronDown, ChevronRight, PackagePlus, Plus, Search } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import {
  allComponents,
  LUCIDE_ICONS,
  mintComponentHtml,
  mintIconHtml,
  type CatalogComponent,
} from "../../seams/desktop/componentCatalog.js";
import {
  codeMirrorProductExtensions,
  lineRangeToPositions,
  setHighlightEffect,
} from "../../seams/desktop/sourceMapDesktop.js";
import { RegionErrorBoundary } from "./ErrorBoundary.js";
import { FileArborist, OutlineArborist } from "./ArboristTrees.js";
import { ResizeHandle } from "./ResizeHandle.js";

const darkTheme = EditorView.theme({
  "&": { color: "#e4e4e7", backgroundColor: "transparent", height: "100%" },
  ".cm-content": { caretColor: "#3FA4FF" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    border: "none",
    color: "#71717a",
  },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "rgba(255,255,255,0.04)" },
});

function FoldSection({
  id,
  label,
  open,
  onToggle,
  trailing,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  onToggle: () => void;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="ds-comp-section" data-testid={`fold-${id}`}>
      <button type="button" className="ds-section-label ds-fold-toggle" onClick={onToggle}>
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <span style={{ flex: 1, textAlign: "left" }}>{label}</span>
        {trailing}
      </button>
      {open ? children : null}
    </div>
  );
}

export function LeftPanel() {
  const { t } = useI18n();
  const leftPanel = useDesktopStore((s) => s.leftPanel);
  if (!leftPanel) return null;

  const view =
    leftPanel === "help" || leftPanel === "pages" || leftPanel === null ? "designs" : leftPanel;

  const title =
    view === "designs"
      ? t("rail.files")
      : view === "artifacts"
        ? t("rail.artifacts")
        : view === "components"
          ? t("rail.components")
          : t("rail.code");

  return (
    <aside className="ds-side" data-testid="ds-left-panel" data-view={view} data-fe-keep-selection>
      {view === "designs" ? <div className="ds-side-head">{title}</div> : null}
      <div className={`ds-side-body ${view === "code" ? "is-flush" : ""}`}>
        <RegionErrorBoundary region={view}>
          {view === "designs" && <DesignsView />}
          {view === "artifacts" && <ArtifactsView />}
          {view === "components" && <ComponentsView />}
          {view === "code" && <CodeView />}
        </RegionErrorBoundary>
      </div>
    </aside>
  );
}

function DesignsView() {
  const { t } = useI18n();
  const nodes = useDesktopStore((s) => s.nodes);
  const selected = useDesktopStore((s) => s.selectedNodeId);
  const selectNode = useDesktopStore((s) => s.selectNode);
  const pages = useDesktopStore((s) => s.pages);
  const currentPageId = useDesktopStore((s) => s.currentPageId);
  const setCurrentPage = useDesktopStore((s) => s.setCurrentPage);
  const outline = useDesktopStore((s) => s.frameOutline);
  const selectedDomId = useDesktopStore((s) => s.selectedDom?.domId ?? null);
  const selectDom = useDesktopStore((s) => s.setSelectedDom);
  const renderRoot = useDesktopStore((s) => s.renderRoot);
  const setRenderRoot = useDesktopStore((s) => s.setRenderRoot);
  const registered = useDesktopStore((s) => s.registeredComponents);

  return (
    <div data-testid="ds-designs" className="ds-designs">
      <div className="ds-section">
        <div className="ds-section-label">{t("rail.pages")}</div>
        {pages.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`ds-list-item ${currentPageId === p.id && renderRoot.kind === "page" ? "is-selected" : ""}`}
            onClick={() => {
              setCurrentPage(p.id);
              setRenderRoot({ kind: "page", id: p.id });
            }}
          >
            <span className="ds-list-main">{p.name}</span>
            <span className="ds-list-meta">{p.path}</span>
          </button>
        ))}
      </div>
      <div className="ds-section">
        <div className="ds-section-label">{t("empty.designs")}</div>
        {nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`ds-list-item ${selected === n.id ? "is-selected" : ""}`}
            data-testid={`ds-design-${n.id}`}
            onClick={() => selectNode(n.id)}
          >
            <span className="ds-list-main" style={{ textTransform: "capitalize" }}>
              {n.kind}
            </span>
            <span className="ds-list-meta">{n.name}</span>
          </button>
        ))}
      </div>
      <div className="ds-section">
        <div className="ds-section-label">{t("rail.outline")}</div>
        {registered.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`ds-list-item ${renderRoot.kind === "main" && renderRoot.id === c.id ? "is-selected" : ""}`}
            data-testid={`ds-main-${c.id}`}
            onClick={() => setRenderRoot({ kind: "main", id: c.id })}
          >
            <span className="ds-list-main">{c.name}</span>
            <span className="ds-list-meta">{t("grain.main")}</span>
          </button>
        ))}
        {outline.length === 0 ? (
          <p className="ds-artifacts-empty">{t("rail.outline.empty")}</p>
        ) : (
          <OutlineArborist
            rows={outline}
            selectedId={selectedDomId}
            onSelect={(row) => {
              selectDom({
                domId: row.id,
                tagName: row.tag,
                rect: { top: 0, left: 0, width: 0, height: 0 },
              });
              if (row.kind === "instance") {
                setRenderRoot({ kind: "instance", id: row.id, mainId: row.mainId });
              }
            }}
            onReorder={(next, move) => {
              useDesktopStore.getState().setFrameOutline(next);
              const frameId = useDesktopStore.getState().selectedNodeId;
              window.dispatchEvent(
                new CustomEvent("fe-dom-move", {
                  detail: {
                    frameId,
                    domId: move.domId,
                    parentId: move.parentId,
                    index: move.index,
                  },
                }),
              );
            }}
          />
        )}
      </div>
    </div>
  );
}

function ArtifactsView() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const nodes = useDesktopStore((s) => s.nodes);
  const selectNode = useDesktopStore((s) => s.selectNode);
  const addNode = useDesktopStore((s) => s.addNode);
  const pan = useDesktopStore((s) => s.pan);
  const scale = useDesktopStore((s) => s.scale);

  const artifacts = useMemo(() => nodes.filter((n) => n.kind === "artifact"), [nodes]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return artifacts;
    return artifacts.filter((a) => a.name.toLowerCase().includes(q));
  }, [artifacts, query]);

  const createArtifact = () => {
    const n = artifacts.length + 1;
    addNode({
      id: `artifact-${Math.random().toString(36).slice(2, 8)}`,
      kind: "artifact",
      name: t("canvas.artifact.newName", { n }),
      x: (200 - pan.x) / scale,
      y: (160 - pan.y) / scale,
      width: 280,
      height: 180,
    });
  };

  return (
    <div className="ds-artifacts" data-testid="artifact-sidebar">
      <div className="ds-artifacts-head">
        <strong>{t("rail.artifacts")}</strong>
        {/* Artifacts = Onlook sketches/mocks on the canvas — not the UI component catalog. */}
        <button
          type="button"
          className="ds-btn ghost"
          aria-label={t("artifact.library.new")}
          title={t("artifact.library.new")}
          data-testid="artifact-sidebar-new"
          onClick={createArtifact}
        >
          <Plus size={14} />
        </button>
      </div>
      <div className="ds-artifacts-search">
        <Search size={14} aria-hidden />
        <input
          className="ds-input"
          value={query}
          maxLength={200}
          placeholder={t("artifact.library.search")}
          aria-label={t("artifact.library.search")}
          data-testid="artifact-sidebar-search"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              if (query) setQuery("");
              else (e.target as HTMLInputElement).blur();
            }
          }}
        />
      </div>
      <div className="ds-artifacts-list" data-testid="artifact-library-list">
        {shown.length === 0 ? (
          <p className="ds-artifacts-empty" role="status">
            {query.trim()
              ? t("artifact.library.noResults", { query: query.trim() })
              : t("artifact.library.empty")}
          </p>
        ) : (
          <div className="ds-artifacts-grid">
            {shown.map((a) => (
              <button
                key={a.id}
                type="button"
                className="ds-artifact-card"
                data-testid="artifact-library-record"
                data-artifact-id={a.id}
                onClick={() => selectNode(a.id)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/x-fe-tool", "artifact");
                  e.dataTransfer.setData("application/x-fe-artifact-id", a.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
              >
                <div className="ds-artifact-thumb" aria-hidden>
                  <span>{a.name.slice(0, 1).toUpperCase()}</span>
                </div>
                <span className="ds-artifact-title">{a.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function setDragPayload(e: DragEvent, html: string, id: string) {
  e.dataTransfer.setData("application/x-fe-component-html", html);
  e.dataTransfer.setData("application/x-fe-component-id", id);
  e.dataTransfer.setData("text/html", html);
  e.dataTransfer.effectAllowed = "copy";
  window.dispatchEvent(new CustomEvent("fe-component-drag", { detail: { html, id } }));
}

function ComponentsView() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customHtml, setCustomHtml] = useState("");
  const [customList, setCustomList] = useState<CatalogComponent[]>([]);
  // Onlook ArtifactSidebar pattern: search-first; keep catalog folds closed until needed.
  const [folds, setFolds] = useState<Record<string, boolean>>({
    registered: true,
    radix: false,
    lucide: false,
    variables: false,
    selectors: false,
    assets: false,
    adapters: false,
  });
  const searching = query.trim().length > 0;
  const registered = useDesktopStore((s) => s.registeredComponents);
  const setRenderRoot = useDesktopStore((s) => s.setRenderRoot);
  const appendChangeset = useDesktopStore((s) => s.appendChangeset);
  const probeOk = useDesktopStore((s) => s.pluginDataProbeOk);
  const designVariables = useDesktopStore((s) => s.designVariables);
  const classSelectors = useDesktopStore((s) => s.classSelectors);
  const assets = useDesktopStore((s) => s.assets);
  const adapters = useDesktopStore((s) => s.adapters);
  const assetsView = useDesktopStore((s) => s.assetsView);
  const setAssetsView = useDesktopStore((s) => s.setAssetsView);

  const toggleFold = (id: string) => setFolds((f) => ({ ...f, [id]: !f[id] }));

  const comps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [...allComponents(), ...customList];
    if (!q) return base;
    return base.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.library.includes(q) ||
        c.tags.some((tag) => tag.includes(q)),
    );
  }, [query, customList]);

  const icons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LUCIDE_ICONS;
    return LUCIDE_ICONS.filter(
      (i) => i.name.toLowerCase().includes(q) || i.library.includes(q),
    );
  }, [query]);

  const addCustom = () => {
    const name = customName.trim() || "Custom";
    const html = customHtml.trim();
    if (!html) return;
    const id = `custom-${Math.random().toString(36).slice(2, 8)}`;
    setCustomList((prev) => [
      ...prev,
      {
        id,
        library: "custom",
        name,
        tags: ["custom", "npm"],
        width: 160,
        height: 40,
        html: html.includes("data-fe-id")
          ? html
          : html.replace(/^<(\w+)/, `<$1 data-fe-id="" data-fe-comp="${id}"`),
      },
    ]);
    appendChangeset({
      id: `cs-${Date.now()}`,
      kind: "import",
      summary: `Import custom/npm fragment “${name}”`,
      paths: ["annotations.json"],
      at: Date.now(),
    });
    setCustomName("");
    setCustomHtml("");
    setCustomOpen(false);
  };

  const insertIntoFrame = (html: string) => {
    window.dispatchEvent(
      new CustomEvent("fe-component-insert", {
        detail: { html, point: { x: 48, y: 48 } },
      }),
    );
  };

  return (
    <div className="ds-components" data-testid="component-sidebar">
      <div className="ds-artifacts-head">
        <strong>{t("rail.components")}</strong>
        <button
          type="button"
          className="ds-btn ghost"
          aria-label={t("components.custom.add")}
          title={t("components.import.menu")}
          data-testid="component-sidebar-plus"
          onClick={() => setCustomOpen((v) => !v)}
        >
          <Plus size={14} />
        </button>
      </div>
      <p className="ds-panel-caption" data-testid="components-vs-artifacts">
        {t("components.vsArtifacts")}
      </p>
      {customOpen ? (
        <div className="ds-comp-import" data-testid="component-import-popover">
          <button
            type="button"
            className="ds-list-item"
            data-testid="component-import-design"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("fe-import-design"));
              setCustomOpen(false);
            }}
          >
            {t("components.import.design")}
          </button>
          <button
            type="button"
            className="ds-list-item"
            data-testid="component-import-file"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("fe-import-component"));
              setCustomOpen(false);
            }}
          >
            {t("components.import.file")}
          </button>
          <div className="ds-comp-section">
            <div className="ds-section-label">{t("components.import.npm")}</div>
            <input
              className="ds-input"
              style={{ marginBottom: "0.375rem" }}
              placeholder={t("components.custom.name")}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              data-testid="component-custom-name"
            />
            <textarea
              className="ds-chat-input"
              rows={3}
              placeholder={t("components.custom.html")}
              value={customHtml}
              onChange={(e) => setCustomHtml(e.target.value)}
              data-testid="component-custom-html"
            />
            <button
              type="button"
              className="ds-btn"
              style={{ marginTop: "0.375rem" }}
              onClick={addCustom}
              data-testid="component-custom-add"
            >
              <PackagePlus size={14} />
              {t("components.custom.add")}
            </button>
          </div>
        </div>
      ) : null}
      <div className="ds-artifacts-search">
        <Search size={14} aria-hidden />
        <input
          className="ds-input"
          value={query}
          maxLength={200}
          placeholder={t("components.search")}
          aria-label={t("components.search")}
          data-testid="component-sidebar-search"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="ds-artifacts-list">
        {searching ? (
          <div className="ds-comp-section" data-testid="component-search-results">
            <div className="ds-section-label">
              {t("components.search.results", { n: comps.length + icons.length })}
            </div>
            <div className="ds-comp-grid" data-testid="component-library-list">
              {comps.map((c) => (
                <CompCard
                  key={c.id}
                  name={c.name}
                  lib={c.library}
                  preview={c.name.slice(0, 1)}
                  onDragStart={(e) => setDragPayload(e, mintComponentHtml(c), c.id)}
                  onClick={() => insertIntoFrame(mintComponentHtml(c))}
                />
              ))}
              {icons.map((icon) => (
                <CompCard
                  key={icon.id}
                  name={icon.name}
                  lib="lucide"
                  previewHtml={mintIconHtml(icon)}
                  onDragStart={(e) => setDragPayload(e, mintIconHtml(icon), icon.id)}
                  onClick={() => insertIntoFrame(mintIconHtml(icon))}
                />
              ))}
            </div>
            {comps.length + icons.length === 0 ? (
              <p className="ds-artifacts-empty">{t("components.search.empty", { query: query.trim() })}</p>
            ) : null}
          </div>
        ) : null}

        {!searching ? (
        <FoldSection
          id="registered"
          label={t("components.registered")}
          open={folds.registered !== false}
          onToggle={() => toggleFold("registered")}
        >
          {registered.length === 0 ? (
            <p className="ds-artifacts-empty">{t("components.registered.empty")}</p>
          ) : (
            <div className="ds-comp-grid">
              {registered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="ds-comp-card"
                  data-testid={`registered-${c.id}`}
                  disabled={!probeOk && c.needsAnnotate}
                  title={!probeOk && c.needsAnnotate ? t("probe.blocked") : c.name}
                  onClick={() => {
                    setRenderRoot({ kind: "main", id: c.id });
                    const base = c.codePath.split("#")[0] ?? c.codePath;
                    const file = base.endsWith(".tsx") ? base : `${base}.tsx`;
                    useDesktopStore.getState().jumpToCode(file, 1, 20);
                  }}
                >
                  <div className="ds-comp-preview" aria-hidden>
                    {c.name.slice(0, 1)}
                  </div>
                  <span className="ds-comp-name">{c.name}</span>
                  <span className="ds-comp-lib">{c.codePath}</span>
                </button>
              ))}
            </div>
          )}
        </FoldSection>
        ) : null}

        {!searching ? (
          <>
        <FoldSection
          id="radix"
          label={t("components.radix")}
          open={!!folds.radix}
          onToggle={() => toggleFold("radix")}
        >
          <div className="ds-comp-grid" data-testid="component-library-list">
            {comps
              .filter((c) => c.library === "radix" || c.library === "native")
              .map((c) => (
                <CompCard
                  key={c.id}
                  name={c.name}
                  lib={c.library}
                  preview={c.name.slice(0, 1)}
                  onDragStart={(e) => setDragPayload(e, mintComponentHtml(c), c.id)}
                  onClick={() => insertIntoFrame(mintComponentHtml(c))}
                />
              ))}
            {comps
              .filter((c) => c.library === "custom")
              .map((c) => (
                <CompCard
                  key={c.id}
                  name={c.name}
                  lib="custom"
                  preview="+"
                  onDragStart={(e) => setDragPayload(e, mintComponentHtml(c), c.id)}
                  onClick={() => insertIntoFrame(mintComponentHtml(c))}
                />
              ))}
          </div>
        </FoldSection>

        <FoldSection
          id="lucide"
          label={t("components.lucide")}
          open={!!folds.lucide}
          onToggle={() => toggleFold("lucide")}
        >
          <div className="ds-comp-grid">
            {icons.map((icon) => (
              <CompCard
                key={icon.id}
                name={icon.name}
                lib="lucide"
                previewHtml={mintIconHtml(icon)}
                onDragStart={(e) => setDragPayload(e, mintIconHtml(icon), icon.id)}
                onClick={() => insertIntoFrame(mintIconHtml(icon))}
              />
            ))}
          </div>
        </FoldSection>

        <FoldSection
          id="variables"
          label={t("components.variables")}
          open={!!folds.variables}
          onToggle={() => toggleFold("variables")}
        >
          <div data-testid="component-variables">
            {designVariables.map((v) => (
              <div key={v.id} className="ds-list-item" style={{ cursor: "default" }}>
                <span className="ds-list-main">{v.name}</span>
                <span className="ds-list-meta">{v.value}</span>
              </div>
            ))}
          </div>
        </FoldSection>

        <FoldSection
          id="selectors"
          label={t("components.selectors")}
          open={!!folds.selectors}
          onToggle={() => toggleFold("selectors")}
        >
          <div data-testid="component-selectors">
            {classSelectors.map((s) => (
              <div key={s.id} className="ds-list-item" style={{ cursor: "default" }}>
                <span className="ds-list-main">{s.name}</span>
                <span className="ds-list-meta">{s.count}</span>
              </div>
            ))}
          </div>
        </FoldSection>

        <FoldSection
          id="assets"
          label={t("components.assets")}
          open={!!folds.assets}
          onToggle={() => toggleFold("assets")}
          trailing={
            <span
              role="group"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              style={{ display: "inline-flex", gap: "0.25rem" }}
            >
              <button
                type="button"
                className={`ds-btn ghost ${assetsView === "grid" ? "is-active" : ""}`}
                data-testid="assets-view-grid"
                onClick={() => setAssetsView("grid")}
              >
                {t("components.assets.grid")}
              </button>
              <button
                type="button"
                className={`ds-btn ghost ${assetsView === "list" ? "is-active" : ""}`}
                data-testid="assets-view-list"
                onClick={() => setAssetsView("list")}
              >
                {t("components.assets.list")}
              </button>
            </span>
          }
        >
          <div
            className={assetsView === "grid" ? "ds-comp-grid" : undefined}
            data-testid="component-assets"
          >
            {assets.map((a) =>
              assetsView === "grid" ? (
                <div key={a.id} className="ds-comp-card" style={{ cursor: "default" }}>
                  <div className="ds-comp-preview" aria-hidden>
                    {a.kind === "svg" ? "◇" : "▣"}
                  </div>
                  <span className="ds-comp-name">{a.name}</span>
                  <span className="ds-comp-lib">{a.kind}</span>
                </div>
              ) : (
                <div key={a.id} className="ds-list-item" style={{ cursor: "default" }}>
                  <span className="ds-list-main">{a.name}</span>
                  <span className="ds-list-meta">{a.kind}</span>
                </div>
              ),
            )}
          </div>
        </FoldSection>

        <FoldSection
          id="adapters"
          label={t("components.adapters")}
          open={!!folds.adapters}
          onToggle={() => toggleFold("adapters")}
        >
          <p className="ds-artifacts-empty">{t("components.adapters.hint")}</p>
          <div className="ds-adapter-chips" data-testid="component-adapters">
            {adapters.map((a) => (
              <span
                key={a.id}
                className={`ds-adapter-chip ${a.enabled ? "is-on" : ""}`}
                data-testid={`adapter-${a.id}`}
              >
                {a.label}
              </span>
            ))}
          </div>
        </FoldSection>
          </>
        ) : null}
      </div>
    </div>
  );
}

function CompCard({
  name,
  lib,
  preview,
  previewHtml,
  onDragStart,
  onClick,
}: {
  name: string;
  lib: string;
  preview?: string;
  previewHtml?: string;
  onDragStart: (e: DragEvent) => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="ds-comp-card"
      data-testid="component-library-item"
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
      title={name}
    >
      {previewHtml ? (
        <div
          className="ds-comp-preview"
          aria-hidden
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      ) : (
        <div className="ds-comp-preview" aria-hidden>
          {preview}
        </div>
      )}
      <span className="ds-comp-name">{name}</span>
      <span className="ds-comp-lib">{lib}</span>
    </button>
  );
}

function CodeView() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const tabs = useDesktopStore((s) => s.codeTabs);
  const active = useDesktopStore((s) => s.activeCodePath);
  const buffers = useDesktopStore((s) => s.codeBuffers);
  const openFile = useDesktopStore((s) => s.openFile);
  const closeFile = useDesktopStore((s) => s.closeFile);
  const updateCode = useDesktopStore((s) => s.updateCode);
  const saveCode = useDesktopStore((s) => s.saveCode);
  const highlightRange = useDesktopStore((s) => s.codeHighlightRange);
  const codeTreeWidth = useDesktopStore((s) => s.codeTreeWidth);
  const setCodeTreeWidth = useDesktopStore((s) => s.setCodeTreeWidth);
  const buf = active ? buffers[active] : null;
  const cmRef = useRef<ReactCodeMirrorRef>(null);
  const cmExtensions = useMemo(
    () => [javascript({ jsx: true, typescript: true }), darkTheme, ...codeMirrorProductExtensions()],
    [],
  );

  useEffect(() => {
    const view = cmRef.current?.view;
    if (!view || !highlightRange || highlightRange.path !== active) return;
    const pos = lineRangeToPositions(view.state.doc, highlightRange.startLine, highlightRange.endLine);
    if (!pos) return;
    view.dispatch({
      effects: [
        setHighlightEffect.of(pos),
        EditorView.scrollIntoView(pos.from, { y: "center" }),
      ],
    });
  }, [highlightRange, active, buf?.content]);

  return (
    <div className="ds-code" data-testid="ds-code-panel">
      <div className="ds-code-tree" style={{ width: codeTreeWidth, flex: "0 0 auto" }}>
        <div className="ds-side-head" style={{ borderBottom: "none", paddingBottom: 0 }}>
          {t("rail.code")}
        </div>
        <div style={{ padding: "0 0.5rem 0.5rem" }}>
          <input
            className="ds-input"
            placeholder={t("code.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="ds-code-search"
          />
          <div style={{ marginTop: "0.5rem" }}>
            <FileArborist
              query={query}
              activePath={active}
              onOpen={openFile}
              height={320}
              width={Math.max(100, codeTreeWidth - 16)}
            />
          </div>
        </div>
      </div>
      <ResizeHandle
        edge="right"
        testId="resize-code-tree"
        onDrag={(delta) => setCodeTreeWidth(useDesktopStore.getState().codeTreeWidth + delta)}
      />
      <div className="ds-code-main">
        <div className="ds-tabs">
          {tabs.map((path) => (
            <button
              key={path}
              type="button"
              className={`ds-tab ${active === path ? "is-active" : ""}`}
              onClick={() => openFile(path)}
            >
              {path.split("/").pop()}
              {buffers[path]?.dirty ? " •" : ""}
              <span
                role="button"
                tabIndex={0}
                style={{ marginLeft: "0.375rem", opacity: 0.5 }}
                onClick={(e) => {
                  e.stopPropagation();
                  closeFile(path);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation();
                    closeFile(path);
                  }
                }}
              >
                ×
              </span>
            </button>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            padding: "0.375rem",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
            {active ?? t("code.empty")}
            {highlightRange
              ? ` · L${highlightRange.startLine}–${highlightRange.endLine}`
              : ""}
          </span>
          <button
            type="button"
            className="ds-btn"
            disabled={!buf?.dirty}
            onClick={() => saveCode()}
            data-testid="ds-code-save"
          >
            {t("code.save")}
          </button>
        </div>
        <div style={{ flex: 1, minHeight: 0, background: "var(--bg)" }} data-testid="ds-codemirror">
          {buf ? (
            <CodeMirror
              ref={cmRef}
              value={buf.content}
              height="100%"
              theme="dark"
              extensions={cmExtensions}
              onChange={(v) => active && updateCode(active, v)}
            />
          ) : (
            <div style={{ padding: "1rem", color: "var(--fg-dim)" }}>{t("code.empty")}</div>
          )}
        </div>
      </div>
    </div>
  );
}
