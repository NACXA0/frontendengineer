/** Popular UI library catalog for Settings → 组件库 (searchable). */

export interface UiLibraryMeta {
  id: string;
  name: string;
  /** Short blurb shown in picker. */
  blurb: string;
  /** Search keywords. */
  tags: string[];
  /** Group for filters. */
  group: "project" | "headless" | "react" | "vue" | "css" | "mobile";
}

export const UI_LIBRARIES: readonly UiLibraryMeta[] = [
  {
    id: "inherit",
    name: "继承项目默认",
    blurb: "使用项目配置的 UI 库",
    tags: ["inherit", "default", "项目"],
    group: "project",
  },
  {
    id: "none",
    name: "原生 HTML",
    blurb: "不绑定组件库，输出语义化标签",
    tags: ["html", "native", "none", "原生"],
    group: "project",
  },
  {
    id: "radix",
    name: "Radix UI",
    blurb: "无样式无障碍原语",
    tags: ["radix", "headless", "a11y", "react"],
    group: "headless",
  },
  {
    id: "shadcn",
    name: "shadcn/ui",
    blurb: "Radix + Tailwind 可复制组件",
    tags: ["shadcn", "radix", "tailwind", "react"],
    group: "react",
  },
  {
    id: "mui",
    name: "Material UI",
    blurb: "Google Material Design",
    tags: ["mui", "material", "react", "google"],
    group: "react",
  },
  {
    id: "antd",
    name: "Ant Design",
    blurb: "企业级中后台组件",
    tags: ["antd", "ant", "design", "react", "企业"],
    group: "react",
  },
  {
    id: "chakra",
    name: "Chakra UI",
    blurb: "简洁可组合的 React 组件",
    tags: ["chakra", "react"],
    group: "react",
  },
  {
    id: "mantine",
    name: "Mantine",
    blurb: "功能完整的 React 组件库",
    tags: ["mantine", "react", "hooks"],
    group: "react",
  },
  {
    id: "arco",
    name: "Arco Design",
    blurb: "字节跳动企业级设计体系",
    tags: ["arco", "bytedance", "react", "vue"],
    group: "react",
  },
  {
    id: "nextui",
    name: "NextUI",
    blurb: "现代美观的 React 组件",
    tags: ["nextui", "heroui", "react", "tailwind"],
    group: "react",
  },
  {
    id: "daisyui",
    name: "DaisyUI",
    blurb: "Tailwind 语义化组件类",
    tags: ["daisy", "daisyui", "tailwind", "css"],
    group: "css",
  },
  {
    id: "bootstrap",
    name: "Bootstrap",
    blurb: "经典响应式 CSS 框架",
    tags: ["bootstrap", "css"],
    group: "css",
  },
  {
    id: "element-plus",
    name: "Element Plus",
    blurb: "Vue 3 桌面端组件库",
    tags: ["element", "element-plus", "vue"],
    group: "vue",
  },
  {
    id: "naive-ui",
    name: "Naive UI",
    blurb: "Vue 3 类型友好组件",
    tags: ["naive", "vue"],
    group: "vue",
  },
  {
    id: "vuetify",
    name: "Vuetify",
    blurb: "Vue Material Design",
    tags: ["vuetify", "vue", "material"],
    group: "vue",
  },
  {
    id: "antd-mobile",
    name: "Ant Design Mobile",
    blurb: "移动端 React 组件",
    tags: ["antd", "mobile", "react"],
    group: "mobile",
  },
  {
    id: "nutui",
    name: "NutUI",
    blurb: "京东风格移动端组件",
    tags: ["nutui", "jd", "mobile", "vue"],
    group: "mobile",
  },
] as const;

export type UiLibraryId = (typeof UI_LIBRARIES)[number]["id"];

export function findUiLibrary(id: string | null | undefined): UiLibraryMeta | undefined {
  if (!id || id === "") return UI_LIBRARIES.find((l) => l.id === "inherit");
  return UI_LIBRARIES.find((l) => l.id === id);
}

export function searchUiLibraries(query: string): UiLibraryMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...UI_LIBRARIES];
  return UI_LIBRARIES.filter((lib) => {
    const hay = `${lib.id} ${lib.name} ${lib.blurb} ${lib.tags.join(" ")} ${lib.group}`.toLowerCase();
    return hay.includes(q);
  });
}

/** Map picker id → emit-compatible project library. */
export function toEmitUiLibrary(id: string | null | undefined): "radix" | "none" {
  if (!id || id === "inherit" || id === "") return "radix";
  if (id === "none") return "none";
  if (id === "radix" || id === "shadcn") return "radix";
  return "none";
}
