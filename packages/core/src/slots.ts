import type { IrNode } from "./types.js";

export type G8Choice = "carousel" | "stack" | "keep";

export interface SlotKit {
  id: string;
  slots: Array<{ name: string; childPrefix: string }>;
  editableProps: string[];
}

export const SLOT_KITS: SlotKit[] = [
  { id: "Carousel", slots: [{ name: "images", childPrefix: "slot:images" }], editableProps: ["loop"] },
  { id: "CardGrid", slots: [{ name: "items", childPrefix: "slot:items" }], editableProps: ["columns"] },
  {
    id: "TabBar",
    slots: [{ name: "tabs", childPrefix: "slot:tab" }],
    editableProps: ["orientation", "defaultValue"],
  },
  {
    id: "MediaHero",
    slots: [
      { name: "media", childPrefix: "slot:media" },
      { name: "heading", childPrefix: "slot:heading" },
    ],
    editableProps: [],
  },
  {
    id: "FormField",
    slots: [],
    editableProps: ["required", "disabled", "label"],
  },
];

/** G8: carousel code is forbidden until choice === carousel. */
export function canEmitCarousel(choice: G8Choice | null | undefined): boolean {
  return choice === "carousel";
}

export function buildCarouselProps(
  choice: G8Choice,
  images: Array<{ url: string }>,
): { component: string; props: { images: string[] } } | null {
  if (!canEmitCarousel(choice)) return null;
  return {
    component: "Carousel",
    props: { images: images.map((i) => i.url) },
  };
}

export function detectOverlapGroup(nodes: IrNode[]): boolean {
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]!;
      const b = nodes[j]!;
      const x1 = Math.max(a.rect.x, b.rect.x);
      const y1 = Math.max(a.rect.y, b.rect.y);
      const x2 = Math.min(a.rect.x + a.rect.width, b.rect.x + b.rect.width);
      const y2 = Math.min(a.rect.y + a.rect.height, b.rect.y + b.rect.height);
      if (x2 > x1 && y2 > y1) return true;
    }
  }
  return false;
}
