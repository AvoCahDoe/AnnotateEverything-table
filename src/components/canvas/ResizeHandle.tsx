import type { ResizeHandle } from "@/lib/resize/types";
import { HANDLE_CURSORS } from "@/lib/resize/types";
import { cn } from "@/lib/utils";

interface ResizeHandleProps {
  handle: ResizeHandle;
  x: number;
  y: number;
  size: number;
  active?: boolean;
  onPointerDown: (
    handle: ResizeHandle,
    event: React.PointerEvent<HTMLDivElement>,
  ) => void;
}

export function ResizeHandle({
  handle,
  x,
  y,
  size,
  active = false,
  onPointerDown,
}: ResizeHandleProps) {
  const half = size / 2;

  return (
    <div
      role="presentation"
      data-resize-handle={handle}
      className={cn(
        "absolute z-30 touch-none rounded-sm border-2 border-white bg-blue-500 shadow-sm transition-transform pointer-events-auto",
        active && "scale-110 bg-blue-400",
      )}
      style={{
        left: x - half,
        top: y - half,
        width: size,
        height: size,
        cursor: HANDLE_CURSORS[handle],
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        onPointerDown(handle, event);
      }}
    />
  );
}
