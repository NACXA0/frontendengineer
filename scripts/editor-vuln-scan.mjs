#!/usr/bin/env node
/**
 * editor-vuln-scan — run `npm audit` against the editor workspace (or the
 * whole monorepo when the editor is not yet a separate install) and write a
 * dated stub report to docs/editor/vuln-scan-YYYY-MM-DD.json.
 *
 * The stub is intentionally minimal — it records that the scan ran, the npm
 * audit exit code, the advisory counts if `npm audit --json` is available, and
 * a TODO for a human to triage any high/critical findings. We do NOT block CI
 * here; this script is for the weekly security cadence.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "docs", "editor");

function todayStamp() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function runNpmAudit() {
  try {
    const stdout = execFileSync(
      "npm",
      ["audit", "--json", "--workspace=@frontendengineer/editor"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    let parsed;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      parsed = { raw: stdout };
    }
    return { ok: true, json: parsed };
  } catch (err) {
    // npm audit exits non-zero when advisories exist; the JSON still lands on
    // stdout in modern npm. Capture what we can.
    const e = /** @type {any} */ (err);
    const stdout = e?.stdout ?? "";
    let parsed;
    try {
      parsed = stdout ? JSON.parse(stdout) : null;
    } catch {
      parsed = stdout ? { raw: stdout } : null;
    }
    return { ok: false, json: parsed, error: String(e?.message ?? e) };
  }
}

function summarize(auditJson) {
  if (!auditJson || typeof auditJson !== "object") return null;
  const meta = auditJson.metadata ?? {};
  const vulns = meta.vulnerabilities ?? {};
  return {
    total: typeof vulns.total === "number" ? vulns.total : null,
    critical: vulns.critical ?? 0,
    high: vulns.high ?? 0,
    moderate: vulns.moderate ?? 0,
    low: vulns.low ?? 0,
    info: vulns.info ?? 0,
  };
}

function ensureOutDir() {
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
}

function main() {
  ensureOutDir();
  const stamp = todayStamp();
  const outPath = path.join(outDir, `vuln-scan-${stamp}.json`);

  const audit = runNpmAudit();
  const summary = summarize(audit.json);

  const report = {
    schemaVersion: 1,
    date: stamp,
    tool: "npm audit",
    workspace: "@frontendengineer/editor",
    npmAuditOk: audit.ok,
    error: audit.error ?? null,
    summary,
    // Stub: triage checklist for the security cadence owner.
    triage: {
      todo: "Review any high/critical advisories against the editor dependency tree. Patch or document exceptions in this file.",
      reviewedBy: null,
      reviewedAt: null,
      exceptions: [],
    },
    raw: audit.json ?? null,
  };

  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(`wrote ${path.relative(root, outPath)}`);
  if (summary) {
    console.log(
      `summary: total=${summary.total} critical=${summary.critical} high=${summary.high} moderate=${summary.moderate} low=${summary.low}`,
    );
  } else {
    console.log("summary: unavailable (npm audit json missing or unparsable)");
  }
}

main();
