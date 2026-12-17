/**
 * Tiny shared helpers for UI render modules — kept separate so the
 * string-escape + locale-aware label functions are reachable from
 * panel renderers without depending on shell.ts (which would create
 * a cycle: shell -> panel -> shell).
 */

/** HTML-attribute-safe escape (matches shell.ts local `escape`). */
export function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type Locale = "zh" | "en";

export function isLocale(v: unknown): v is Locale {
  return v === "zh" || v === "en";
}

/** Pick a localized string from a zh/en pair. */
export function loc(zh: string, en: string, locale: Locale): string {
  return locale === "en" ? en : zh;
}
