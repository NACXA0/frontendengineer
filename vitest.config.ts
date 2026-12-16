import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "frontendengineer-core": path.resolve(__dirname, "packages/core/src/index.ts"),
    },
  },
  test: {
    include: ["packages/**/*.test.ts", "fixtures/**/*.test.ts"],
    testTimeout: 30000,
  },
});
