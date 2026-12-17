/**
 * M0 blocker — round-trip probe for Penpot pluginData.
 * Registration and live contract writes stay disabled until this passes.
 */
import {
  createAnnotation,
  ANNOTATION_SCHEMA_VERSION,
  type ComponentAnnotation,
} from "frontendengineer-core";
import {
  canWritePluginData,
  createMemoryShape,
  PLUGIN_DATA_KEY,
  readAnnotationFromShape,
  readRawPluginData,
  writeAnnotationToShape,
  type PluginDataShape,
} from "./pluginData.js";

export interface ProbeResult {
  ok: boolean;
  reason?: string;
  schemaVersion?: number;
}

const PROBE_MARK = "__fe_probe__";

/**
 * Write a sentinel annotation, read it back, and verify schemaVersion + payload.
 * Call against a live Penpot shape when available; otherwise use createMemoryShape in tests.
 */
export function probePluginDataRoundTrip(shape: PluginDataShape): ProbeResult {
  if (!canWritePluginData(shape)) {
    return { ok: false, reason: "shape has no pluginData writer" };
  }

  const sentinel = createAnnotation({
    componentId: PROBE_MARK,
    codeTarget: { path: "__probe__", exportName: "Probe" },
    slots: [],
    editableProps: [{ name: "probe", type: "string", value: "ok" }],
    lockedPaths: [],
  });

  const wrote = writeAnnotationToShape(shape, sentinel);
  if (!wrote.ok) {
    return { ok: false, reason: wrote.reason };
  }

  const raw = readRawPluginData(shape, PLUGIN_DATA_KEY);
  if (!raw) {
    return { ok: false, reason: "write appeared to succeed but read returned empty (silent failure)" };
  }

  const read = readAnnotationFromShape(shape);
  if (!read) {
    return { ok: false, reason: "stored payload is not a valid annotation" };
  }
  if (read.schemaVersion !== ANNOTATION_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: `schemaVersion mismatch: got ${read.schemaVersion}, expected ${ANNOTATION_SCHEMA_VERSION}`,
      schemaVersion: read.schemaVersion,
    };
  }
  if (read.componentId !== PROBE_MARK) {
    return { ok: false, reason: "round-trip corrupted componentId" };
  }

  return { ok: true, schemaVersion: read.schemaVersion };
}

/** Offline probe used at editor boot when Penpot shape is unavailable. */
export function probePluginDataOffline(): ProbeResult {
  return probePluginDataRoundTrip(createMemoryShape({ id: "probe-offline", isMainComponent: true }));
}

/** Detect silent-failure hosts that accept setPluginData but never persist. */
export function createSilentFailShape(id: string): PluginDataShape {
  return {
    id,
    setPluginData: () => {
      /* pretend success */
    },
    getPluginData: () => null,
  };
}

export type { ComponentAnnotation };
