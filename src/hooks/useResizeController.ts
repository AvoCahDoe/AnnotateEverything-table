import { useCallback, useEffect, useRef, useState } from "react";
import {
  MIN_ELEMENT_SIZE,
  clientToPage,
  getGroupBounds,
  resizeElements,
} from "@/lib/resize/geometry";
import type {
  Point,
  ResizeElement,
  ResizeHandle,
  ResizeSession,
} from "@/lib/resize/types";

export interface ResizeViewport {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export interface UseResizeControllerOptions {
  enabled: boolean;
  elements: ResizeElement[];
  selectedIds: Array<string | number>;
  viewport: ResizeViewport;
  getContainerRect: () => DOMRect | null;
  minSize?: number;
  onPreview: (updates: Map<string | number, ResizeElement>) => void;
  onCommit: (updates: Map<string | number, ResizeElement>) => void;
}

export interface UseResizeControllerResult {
  isResizing: boolean;
  activeHandle: ResizeHandle | null;
  previewElements: ResizeElement[] | null;
  startResize: (handle: ResizeHandle, clientX: number, clientY: number) => void;
}

function toPointerPage(
  clientX: number,
  clientY: number,
  getContainerRect: () => DOMRect | null,
  viewport: ResizeViewport,
): Point | null {
  const rect = getContainerRect();
  if (!rect) return null;
  return clientToPage(clientX, clientY, rect, viewport);
}

export function useResizeController({
  enabled,
  elements,
  selectedIds,
  viewport,
  getContainerRect,
  minSize = MIN_ELEMENT_SIZE,
  onPreview,
  onCommit,
}: UseResizeControllerOptions): UseResizeControllerResult {
  const sessionRef = useRef<ResizeSession | null>(null);
  const previewRef = useRef<Map<string | number, ResizeElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef<Point | null>(null);
  const isResizingRef = useRef(false);
  const modifiersRef = useRef({ shift: false, alt: false });
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const getContainerRectRef = useRef(getContainerRect);
  getContainerRectRef.current = getContainerRect;
  const [isResizing, setIsResizing] = useState(false);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const [previewElements, setPreviewElements] = useState<ResizeElement[] | null>(
    null,
  );

  const selectedElementsRef = useRef<ResizeElement[]>([]);
  selectedElementsRef.current = elements.filter((element) =>
    selectedIds.includes(element.id),
  );

  const flushPreview = useCallback(() => {
    rafRef.current = null;
    const session = sessionRef.current;
    const pointer = pointerRef.current;
    if (!session || !pointer) return;

    const nextElements = resizeElements(
      session.elementsStart,
      session.handle,
      pointer,
      session.groupBoundsStart,
      {
        maintainAspectRatio: modifiersRef.current.shift,
        resizeFromCenter: modifiersRef.current.alt,
        minSize,
      },
    );

    const updates = new Map<string | number, ResizeElement>();
    for (const element of nextElements) {
      updates.set(element.id, element);
    }
    previewRef.current = updates;
    setPreviewElements(nextElements);
    onPreview(updates);
  }, [minSize, onPreview]);

  const schedulePreview = useCallback(() => {
    if (rafRef.current != null) return;
    rafRef.current = window.requestAnimationFrame(flushPreview);
  }, [flushPreview]);

  const endResize = useCallback(() => {
    if (rafRef.current != null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (isResizingRef.current && previewRef.current.size > 0) {
      onCommit(new Map(previewRef.current));
    }

    sessionRef.current = null;
    pointerRef.current = null;
    previewRef.current = new Map();
    setPreviewElements(null);
    isResizingRef.current = false;
    setIsResizing(false);
    setActiveHandle(null);
  }, [onCommit]);

  const startResize = useCallback(
    (handle: ResizeHandle, clientX: number, clientY: number) => {
      if (!enabled) return;
      const selected = selectedElementsRef.current;
      if (selected.length === 0) return;

      const pointerStart = toPointerPage(
        clientX,
        clientY,
        getContainerRectRef.current,
        viewportRef.current,
      );
      if (!pointerStart) return;

      const groupBoundsStart = getGroupBounds(selected);

      sessionRef.current = {
        handle,
        pointerStart,
        elementsStart: selected.map((element) => ({ ...element })),
        groupBoundsStart,
        maintainAspectRatio: modifiersRef.current.shift,
        resizeFromCenter: modifiersRef.current.alt,
      };
      pointerRef.current = pointerStart;
      isResizingRef.current = true;
      setIsResizing(true);
      setActiveHandle(handle);
      schedulePreview();
    },
    [enabled, schedulePreview],
  );

  useEffect(() => {
    if (!enabled) return;

    const onPointerMove = (event: PointerEvent) => {
      if (!isResizingRef.current) return;
      const pagePoint = toPointerPage(
        event.clientX,
        event.clientY,
        getContainerRectRef.current,
        viewportRef.current,
      );
      if (!pagePoint) return;
      pointerRef.current = pagePoint;
      modifiersRef.current = {
        shift: event.shiftKey,
        alt: event.altKey,
      };
      schedulePreview();
    };

    const onPointerUp = () => {
      if (!isResizingRef.current) return;
      endResize();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      modifiersRef.current = {
        shift: event.shiftKey,
        alt: event.altKey,
      };
      if (isResizingRef.current) {
        schedulePreview();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      modifiersRef.current = {
        shift: event.shiftKey,
        alt: event.altKey,
      };
      if (isResizingRef.current) {
        schedulePreview();
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [enabled, endResize, schedulePreview]);

  return {
    isResizing,
    activeHandle,
    previewElements,
    startResize,
  };
}
