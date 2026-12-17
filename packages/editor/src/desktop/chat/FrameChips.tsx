/**
 * Adapted from Onlook main `renderer/src/chat/FrameChips.tsx` (frame chip only).
 */
import { LayoutTemplate, X } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { AttachmentPill } from "./AttachmentPill.js";

export type FrameChipModel = { id: string; name: string };

function FrameChip({
  frame,
  onRemove,
}: {
  frame: FrameChipModel;
  onRemove: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <AttachmentPill
      state="unsubmitted"
      tone="accent"
      label={frame.name}
      labelTitle={frame.name}
      testId="chat-frame-chip"
      maxWidth={180}
      leading={
        <button
          type="button"
          className="ds-chip-x"
          aria-label={t("chat.frame.remove", { name: frame.name })}
          data-testid="chat-frame-remove"
          onClick={() => onRemove(frame.id)}
        >
          <LayoutTemplate size={12} />
          <X size={10} />
        </button>
      }
    />
  );
}

export function FrameChips({
  frames,
  onRemove,
}: {
  frames: FrameChipModel[];
  onRemove: (id: string) => void;
}) {
  return (
    <>
      {frames.map((frame) => (
        <FrameChip key={frame.id} frame={frame} onRemove={onRemove} />
      ))}
    </>
  );
}
