import { describe, expect, it } from "vitest";
import {
  createSilentFailShape,
  probePluginDataOffline,
  probePluginDataRoundTrip,
} from "./pluginDataProbe.js";
import { createMemoryShape } from "./pluginData.js";

describe("pluginDataProbe", () => {
  it("passes offline memory round-trip", () => {
    const r = probePluginDataOffline();
    expect(r.ok).toBe(true);
    expect(r.schemaVersion).toBe(1);
  });

  it("fails when write is silently dropped", () => {
    const shape = createSilentFailShape("silent");
    const r = probePluginDataRoundTrip(shape);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/silent failure|empty/i);
  });

  it("passes on memory shape", () => {
    const shape = createMemoryShape({ id: "ok", isMainComponent: true });
    expect(probePluginDataRoundTrip(shape).ok).toBe(true);
  });
});
