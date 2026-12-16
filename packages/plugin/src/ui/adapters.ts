/**
 * Adapter manifests — describe component params for Settings + @fe prop comments.
 * Custom adapters are the same shape as the built-in Radix one.
 */

export type AdapterFieldType = "text" | "number" | "boolean" | "enum";

export interface AdapterField {
  name: string;
  label: string;
  type: AdapterFieldType;
  options?: { value: string; label: string }[];
}

export interface AdapterComponent {
  name: string;
  /** HTML tag used when placing this component */
  tag: string;
  fields: AdapterField[];
}

export interface AdapterManifest {
  id: string;
  name: string;
  importFrom: string;
  components: AdapterComponent[];
}

export const RADIX_ADAPTER: AdapterManifest = {
  id: "radix",
  name: "Radix Themes",
  importFrom: "@radix-ui/themes",
  components: [
    {
      name: "Button",
      tag: "button",
      fields: [
        {
          name: "variant",
          label: "变体 variant",
          type: "enum",
          options: [
            { value: "solid", label: "实心 solid" },
            { value: "soft", label: "柔和 soft" },
            { value: "outline", label: "描边 outline" },
            { value: "ghost", label: "幽灵 ghost" },
          ],
        },
        {
          name: "size",
          label: "尺寸 size",
          type: "enum",
          options: [
            { value: "1", label: "小 1" },
            { value: "2", label: "中 2" },
            { value: "3", label: "大 3" },
          ],
        },
      ],
    },
    {
      name: "Text",
      tag: "p",
      fields: [
        {
          name: "size",
          label: "字号 size",
          type: "enum",
          options: [
            { value: "2", label: "2" },
            { value: "3", label: "3" },
            { value: "4", label: "4" },
          ],
        },
        { name: "weight", label: "字重 weight", type: "text" },
      ],
    },
  ],
};

export const NONE_ADAPTER: AdapterManifest = {
  id: "none",
  name: "无组件库",
  importFrom: "",
  components: [],
};

const registry: AdapterManifest[] = [RADIX_ADAPTER, NONE_ADAPTER];

export function listAdapters(): AdapterManifest[] {
  return [...registry];
}

export function findAdapter(id: string | null | undefined): AdapterManifest | undefined {
  if (!id || id === "inherit") return undefined;
  return registry.find((a) => a.id === id);
}

/** Register a custom adapter (same shape as built-in). Replaces same id. */
export function registerAdapter(manifest: AdapterManifest): void {
  const i = registry.findIndex((a) => a.id === manifest.id);
  if (i >= 0) registry[i] = manifest;
  else registry.push(manifest);
}

export function parseAdapterJson(raw: string): AdapterManifest {
  const data = JSON.parse(raw) as AdapterManifest;
  if (!data?.id || !data?.name || !Array.isArray(data.components)) {
    throw new Error("invalid adapter manifest");
  }
  return data;
}

export function findAdapterComponent(
  adapterId: string | null | undefined,
  tag: string,
): AdapterComponent | undefined {
  const ad = findAdapter(adapterId) ?? RADIX_ADAPTER;
  return ad.components.find((c) => c.tag === tag);
}
