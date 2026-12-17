/** Simplified AttachmentPill — API aligned with @studio/chat-ui (Onlook main). */
import type { CSSProperties, ReactNode } from "react";

export function AttachmentPill({
  label,
  labelTitle,
  ariaLabel,
  leading,
  testId,
  isStale,
  style,
  maxWidth = 180,
}: {
  state?: "submitted" | "unsubmitted";
  tone?: "neutral" | "accent";
  label: string;
  leading: ReactNode;
  labelTitle?: string;
  ariaLabel?: string;
  maxWidth?: CSSProperties["maxWidth"];
  testId?: string;
  isStale?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span
      className="ds-chip"
      data-testid={testId}
      title={labelTitle ?? label}
      aria-label={ariaLabel ?? label}
      data-stale={isStale ? "true" : undefined}
      style={{ maxWidth, ...style }}
    >
      {leading}
      <span className="ds-chip-label">{label}</span>
    </span>
  );
}
