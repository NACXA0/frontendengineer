import type { IrDocument, Profile, ProjectConfig, Registry } from "frontendengineer-core";
import profileJson from "./profile.default.json";

export const defaultProfile = profileJson as Profile;

export function baseConfig(overrides: Partial<ProjectConfig> = {}): ProjectConfig {
  return {
    schemaVersion: 1,
    aliases: { components: "src/components" },
    registry: ".frontendengineer/registry.json",
    uiLibrary: "radix",
    iconLibrary: "lucide",
    fontsDir: "fonts",
    daemon: { port: 0 },
    httpApi: { enabled: false },
    ...overrides,
  };
}

export function emptyRegistry(): Registry {
  return { schemaVersion: 1, shapes: {}, components: {}, libraries: { detected: [] } };
}

export function flexDoc(): IrDocument {
  return {
    schemaVersion: 1,
    pageId: "Home",
    viewport: { width: 1440, dpr: 2 },
    nodes: [
      {
        id: "root",
        type: "frame",
        name: "Home",
        rect: { x: 0, y: 0, width: 1440, height: 900 },
        childrenIds: ["child"],
        layout: {
          type: "flex",
          direction: "row",
          gap: { row: 16, column: 16 },
          alignItems: "center",
          justifyContent: "start",
          padding: { top: 16, right: 16, bottom: 16, left: 16 },
        },
        fills: [{ kind: "solid", token: "color.bg" }],
      },
      {
        id: "child",
        type: "text",
        name: "Title",
        rect: { x: 16, y: 16, width: 200, height: 40 },
        childrenIds: [],
        text: {
          runs: [{ text: "Hello", colorToken: "color.fg", fontSize: 16 }],
          align: "left",
        },
      },
    ],
  };
}

export function freeCanvasDoc(): IrDocument {
  return {
    schemaVersion: 1,
    pageId: "Free",
    viewport: { width: 1440, dpr: 2 },
    nodes: [
      {
        id: "p",
        type: "frame",
        rect: { x: 0, y: 0, width: 400, height: 400 },
        childrenIds: ["a", "b"],
      },
      {
        id: "a",
        type: "frame",
        rect: { x: 10, y: 10, width: 100, height: 40 },
        childrenIds: [],
        fills: [{ kind: "solid", token: "color.a" }],
      },
      {
        id: "b",
        type: "frame",
        rect: { x: 10, y: 60, width: 100, height: 40 },
        childrenIds: [],
        fills: [{ kind: "solid", token: "color.b" }],
      },
    ],
  };
}

export function l4Doc(): IrDocument {
  return {
    schemaVersion: 1,
    pageId: "Decor",
    viewport: { width: 800, dpr: 2 },
    nodes: [
      {
        id: "blob",
        type: "path",
        rect: { x: 0, y: 0, width: 80, height: 80 },
        childrenIds: [],
        boolOp: "union",
        svgMarkup: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"/>',
      },
    ],
  };
}
