import type { VirtualFile } from "frontendengineer-core";

function zipPathSafe(entry: string): boolean {
  const n = entry.replace(/\\/g, "/");
  if (n.includes("..")) return false;
  if (n.startsWith("/")) return false;
  return true;
}

/** Minimal zip-like payload for offline export in tests. */
export function filesToZipBytes(files: VirtualFile[]): Uint8Array {
  const parts: string[] = ["PK\u0003\u0004"];
  for (const f of files) {
    if (!zipPathSafe(f.path)) continue;
    parts.push(f.path, "\n", f.content, "\n");
  }
  return new TextEncoder().encode(parts.join(""));
}
