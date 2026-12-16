const DROP = new Set(["author", "updatedBy", "updatedAt", "roundTripCount"]);

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      if (DROP.has(key)) continue;
      out[key] = sortKeys(obj[key]);
    }
    return out;
  }
  return value;
}

/** Deterministic JSON for idempotent compile input. */
export function canonicalize(input: unknown): string {
  return JSON.stringify(sortKeys(input));
}

export function canonicalizeObject<T>(input: T): T {
  return JSON.parse(canonicalize(input)) as T;
}
