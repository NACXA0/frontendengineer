import { createRoot, type Root } from "react-dom/client";
import { DesktopMain } from "../desktop/DesktopMain.js";

/** Primary mount: Onlook Desktop (main) layout. No v1 / Webflow fallback shell. */
function mount(host: HTMLElement): Root {
  const root = createRoot(host);
  root.render(<DesktopMain />);
  return root;
}

const el = document.getElementById("fe-onlook-root");
if (el) {
  mount(el);
}

declare global {
  interface Window {
    __FE_EDITOR_BOOT__?: (api: { mountEditor: (host: HTMLElement) => void }) => void;
  }
}

window.__FE_EDITOR_BOOT__?.({
  mountEditor(host) {
    mount(host);
  },
});
