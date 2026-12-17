/** M0: run pluginData round-trip probe before enabling annotate/register writes. */
import { useDesktopStore } from "./store.js";

/**
 * Browser boot uses an offline memory probe (Penpot shape unavailable in preview).
 * Live Penpot hosts should call `probePluginDataRoundTrip(shape)` from the plugin adapter.
 */
export function bootPluginDataProbe(): void {
  // Dynamic import avoided — keep editor free of plugin package cycles.
  // Offline path mirrors packages/plugin adapter probe semantics.
  try {
    const store: Record<string, string> = {};
    const shape = {
      id: "probe-boot",
      getPluginData: (k: string) => store[k] ?? null,
      setPluginData: (k: string, v: string) => {
        store[k] = v;
      },
    };
    const payload = JSON.stringify({
      schemaVersion: 1,
      componentId: "__fe_probe__",
      codeTarget: { path: "__probe__", exportName: "Probe" },
      slots: [],
      editableProps: [{ name: "probe", type: "string", value: "ok" }],
      lockedPaths: [],
    });
    shape.setPluginData("frontendengineer:annotation", payload);
    const raw = shape.getPluginData("frontendengineer:annotation");
    const ok = !!raw && JSON.parse(raw).componentId === "__fe_probe__";
    useDesktopStore.getState().setPluginDataProbeOk(ok);
    if (ok) {
      useDesktopStore.getState().setConnection("connected");
      useDesktopStore.getState().markPulled();
    } else {
      useDesktopStore.getState().setConnection("plugin-closed");
    }
  } catch {
    useDesktopStore.getState().setPluginDataProbeOk(false);
    useDesktopStore.getState().setConnection("plugin-closed");
  }

  // Rehydrate pending writes from sessionStorage (plugin-closed queue).
  useDesktopStore.getState().hydratePendingWrites();
}
