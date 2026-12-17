/** Demo project seed — mirrors fixtures/sample-kit for the editor chrome. */

export interface EditorNode {
  id: string;
  name: string;
  kind: "frame" | "component" | "text" | "div" | "image";
  annotated: boolean;
  readonly?: boolean;
  className: string;
  props?: Record<string, string | boolean | number>;
  children?: EditorNode[];
  text?: string;
  width?: number;
  height?: number;
  opacity?: number;
  padding?: number;
  margin?: number;
  bg?: string;
  display?: "block" | "flex" | "grid" | "none";
}

export interface BrandToken {
  name: string;
  value: string;
  kind: "color" | "font" | "radius";
}

export interface ProjectFile {
  path: string;
  kind: "file" | "folder";
  children?: ProjectFile[];
  content?: string;
}

export const SAMPLE_FILE = "src/components/SampleBoard.tsx";

export const SAMPLE_TSX = `/* @frontendengineer: pageId=sample-board */
import { Button } from "src/components/ui/button";

export function SampleBoard() {
  return (
    <div className="relative flex flex-col gap-4 p-6" data-page="sample-board">
      {/* @frontendengineer: locked shapeId=btn-main level=L0 immutable basis */}
      {/* @frontendengineer: editable prop=variant */}
      {/* @frontendengineer: slot name=label */}
      <Button data-fe-id={"btn-main"} label="Continue" variant="solid" />
      <div data-fe-id={"badge-1"} data-fe-unannotated="true" className="inline-flex h-6 w-16 items-center justify-center rounded bg-zinc-200 text-xs">
        Badge
      </div>
      <div data-fe-id={"plain-div"} data-fe-unannotated="true" className="h-20 w-50 rounded border border-dashed border-zinc-400/60 bg-zinc-50/40 opacity-70" />
    </div>
  );
}
`;

export const BUTTON_TSX = `/* @frontendengineer: locked immutable basis */
/* @frontendengineer: editable prop=variant */
/* @frontendengineer: slot name=label */
export function Button(props: {
  label: string;
  variant?: "solid" | "outline";
}) {
  const cls = props.variant === "outline"
    ? "border border-zinc-300 bg-white text-zinc-900"
    : "bg-zinc-900 text-white";
  return <button className={"inline-flex h-10 items-center rounded-lg px-4 font-semibold " + cls}>{props.label}</button>;
}
`;

export const SAMPLE_TREE: EditorNode = {
  id: "frame-hero",
  name: "Sample Board",
  kind: "frame",
  annotated: false,
  className: "relative flex flex-col gap-4 p-6",
  display: "flex",
  padding: 24,
  bg: "#ffffff",
  width: 820,
  height: 480,
  opacity: 100,
  children: [
    {
      id: "btn-main",
      name: "Button",
      kind: "component",
      annotated: true,
      className: "",
      props: { label: "Continue", variant: "solid" },
      width: 120,
      height: 40,
      opacity: 100,
      bg: "#18181b",
      display: "flex",
      padding: 0,
      margin: 0,
    },
    {
      id: "badge-1",
      name: "Badge",
      kind: "component",
      annotated: false,
      className: "inline-flex h-6 w-16 items-center justify-center rounded bg-zinc-200 text-xs",
      text: "Badge",
      width: 64,
      height: 24,
      opacity: 100,
      bg: "#e4e4e7",
      display: "flex",
    },
    {
      id: "plain-div",
      name: "Unannotated Card",
      kind: "div",
      annotated: false,
      className:
        "h-20 w-50 rounded border border-dashed border-zinc-400/60 bg-zinc-50/40 opacity-70",
      width: 200,
      height: 80,
      opacity: 70,
      bg: "#f4f4f5",
      display: "block",
      padding: 0,
      margin: 0,
    },
  ],
};

export const BRAND_TOKENS: BrandToken[] = [
  { name: "--background", value: "#0f0f10", kind: "color" },
  { name: "--foreground", value: "#ececef", kind: "color" },
  { name: "--accent", value: "#3ecf8e", kind: "color" },
  { name: "--primary", value: "#5b8def", kind: "color" },
  { name: "--danger", value: "#e5484d", kind: "color" },
  { name: "--radius-md", value: "8px", kind: "radius" },
  { name: "--font-sans", value: "IBM Plex Sans", kind: "font" },
  { name: "--font-mono", value: "IBM Plex Mono", kind: "font" },
];

export const SAMPLE_IMAGES = [
  { id: "img-1", name: "hero.png", w: 1200, h: 800 },
  { id: "img-2", name: "avatar.jpg", w: 256, h: 256 },
  { id: "img-3", name: "logo.svg", w: 128, h: 32 },
];

export const SAMPLE_BRANCHES = [
  { id: "main", name: "main", current: true },
  { id: "feat-annotate", name: "feat/annotate-props", current: false },
  { id: "fix-sync", name: "fix/sync-echo", current: false },
];

export const SAMPLE_PAGES = [
  { id: "sample-board", name: "Sample Board", path: "/sample" },
  { id: "home", name: "Home", path: "/" },
  { id: "pricing", name: "Pricing", path: "/pricing" },
];

export const FILE_TREE: ProjectFile[] = [
  {
    path: "src",
    kind: "folder",
    children: [
      {
        path: "src/components",
        kind: "folder",
        children: [
          {
            path: SAMPLE_FILE,
            kind: "file",
            content: SAMPLE_TSX,
          },
          {
            path: "src/components/ui",
            kind: "folder",
            children: [
              {
                path: "src/components/ui/button.tsx",
                kind: "file",
                content: BUTTON_TSX,
              },
              {
                path: "src/components/ui/badge.tsx",
                kind: "file",
                content: `export function Badge({ children }: { children: string }) {\n  return <span className="rounded bg-zinc-200 px-2 text-xs">{children}</span>;\n}\n`,
              },
            ],
          },
        ],
      },
      {
        path: "src/app",
        kind: "folder",
        children: [
          {
            path: "src/app/page.tsx",
            kind: "file",
            content: `import { SampleBoard } from "../components/SampleBoard";\nexport default function Page() {\n  return <SampleBoard />;\n}\n`,
          },
        ],
      },
    ],
  },
  {
    path: "package.json",
    kind: "file",
    content: `{\n  "name": "sample-kit",\n  "private": true\n}\n`,
  },
];

export function flattenNodes(root: EditorNode): EditorNode[] {
  const out: EditorNode[] = [root];
  for (const c of root.children ?? []) out.push(...flattenNodes(c));
  return out;
}

export function flattenFiles(nodes: ProjectFile[]): ProjectFile[] {
  const out: ProjectFile[] = [];
  for (const n of nodes) {
    out.push(n);
    if (n.children) out.push(...flattenFiles(n.children));
  }
  return out;
}
