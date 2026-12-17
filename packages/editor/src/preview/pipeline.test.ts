import { describe, expect, it } from "vitest";
import { compilePreview } from "./pipeline.js";

describe("preview pipeline", () => {
  it("compiles entry and relative imports", () => {
    const result = compilePreview({
      entryPath: "App.tsx",
      assets: [
        {
          path: "App.tsx",
          source: `import { Child } from "./Child";\nexport function App(){ return <Child />; }\n`,
        },
        {
          path: "Child.tsx",
          source: `export function Child(){ return <div>ok</div>; }\n`,
        },
      ],
      registered: {
        react: "/vendor/react.js",
        "react-dom": "/vendor/react-dom.js",
        "react/jsx-runtime": "/vendor/jsx.js",
      },
    });
    expect(result.js.length).toBeGreaterThan(0);
    expect(result.errors.filter((e) => e.specifier === "lodash")).toHaveLength(0);
  });

  it("reports unregistered npm import with line", () => {
    const result = compilePreview({
      entryPath: "App.tsx",
      assets: [
        {
          path: "App.tsx",
          source: `import x from "lodash";\nexport const a = x;\n`,
        },
      ],
      registered: { react: "/vendor/react.js" },
    });
    expect(result.errors.some((e) => e.specifier === "lodash" && e.line >= 1)).toBe(true);
  });
});
