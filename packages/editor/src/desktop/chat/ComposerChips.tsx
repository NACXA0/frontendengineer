/**
 * Chip strip shared by ChatPanel composer + InlineElementChat —
 * mirrors Onlook `InlineChipRow` / composer drawer attachment strip.
 */
import { useMemo } from "react";
import { useDesktopStore } from "../../seams/desktop/store.js";
import { ElementChips } from "./ElementChips.js";
import { FrameChips } from "./FrameChips.js";

export function ComposerChips({ excludeAnchor = false }: { excludeAnchor?: boolean }) {
  const elementSelections = useDesktopStore((s) => s.elementSelections);
  const removeElementSelection = useDesktopStore((s) => s.removeElementSelection);
  const nodes = useDesktopStore((s) => s.nodes);
  const selectedNodeId = useDesktopStore((s) => s.selectedNodeId);
  const selectNode = useDesktopStore((s) => s.selectNode);

  const chips = useMemo(
    () => (excludeAnchor ? elementSelections.slice(1) : elementSelections),
    [elementSelections, excludeAnchor],
  );

  const frameIds = useMemo(() => {
    const ids = new Set(elementSelections.map((s) => s.frameNodeId));
    if (
      selectedNodeId &&
      nodes.find((n) => n.id === selectedNodeId)?.kind === "frame" &&
      elementSelections.length === 0
    ) {
      ids.add(selectedNodeId);
    }
    return [...ids];
  }, [elementSelections, selectedNodeId, nodes]);

  const frames = frameIds
    .map((id) => nodes.find((n) => n.id === id))
    .filter(Boolean)
    .map((n) => ({ id: n!.id, name: n!.name }));

  if (chips.length === 0 && frames.length === 0) return null;

  return (
    <div className="ds-chip-row" data-testid="chat-composer-chips">
      <FrameChips
        frames={frames}
        onRemove={(id) => {
          /* Deselect frame when no element chips reference it */
          const still = elementSelections.some((s) => s.frameNodeId === id);
          if (!still && selectedNodeId === id) selectNode(null);
        }}
      />
      <ElementChips selections={chips} onRemove={removeElementSelection} />
    </div>
  );
}
