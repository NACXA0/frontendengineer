/**
 * Penpot pluginData read/write for contract annotations.
 * Penpot API surface only lives in adapter (A-C2).
 */

import {
  ANNOTATION_NAMESPACE,
  migrateAnnotation,
  type ComponentAnnotation,
} from "frontendengineer-core";

/** Minimal shape surface used by the probe and live sync. */
export interface PluginDataShape {
  id: string;
  name?: string;
  type?: string;
  /** Penpot pluginData get/set if available on the runtime object. */
  getPluginData?: (key: string) => string | null | undefined;
  setPluginData?: (key: string, value: string) => void;
  getPluginDataKeys?: () => string[];
  /** Some hosts expose a map instead of getters. */
  pluginData?: Record<string, string>;
  component?: { id?: string; mainInstance?: boolean; isMainInstance?: boolean };
  isComponent?: boolean;
  isMainComponent?: boolean;
  mainComponent?: PluginDataShape | null;
  children?: PluginDataShape[];
}

export const PLUGIN_DATA_KEY = `${ANNOTATION_NAMESPACE}:annotation`;

export function readAnnotationFromShape(shape: PluginDataShape): ComponentAnnotation | null {
  const raw = readRawPluginData(shape, PLUGIN_DATA_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return migrateAnnotation(parsed);
  } catch {
    return null;
  }
}

export function writeAnnotationToShape(
  shape: PluginDataShape,
  annotation: ComponentAnnotation,
): { ok: true } | { ok: false; reason: string } {
  if (!canWritePluginData(shape)) {
    return { ok: false, reason: "shape does not support setPluginData" };
  }
  const payload = JSON.stringify(annotation);
  if (shape.setPluginData) {
    shape.setPluginData(PLUGIN_DATA_KEY, payload);
  } else if (shape.pluginData) {
    shape.pluginData[PLUGIN_DATA_KEY] = payload;
  }
  return { ok: true };
}

export function readRawPluginData(shape: PluginDataShape, key: string): string | null {
  if (typeof shape.getPluginData === "function") {
    const v = shape.getPluginData(key);
    return v == null || v === "" ? null : String(v);
  }
  if (shape.pluginData && key in shape.pluginData) {
    return shape.pluginData[key] ?? null;
  }
  return null;
}

export function canWritePluginData(shape: PluginDataShape): boolean {
  return typeof shape.setPluginData === "function" || !!shape.pluginData;
}

export function isMainComponentShape(shape: PluginDataShape): boolean {
  if (shape.isMainComponent) return true;
  if (shape.component?.isMainInstance) return true;
  if (shape.component?.mainInstance) return true;
  return false;
}

/**
 * Instance inherits annotation from its main component when present.
 * Instances never get their own write target in the sync protocol.
 */
export function resolveAnnotationForShape(
  shape: PluginDataShape,
  mainById: Map<string, PluginDataShape>,
): { annotation: ComponentAnnotation | null; readonly: boolean; mainId?: string } {
  const own = readAnnotationFromShape(shape);
  if (isMainComponentShape(shape)) {
    return { annotation: own, readonly: false, mainId: shape.id };
  }

  const mainId = shape.component?.id;
  if (mainId) {
    const main = mainById.get(mainId) ?? shape.mainComponent ?? null;
    if (main) {
      return {
        annotation: readAnnotationFromShape(main),
        readonly: true,
        mainId: main.id,
      };
    }
  }

  return { annotation: own, readonly: true };
}

/** In-memory fake for unit tests and offline probe matrix. */
export function createMemoryShape(
  partial: Partial<PluginDataShape> & { id: string },
): PluginDataShape {
  const store: Record<string, string> = { ...(partial.pluginData ?? {}) };
  return {
    ...partial,
    id: partial.id,
    pluginData: store,
    getPluginData: (key: string) => store[key] ?? null,
    setPluginData: (key: string, value: string) => {
      store[key] = value;
    },
    getPluginDataKeys: () => Object.keys(store),
  };
}
