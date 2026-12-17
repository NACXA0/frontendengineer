/**
 * Webflow-style icon/label segment bar for small option sets (display, align, …).
 */
import type { ReactNode } from "react";

export interface SegmentOption {
  value: string;
  label: string;
  title?: string;
  icon?: ReactNode;
}

export function SegmentBar({
  name,
  value,
  options,
  onChange,
  testId,
  size = "md",
}: {
  name: string;
  value: string;
  options: SegmentOption[];
  onChange: (v: string) => void;
  testId?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={`ds-seg ds-seg-bar ${size === "sm" ? "is-sm" : ""}`}
      role="radiogroup"
      aria-label={name}
      data-testid={testId ?? `seg-${name}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`ds-btn ghost ${active ? "is-active" : ""}`}
            title={o.title ?? o.label}
            aria-label={o.label}
            data-testid={`seg-${name}-${o.value || "empty"}`}
            onClick={() => onChange(o.value)}
          >
            {o.icon ?? <span className="ds-seg-label">{o.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
