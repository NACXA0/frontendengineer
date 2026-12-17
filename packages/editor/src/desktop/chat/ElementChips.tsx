/**
 * Adapted from Onlook main `renderer/src/chat/ElementChips.tsx`.
 * Keeps chip semantics: tag label, stale hint, removable — without Astryx.
 */
import { Code2, X } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import type { ElementSelection } from "../../seams/desktop/evidence.js";
import { AttachmentPill } from "./AttachmentPill.js";

function ElementChip({
  selection,
  onRemove,
}: {
  selection: ElementSelection;
  onRemove: (id: string) => void;
}) {
  const { t } = useI18n();
  const { evidence, stale } = selection;
  return (
    <AttachmentPill
      state="unsubmitted"
      label={evidence.tag}
      labelTitle={stale ? t("chat.element.staleHint") : evidence.domPath}
      ariaLabel={stale ? t("chat.element.staleLabel", { tag: evidence.tag }) : undefined}
      testId="chat-element-chip"
      isStale={stale}
      maxWidth={180}
      leading={
        <button
          type="button"
          className="ds-chip-x"
          aria-label={t("chat.element.remove", { tag: evidence.tag })}
          data-testid="chat-element-remove"
          onClick={() => onRemove(evidence.id)}
        >
          <Code2 size={12} />
          <X size={10} />
        </button>
      }
      style={{ opacity: stale ? 0.55 : 1 }}
    />
  );
}

export function ElementChips({
  selections,
  onRemove,
}: {
  selections: ElementSelection[];
  onRemove: (id: string) => void;
}) {
  return (
    <>
      {selections.map((selection) => (
        <ElementChip
          key={selection.evidence.id}
          selection={selection}
          onRemove={onRemove}
        />
      ))}
    </>
  );
}
