import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  countExportClicksFromHome,
  createInitialModel,
  editorHasWritableBuffer,
  renderShell,
} from "../packages/plugin/src/ui/shell.js";
import {
  applyBoxPatch,
  applyLibraryOverride,
  demoBoxTree,
  findBox,
  patchToPenpotUpdate,
  vscodeFileUrl,
} from "../packages/plugin/src/ui/boxEdit.js";
import { effectiveUiLibrary, vscodeFileUrl as coreVscodeUrl } from "../packages/core/src/sourceJump.js";
import { VIEWPORT_LIST, VIEWPORTS } from "../packages/plugin/src/viewports.js";
import { assertLoopback, tokensEqual, zipPathSafe } from "../packages/cli/src/security.js";
import { pushAudit, type DaemonState } from "../packages/cli/src/daemon.js";

describe("UI + runtime", () => {
  it("default shell is Onlook Desktop editor host", () => {
    const html = renderShell(createInitialModel());
    expect(html).toContain('data-testid="fe-onlook-root"');
    expect(html).toContain("/vendor/fe-onlook-editor.js");
    expect(html).toContain("/vendor/fe-onlook-editor.css");
    expect(html).toContain('data-fe-shell="onlook"');
    expect(html).not.toContain('data-testid="rail-navigator"');
    expect(editorHasWritableBuffer(html)).toBe(false);
  });

  it("legacy Webflow shell still available when useReactEditor=false", () => {
    const previewModel = createInitialModel();
    previewModel.useReactEditor = false;
    previewModel.viewMode = "preview";
    const preview = renderShell(previewModel);
    expect(preview).toContain('data-testid="tab-preview"');
    expect(preview).toContain('data-testid="tab-edit"');
    expect(preview).toContain('data-mode="preview"');
    expect(preview).toContain('data-testid="preview"');
    expect(preview).toContain('data-testid="edit-side"');
    expect(preview).toMatch(/data-testid="edit-side"[^>]*\bhidden\b/);
    expect(preview).not.toContain('data-testid="code-mirror"');
    expect(preview).toContain('data-testid="export"');
    expect(preview).toContain("fe-box");
    expect(preview).toContain("data-fe-file=");
    expect(editorHasWritableBuffer(preview)).toBe(false);

    const editModel = createInitialModel();
    editModel.useReactEditor = false;
    editModel.viewMode = "edit";
    editModel.sideTab = "component";
    editModel.leftPanel = "navigator";
    editModel.selectedId = "hero";
    editModel.boxes = demoBoxTree();
    editModel.workspaceRoot = "/proj";
    const edit = renderShell(editModel);
    expect(edit).toContain('data-mode="edit"');
    expect(edit).toContain("is-selected");
    expect(edit).not.toMatch(/data-testid="edit-side"[^>]*\bhidden\b/);
    expect(edit).toContain('data-testid="outline"');
    expect(edit).toContain('data-testid="rail-add"');
    expect(edit).toContain('data-testid="rail-pages"');
    expect(edit).toContain('data-testid="rail-navigator"');
    expect(edit).toContain('data-testid="rail-components"');
    expect(edit).toContain('data-testid="rail-variables"');
    expect(edit).toContain('data-testid="rail-selectors"');
    expect(edit).toContain('data-testid="rail-assets"');
    expect(edit).toContain('data-testid="rail-libraries"');
    expect(edit).toContain('data-testid="left-panel"');
    expect(edit).toContain('data-testid="panel-add"');
    expect(edit).toContain('data-testid="panel-pages"');
    expect(edit).toContain('data-testid="panel-components"');
    expect(edit).toContain('data-testid="panel-variables"');
    expect(edit).toContain('data-testid="panel-selectors"');
    expect(edit).toContain('data-testid="panel-assets"');
    expect(edit).toContain('data-testid="panel-libraries"');
    expect(edit).toContain('data-testid="panel-component"');
    expect(edit).toContain('data-testid="side-outline"');
    expect(edit).toContain('data-testid="side-component"');
    expect(edit).toContain('data-testid="node-source"');
    expect(edit).toContain('data-testid="node-source-copy"');
    expect(edit).toContain("data-readonly=\"true\"");
    expect(edit).toContain("@fe immutable");
    expect(edit).toContain("@fe prop");
    expect(edit).toContain('data-testid="open-source"');
    expect(edit).toContain('data-testid="library-override"');
    expect(edit).toContain('data-testid="seg-display"');
    expect(edit).toContain('data-testid="seg-direction"');
    expect(edit).toContain('data-testid="prop-style"');
    expect(edit).toContain('data-testid="prop-attrs"');
    expect(edit).toContain('data-testid="prop-events"');
    expect(edit).toContain(">样式<");
    expect(edit).toContain(">设置<");
    expect(edit).toContain(">交互<");
    expect(edit).toContain('data-testid="locale-toggle"');
    expect(edit).toContain('data-testid="asset-upload"');
    expect(edit).toContain('data-testid="asset-drop"');
    expect(edit).toContain('data-testid="panel-style"');
    expect(edit).toContain('data-testid="panel-attrs"');
    expect(edit).toContain('data-testid="panel-events"');
    expect(edit).toContain('data-testid="ix-element"');
    expect(edit).toContain('data-testid="ix-page"');
    expect(edit).toContain('data-testid="page-event-add"');
    expect(edit).toContain('data-testid="sec-layout"');
    expect(edit).toContain('data-testid="sec-spacing"');
    expect(edit).toContain('data-testid="sec-size"');
    expect(edit).toContain('data-testid="sec-typography"');
    expect(edit).toContain('data-testid="sec-backgrounds"');
    expect(edit).toContain('data-testid="sec-borders"');
    expect(edit).toContain('data-testid="sec-effects"');
    expect(edit).toContain('data-testid="html-tag"');
    expect(edit).toContain('<option value="div"');
    expect(edit).toContain('<option value="button"');
    expect(edit).toContain('<option value="img"');
    expect(edit).toContain("data-fe-props=");
    expect(edit).toContain('name="x"');
    expect(edit).toMatch(/name="width"[^>]*value="358"/);
    expect(edit).toContain('data-testid="unit-width"');
    expect(edit).toContain('data-testid="overflow-pop"');
    expect(edit).toContain('data-testid="box-size-pop"');
    expect(edit).toContain("EyeOpenIcon");
    expect(edit).toContain("BoxModelIcon");
    expect(edit).toContain('name="marT"');
    expect(edit).toContain('name="opacity"');
    expect(edit).toContain("fe-outline-twist");
    expect(edit).toContain("/vendor/interact.min.js");
    expect(edit).toContain("vscode://file");
    expect(edit).toContain('data-testid="binding-name"');
    expect(edit).toContain('data-testid="tag-badge"');
    expect(edit).toContain("元素触发");
    expect(edit).toContain("页面触发");
    expect(edit).toContain('data-testid="library-picker"');
    expect(edit).toContain('data-testid="lib-search"');
    expect(edit).toContain('data-testid="color-bg"');
    expect(edit).toContain('data-testid="color-text"');
    expect(edit).not.toContain("确认改动");
    expect(edit).toContain('data-show-for="h1,h2,h3,h4,h5,h6,p,span,a,button');
    expect(editorHasWritableBuffer(edit)).toBe(false);

    const ctaModel = { ...editModel, selectedId: "cta" };
    const cta = renderShell(ctaModel);
    expect(cta).toContain("@fe content");
    expect(cta).toContain("Get started");

    expect(countExportClicksFromHome()).toBe(1);
    expect(preview).toContain(String(VIEWPORTS.phoneSE));
    expect(VIEWPORT_LIST).toEqual(
      expect.arrayContaining([375, 390, 414, 640, 1024, 1280, 1440]),
    );
  });

  it("box patch updates tree and maps to Penpot shape update", () => {
    const tree = demoBoxTree();
    const next = applyBoxPatch(tree, {
      nodeId: "hero",
      width: 400,
      gap: 24,
      padding: { top: 8, right: 8, bottom: 8, left: 8 },
    });
    const hero = findBox(next, "hero");
    expect(hero?.width).toBe(400);
    expect(hero?.gap).toBe(24);
    expect(hero?.padding?.top).toBe(8);
    const update = patchToPenpotUpdate({
      nodeId: "hero",
      width: 400,
      display: "flex",
      direction: "column",
      gap: 24,
      padding: { top: 8, right: 8, bottom: 8, left: 8 },
    });
    expect(update).toEqual({
      id: "hero",
      width: 400,
      layout: "flex",
      layoutFlexDir: "column",
      layoutGap: { rowGap: 24, columnGap: 24 },
      layoutPadding: { p1: 8, p2: 8, p3: 8, p4: 8 },
    });
  });

  it("libraryOverride and vscode jump helpers", () => {
    const tree = applyLibraryOverride(demoBoxTree(), "cta", "none");
    expect(findBox(tree, "cta")?.libraryOverride).toBe("none");
    expect(
      effectiveUiLibrary({ uiLibrary: "radix" } as never, { libraryOverride: "none" }),
    ).toBe("none");
    expect(effectiveUiLibrary({ uiLibrary: "radix" } as never, {})).toBe("radix");
    expect(vscodeFileUrl("packages/a.ts", 12, "/ws")).toBe("vscode://file/ws/packages/a.ts:12");
    expect(coreVscodeUrl("/abs/x.ts", 3)).toBe("vscode://file/abs/x.ts:3");
  });

  it("shell css has no bare layout px and dirty highlight", () => {
    const css = fs.readFileSync(
      path.join(__dirname, "../packages/plugin/src/ui/shell.css"),
      "utf8",
    );
    expect(css).not.toMatch(/\d+px/);
    expect(css).toContain(".is-dirty");
    expect(css).toContain("#c62828");
    expect(css).toContain(".fe-prop-tab");
  });

  it("html catalog covers base tags", async () => {
    const {
      HTML_TAGS,
      EVENT_TYPES,
      STYLE_SECTION_SHOW_FOR,
      STYLE_FIELDS_BY_SECTION,
      SETTINGS_BY_TAG,
      isTextishTag,
    } = await import("../packages/plugin/src/ui/htmlCatalog.js");
    expect(HTML_TAGS).toEqual(
      expect.arrayContaining(["div", "span", "a", "button", "img", "input", "form", "table"]),
    );
    expect(EVENT_TYPES).toEqual(expect.arrayContaining(["click", "submit", "change"]));
    expect(STYLE_SECTION_SHOW_FOR.typography).toContain("h1");
    expect(STYLE_SECTION_SHOW_FOR.typography).not.toContain("img");
    expect(STYLE_FIELDS_BY_SECTION.layout).toContain("display");
    expect(SETTINGS_BY_TAG.a?.some((f) => f.name === "href")).toBe(true);
    expect(SETTINGS_BY_TAG.img?.some((f) => f.name === "src")).toBe(true);
    expect(isTextishTag("p")).toBe(true);
    expect(isTextishTag("img")).toBe(false);
    expect(demoBoxTree().tag).toBe("section");
    expect(findBox(demoBoxTree(), "cta")?.tag).toBe("button");
    expect(findBox(demoBoxTree(), "cta")?.events?.[0]?.type).toBe("click");
  });

  it("adapters and node source annotations", async () => {
    const { RADIX_ADAPTER, parseAdapterJson, registerAdapter, listAdapters } = await import(
      "../packages/plugin/src/ui/adapters.js"
    );
    const { buildNodeSource } = await import("../packages/plugin/src/ui/nodeSource.js");
    expect(RADIX_ADAPTER.components.some((c) => c.name === "Button")).toBe(true);
    const custom = parseAdapterJson(
      JSON.stringify({
        id: "demo-lib",
        name: "Demo",
        importFrom: "demo",
        components: [{ name: "X", tag: "div", fields: [{ name: "size", label: "尺寸", type: "text" }] }],
      }),
    );
    registerAdapter(custom);
    expect(listAdapters().some((a) => a.id === "demo-lib")).toBe(true);
    const src = buildNodeSource(findBox(demoBoxTree(), "cta")!, { projectUiLibrary: "radix" });
    expect(src).toContain("@fe immutable");
    expect(src).toContain("@fe prop");
    expect(src).toContain("@fe content");
  });

  it("ui libraries searchable and color swatches", async () => {
    const { UI_LIBRARIES, searchUiLibraries } = await import(
      "../packages/plugin/src/ui/uiLibraries.js"
    );
    const { COLOR_SWATCHES, toHexColor } = await import(
      "../packages/plugin/src/ui/colorSwatches.js"
    );
    expect(UI_LIBRARIES.length).toBeGreaterThan(10);
    expect(searchUiLibraries("ant").some((l) => l.id === "antd")).toBe(true);
    expect(searchUiLibraries("radix").some((l) => l.id === "radix")).toBe(true);
    expect(COLOR_SWATCHES.some((s) => s.id === "blue")).toBe(true);
    expect(toHexColor("#abc")).toBe("#aabbcc");
    expect(toHexColor("rgb(20, 110, 245)")).toBe("#146ef5");
  });

  it("security: loopback, token compare, zip path", () => {
    expect(() => assertLoopback("0.0.0.0")).toThrow();
    expect(() => assertLoopback("127.0.0.1")).not.toThrow();
    expect(tokensEqual("abcd", "abcd")).toBe(true);
    expect(tokensEqual("abcd", "abce")).toBe(false);
    expect(zipPathSafe("../x")).toBe(false);
    expect(zipPathSafe("src/a.tsx")).toBe(true);
  });

  it("long-run audit cap 50", () => {
    const state: DaemonState = {
      protocol: 1,
      port: 1,
      token: "t",
      pid: 1,
      audits: [],
      undo: [],
      helloFails: 0,
      pausedUntil: 0,
    };
    for (let i = 0; i < 100; i++) pushAudit(state, { i });
    expect(state.audits.length).toBeLessThanOrEqual(50);
  });
});
