import { describe, expect, it } from "vitest";
import { codeTargetForComponent, shouldSkipConvert } from "./codeTarget.js";

describe("codeTarget", () => {
  it("matches page-export ui path layout", () => {
    const t = codeTargetForComponent("Button");
    expect(t.file).toBe("src/components/ui/button.tsx");
    expect(t.exportName).toBe("Button");
  });

  it("skips already associated nodes", () => {
    expect(shouldSkipConvert(new Set(["btn-main"]), "btn-main")).toBe(true);
    expect(shouldSkipConvert(new Set(["btn-main"]), "other")).toBe(false);
  });
});
