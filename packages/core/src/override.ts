export interface OverrideEntry {
  path: string;
  from: string;
  to: string;
  inContract: boolean;
}

/** Contract-out changes sorted by path for idempotent panels. */
export function sortOverrides(entries: OverrideEntry[]): OverrideEntry[] {
  return [...entries].sort((a, b) => a.path.localeCompare(b.path));
}

export function lockedZoneHits(entries: OverrideEntry[]): OverrideEntry[] {
  return entries.filter((e) => !e.inContract);
}

export function selectionSubtreeIds(
  rootId: string,
  childrenOf: (id: string) => string[],
): string[] {
  const out: string[] = [];
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    out.push(id);
    stack.push(...childrenOf(id));
  }
  return out;
}
