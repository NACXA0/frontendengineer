import { describe, expect, it } from "vitest";
import {
  buildCommit,
  pickWinner,
  rotateAuditIfNeeded,
  shouldApplyRemote,
  shouldCommit,
  SYNC_AUDIT_MAX_BYTES,
  syncAuditPath,
} from "./protocol.js";
import { applyContractUpdate } from "./liveSync.js";
import { reconcileOrphans } from "../orphan.js";
import { computeFreshness } from "../freshness.js";
import { afterAnnotation, buildLossReport, suggestReduction } from "../lossReport.js";
import { emptyMetrics, rates } from "../metrics.js";

describe("sync protocol", () => {
  it("suppresses echo from self", () => {
    expect(
      shouldApplyRemote(
        {
          origin: "editor",
        },
        "editor",
      ),
    ).toBe(false);
    expect(shouldApplyRemote({ origin: "penpot" }, "editor")).toBe(true);
  });

  it("last-write-wins by version", () => {
    expect(
      pickWinner(
        { version: 1, timestamp: "2026-01-01T00:00:00.000Z", value: "a" },
        { version: 2, timestamp: "2026-01-01T00:00:01.000Z", value: "b" },
      ),
    ).toBe("b");
  });

  it("commit granularity", () => {
    expect(shouldCommit("text-blur", "blur")).toBe(true);
    expect(shouldCommit("text-blur")).toBe(false);
    expect(shouldCommit("drag-end", "pointerup")).toBe(true);
  });

  it("rotates audit over 5MB", () => {
    expect(SYNC_AUDIT_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(syncAuditPath("/proj")).toContain(".frontendengineer");
    const big = "x".repeat(SYNC_AUDIT_MAX_BYTES + 10);
    const r = rotateAuditIfNeeded(big);
    expect(r.rotated).toBe(true);
    expect(r.content).toBe("");
  });

  it("live sync applies remote contract field", () => {
    const msg = buildCommit(
      "penpot",
      "s1",
      "editableProps.variant",
      "outline",
      2,
      "2026-01-01T00:00:00.000Z",
      "tok",
    );
    const r = applyContractUpdate(
      { annotations: {}, fieldValues: {} },
      msg,
      "editor",
      { contractField: true },
    );
    expect(r.kind).toBe("applied");
  });

  it("non-contract asks confirm", () => {
    const msg = buildCommit(
      "penpot",
      "s1",
      "structure",
      1,
      1,
      "2026-01-01T00:00:00.000Z",
      "tok2",
    );
    const r = applyContractUpdate(
      { annotations: {}, fieldValues: {} },
      msg,
      "editor",
      { contractField: false },
    );
    expect(r.kind).toBe("confirm");
  });
});

describe("orphan / freshness / loss / metrics", () => {
  it("marks stale and recovers by fingerprint", () => {
    const orphans = reconcileOrphans(
      new Set(["new-id"]),
      [
        { codeNodeId: "c1", contractId: "gone", fingerprint: "fp1" },
        { codeNodeId: "c2", contractId: "gone2" },
      ],
      new Map([["new-id", "fp1"]]),
    );
    expect(orphans.find((o) => o.codeNodeId === "c1")?.status).toBe("recovered");
    expect(orphans.find((o) => o.codeNodeId === "c2")?.status).toBe("stale");
  });

  it("freshness states", () => {
    expect(
      computeFreshness({
        designContractHash: "a",
        codeContractHash: "a",
        lastSyncedDesignHash: "a",
        lastSyncedCodeHash: "a",
      }),
    ).toBe("synced");
    expect(
      computeFreshness({
        designContractHash: "b",
        codeContractHash: "a",
        lastSyncedDesignHash: "a",
        lastSyncedCodeHash: "a",
      }),
    ).toBe("design-changed");
  });

  it("loss report converges after annotate", () => {
    const report = buildLossReport([
      {
        shapeId: "x",
        severity: "suggest-annotate",
        code: "div",
        detail: "can be Button",
      },
    ]);
    const next = afterAnnotation(report, "x");
    expect(suggestReduction(next)).toBe(1);
  });

  it("metrics rates", () => {
    const m = emptyMetrics();
    m.firstWritebackAttempts = 2;
    m.firstWritebackCompletions = 1;
    expect(rates(m).firstWritebackRate).toBe(0.5);
  });
});
