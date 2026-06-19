import { useMemo } from "react";
import {
  getSelectionBounds,
  getSelectionHandlePositions,
  pageToScreen,
} from "@/lib/resize/geometry";
import type { ResizeElement, ResizeHandle } from "@/lib/resize/types";
import { RESIZE_HANDLES } from "@/lib/resize/types";
import type { ResizeViewport } from "@/hooks/useResizeController";
import { ResizeHandle as ResizeHandleControl } from "./ResizeHandle";

interface SelectionResizeOverlayProps {
  elements: ResizeElement[];
  viewport: ResizeViewport;
  handleSize?: number;
  activeHandle?: ResizeHandle | null;
  visible: boolean;
  onHandlePointerDown: (
    handle: ResizeHandle,
    event: React.PointerEvent<HTMLDivElement>,
  ) => void;
}

export function SelectionResizeOverlay({
  elements,
  viewport,
  handleSize = 10,
  activeHandle = null,
  visible,
  onHandlePointerDown,
}: SelectionResizeOverlayProps) {
  const bounds = useMemo(() => getSelectionBounds(elements), [elements]);
  const handlePositions = useMemo(
    () => getSelectionHandlePositions(elements),
    [elements],
  );

  if (!visible || elements.length === 0) {
    return null;
  }

  const topLeft = pageToScreen(
    { x: bounds.x, y: bounds.y },
    viewport,
  );
  const bottomRight = pageToScreen(
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    viewport,
  );

  const boxWidth = bottomRight.x - topLeft.x;
  const boxHeight = bottomRight.y - topLeft.y;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <div
        className="pointer-events-none absolute border-2 border-blue-500/90"
        style={{
          left: topLeft.x,
          top: topLeft.y,
          width: boxWidth,
          height: boxHeight,
        }}
      />
      {RESIZE_HANDLES.map((handle) => {
        const pagePos = handlePositions[handle];
        const screenPos = pageToScreen(pagePos, viewport);
        return (
          <ResizeHandleControl
            key={handle}
            handle={handle}
            x={screenPos.x}
            y={screenPos.y}
            size={handleSize}
            active={activeHandle === handle}
            onPointerDown={onHandlePointerDown}
          />
        );
      })}
    </div>
  );
}
