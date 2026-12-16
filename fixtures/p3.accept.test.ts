import { describe, expect, it } from "vitest";
import {
  applyDetectionImmutable,
  averageSsim,
  convertIcon,
  detectLibrary,
} from "frontendengineer-core";
import {
  claimTask,
  listPendingTasks,
  resolveTask,
  toolsList,
} from "../packages/cli/src/mcp.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("§23 knife 3", () => {
  it("MCP tools fixed list", () => {
    expect(toolsList().tools.map((t) => t.name)).toEqual([
      "list_pending_tasks",
      "read_task",
      "resolve_task",
      "read_registry",
      "write_binding",
      "report_audit",
    ]);
  });

  it("resolve path / drift / claim", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fe-pending-"));
    const id = "t1";
    fs.writeFileSync(
      path.join(dir, `${id}.json`),
      JSON.stringify({ id, fingerprint: "fp1" }),
    );
    claimTask(id, "client-a");
    expect(() => claimTask(id, "client-b")).toThrow(/task-claimed/);

    expect(
      resolveTask({
        pendingDir: dir,
        taskId: id,
        codePath: "../x.tsx",
        aliasesRoot: "src/components",
        currentFingerprint: "fp1",
      }).ok,
    ).toBe(false);

    expect(
      resolveTask({
        pendingDir: dir,
        taskId: id,
        codePath: "src/components/A.tsx",
        aliasesRoot: "src/components",
        currentFingerprint: "other",
      }),
    ).toEqual({ ok: false, code: "canvas-drift" });

    const ok = resolveTask({
      pendingDir: dir,
      taskId: id,
      codePath: "src/components/A.tsx",
      aliasesRoot: "src/components",
      currentFingerprint: "fp1",
    });
    expect(ok).toEqual({ ok: true });
    expect(listPendingTasks(dir)).toContain("t1");
  });

  it("library detect immutable + icon mapping", () => {
    const cfg = { uiLibrary: "radix" as const };
    const foreign = detectLibrary("material", "radix");
    expect(foreign.status).toBe("foreign");
    expect(applyDetectionImmutable(cfg, foreign).uiLibrary).toBe("radix");
    expect(detectLibrary("shadcn", "radix").status).toBe("match");

    expect(convertIcon("lucide", "remix", "Home", {})).toEqual({
      ok: false,
      reason: "no-mapping",
    });
    expect(convertIcon("lucide", "remix", "Home", { Home: "home-line" })).toEqual({
      ok: true,
      name: "home-line",
    });
  });

  it("SSIM below threshold still conceptually landable", () => {
    const low = averageSsim([0.5, 0.6, 0.7]);
    expect(low.passed).toBe(false);
    expect(low.average).toBeLessThan(0.9);
  });
});
