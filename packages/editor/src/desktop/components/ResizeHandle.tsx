/** Drag handle to resize adjacent panels. */
import { useEffect, useRef } from "react";

export function ResizeHandle({
  edge,
  onDrag,
  testId,
}: {
  edge: "left" | "right";
  onDrag: (deltaPx: number) => void;
  testId?: string;
}) {
  const dragging = useRef(false);
  const lastX = useRef(0);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastX.current;
      lastX.current = e.clientX;
      // edge=right → panel left of handle (grow on drag right = +dx)
      // edge=left  → panel right of handle (grow on drag left = -dx)
      onDrag(edge === "right" ? dx : -dx);
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [edge, onDrag]);

  return (
    <div
      className={`ds-resize-handle ds-resize-handle--${edge}`}
      data-testid={testId ?? `resize-${edge}`}
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(e) => {
        e.preventDefault();
        dragging.current = true;
        lastX.current = e.clientX;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
    />
  );
}
