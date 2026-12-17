/** Canonical Tailwind class order for compare + write-back. */
export function normalizeClassNames(input: string | string[]): string {
  const tokens = (Array.isArray(input) ? input : input.split(/\s+/))
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = [...new Set(tokens)];
  unique.sort((a, b) => a.localeCompare(b));
  return unique.join(" ");
}
