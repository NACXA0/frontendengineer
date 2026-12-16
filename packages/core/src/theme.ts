import type { Fill, Profile } from "./types.js";

const SPACING = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64];

export class ThemeBuilder {
  private vars = new Map<string, string>();
  private counter = 0;

  ensureColor(fill: Fill | undefined, role: string): string | null {
    if (!fill) return null;
    if (fill.kind === "solid") {
      if (fill.token) {
        const name = tokenToCssVar(fill.token);
        this.vars.set(name, `var(--${fill.token.replace(/\./g, "-")})`);
        // Prefer direct token name in @theme
        this.vars.set(fill.token.replace(/\./g, "-"), lookupOrPlaceholder(fill));
        return fill.token.replace(/\./g, "-");
      }
      if (fill.color) {
        const name = `auto-${role}-${this.counter++}`;
        this.vars.set(name, toCssColor(fill.color));
        return name;
      }
    }
    if (fill.kind === "gradient" && fill.stops) {
      const parts = fill.stops.map((s) => {
        const n = s.token
          ? s.token.replace(/\./g, "-")
          : (() => {
              const name = `auto-g-${this.counter++}`;
              this.vars.set(name, toCssColor(s.color ?? "#000000"));
              return name;
            })();
        if (s.token) this.vars.set(n, lookupOrPlaceholder({ token: s.token, color: s.color }));
        return `var(--${n}) ${Math.round(s.offset * 100)}%`;
      });
      return `linear-gradient(90deg, ${parts.join(", ")})`;
    }
    return null;
  }

  snapSpacing(value: number, profile: Profile): { classValue: string; outOfScale: boolean } {
    let best = SPACING[0]!;
    let bestDiff = Math.abs(value - best);
    for (const s of SPACING) {
      const d = Math.abs(value - s);
      if (d < bestDiff) {
        best = s;
        bestDiff = d;
      }
    }
    if (bestDiff <= profile.snapTolerancePx) {
      return { classValue: String(best), outOfScale: false };
    }
    return { classValue: `[${Math.round(value)}px]`, outOfScale: true };
  }

  toCss(): string {
    const lines = ["@theme {"];
    for (const [k, v] of [...this.vars.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      lines.push(`  --${k}: ${v};`);
    }
    lines.push("}");
    return lines.join("\n") + "\n";
  }
}

function tokenToCssVar(token: string): string {
  return token.replace(/\./g, "-");
}

function lookupOrPlaceholder(fill: { color?: string; token?: string }): string {
  if (fill.color) return toCssColor(fill.color);
  return "canvastext";
}

function toCssColor(c: string): string {
  // Store as already-resolved CSS; emitters never inline hex into TSX.
  if (c.startsWith("#") || c.startsWith("rgb") || c.startsWith("hsl")) return c;
  return c;
}

export function containsColorLiteral(source: string): boolean {
  return /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(source);
}
