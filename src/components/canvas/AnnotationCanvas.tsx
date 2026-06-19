import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Group, Layer, Rect, Stage, Text, Image as KonvaImage } from "react-konva";
import type Konva from "konva";
import type { Annotation, ProjectLayer } from "@/types";
import { getLabelColor } from "@/constants/labels";
import {
  getLabelColorForAnnotation,
  getLabelNameForAnnotation,
} from "@/constants/layers";
import { clampAnnotationRect } from "@/lib/annotation-geometry";
import { radToDeg } from "@/lib/resize/geometry";
import type { ResizeElement } from "@/lib/resize/types";
import { useResizeController } from "@/hooks/useResizeController";
import { SelectionResizeOverlay } from "@/components/canvas/SelectionResizeOverlay";
import { useAnnotationStore } from "@/stores/annotationStore";
import { Skeleton } from "@/components/ui/skeleton";

interface AnnotationCanvasProps {
  imageUrl: string;
  imageLoading?: boolean;
  pageWidth: number;
  pageHeight: number;
  layers: ProjectLayer[];
  annotations: Annotation[];
  onCreate: (data: {
    layer_id: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }) => void;
  onUpdate: (id: number, data: Partial<Annotation>) => void;
  onDelete: (id: number) => void;
}

function useImage(url: string): {
  image: HTMLImageElement | null;
  loading: boolean;
} {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!url) {
      setImage(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setImage(null);
    const img = new window.Image();
    if (!url.startsWith("blob:") && !url.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.src = url;
    img.onload = () => {
      setImage(img);
      setLoading(false);
    };
    img.onerror = () => {
      setImage(null);
      setLoading(false);
    };
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);

  return { image, loading };
}

function toResizeElement(annotation: Annotation): ResizeElement {
  return {
    id: annotation.id,
    x: annotation.x,
    y: annotation.y,
    width: annotation.width,
    height: annotation.height,
    rotation: 0,
  };
}

export function AnnotationCanvas({
  imageUrl,
  imageLoading = false,
  pageWidth,
  pageHeight,
  layers,
  annotations,
  onCreate,
  onUpdate,
  onDelete,
}: AnnotationCanvasProps) {
  const { image, loading: imgLoading } = useImage(imageUrl);
  const loading = imageLoading || imgLoading || !image;
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const groupRef = useRef<Konva.Group>(null);
  const nodeRefs = useRef<Map<number, Konva.Group>>(new Map());
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [newRect, setNewRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const isDrawingRef = useRef(false);
  const drawAnchorRef = useRef<{ x: number; y: number } | null>(null);
  const newRectRef = useRef<typeof newRect>(null);
  const isPanDraggingRef = useRef(false);
  const panDragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const {
    activeLabel,
    activeLayer,
    hiddenLayerIds,
    selectedIds,
    scale,
    tool,
    selectOne,
    toggleSelection,
    clearSelection,
    setScale,
    setTool,
    ctrlHeld,
    setCtrlHeld,
    showPageImage,
    showAnnotations,
  } = useAnnotationStore();
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanDragging, setIsPanDragging] = useState(false);

  const isPanning = tool === "pan" || spaceHeld;
  const isSelecting = (tool === "select" || ctrlHeld) && !isPanning;
  const isDrawing = tool === "draw" && !isPanning && !ctrlHeld;

  const fitScale = Math.min(
    (containerSize.width - 64) / pageWidth,
    (containerSize.height - 64) / pageHeight,
  );
  const totalScale = fitScale * scale;

  const centerX = (containerSize.width - pageWidth * totalScale) / 2;
  const centerY = (containerSize.height - pageHeight * totalScale) / 2;
  const groupX = centerX + pan.x;
  const groupY = centerY + pan.y;

  const viewport = useMemo(
    () => ({
      offsetX: groupX,
      offsetY: groupY,
      scale: totalScale,
    }),
    [groupX, groupY, totalScale],
  );

  const visibleAnnotations = useMemo(
    () => annotations.filter((ann) => !hiddenLayerIds.includes(ann.layer_id)),
    [annotations, hiddenLayerIds],
  );

  const activeLayerLabels = useMemo(
    () => layers.find((layer) => layer.id === activeLayer)?.labels ?? [],
    [activeLayer, layers],
  );

  const resizeElements = useMemo(
    () => visibleAnnotations.map(toResizeElement),
    [visibleAnnotations],
  );

  const selectedResizeElements = useMemo(
    () => resizeElements.filter((element) => selectedIds.includes(Number(element.id))),
    [resizeElements, selectedIds],
  );

  const applyPreviewToNodes = useCallback(
    (updates: Map<string | number, ResizeElement>) => {
      for (const [id, element] of updates) {
        const node = nodeRefs.current.get(Number(id));
        if (!node) continue;
        node.position({ x: element.x, y: element.y });
        node.rotation(radToDeg(element.rotation));
        const box = node.findOne(".annotation-box") as Konva.Rect | null;
        if (box) {
          box.width(element.width);
          box.height(element.height);
        }
      }
      groupRef.current?.getLayer()?.batchDraw();
    },
    [],
  );

  const getContainerRect = useCallback(
    () => containerRef.current?.getBoundingClientRect() ?? null,
    [],
  );

  const handleResizeCommit = useCallback(
    (updates: Map<string | number, ResizeElement>) => {
      for (const [id, element] of updates) {
        const rect = clampAnnotationRect(
          element.x,
          element.y,
          element.width,
          element.height,
          pageWidth,
          pageHeight,
        );
        onUpdate(Number(id), rect);
      }
    },
    [onUpdate, pageWidth, pageHeight],
  );

  const { isResizing, activeHandle, previewElements, startResize } =
    useResizeController({
    enabled:
      !loading &&
      isSelecting &&
      showAnnotations &&
      selectedIds.length > 0,
    elements: resizeElements,
    selectedIds,
    viewport,
    getContainerRect,
    onPreview: applyPreviewToNodes,
    onCommit: handleResizeCommit,
  });

  const overlayElements =
    isResizing && previewElements ? previewElements : selectedResizeElements;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPan({ x: 0, y: 0 });
    clearSelection();
    isDrawingRef.current = false;
    drawAnchorRef.current = null;
    newRectRef.current = null;
    setNewRect(null);
  }, [imageUrl, clearSelection]);

  const getPointerInPage = useCallback(() => {
    const stage = stageRef.current;
    const group = groupRef.current;
    if (!stage || !group) return null;
    const pos = stage.getPointerPosition();
    if (!pos) return null;
    const transform = group.getAbsoluteTransform().copy().invert();
    return transform.point(pos);
  }, []);

  const finishDrawing = useCallback(() => {
    if (!isDrawingRef.current || !newRectRef.current) return;
    isDrawingRef.current = false;
    const rect = newRectRef.current;
    if (rect.width > 5 && rect.height > 5) {
      onCreate({
        layer_id: activeLayer,
        label: activeLabel,
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    }
    newRectRef.current = null;
    drawAnchorRef.current = null;
    setNewRect(null);
  }, [activeLabel, activeLayer, onCreate]);

  const handleDrawMove = useCallback(() => {
    if (!isDrawingRef.current || !drawAnchorRef.current) return;
    const pos = getPointerInPage();
    if (!pos) return;
    const anchor = drawAnchorRef.current;
    const rect = {
      x: Math.min(anchor.x, pos.x),
      y: Math.min(anchor.y, pos.y),
      width: Math.abs(pos.x - anchor.x),
      height: Math.abs(pos.y - anchor.y),
    };
    newRectRef.current = rect;
    setNewRect(rect);
  }, [getPointerInPage]);

  useEffect(() => {
    if (!isDrawing || loading || spaceHeld || isResizing) return;

    const onMouseMove = () => handleDrawMove();
    const onMouseUp = () => finishDrawing();

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isDrawing, loading, spaceHeld, ctrlHeld, isResizing, handleDrawMove, finishDrawing]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key !== "Escape") return;
      e.preventDefault();
      isDrawingRef.current = false;
      drawAnchorRef.current = null;
      newRectRef.current = null;
      setNewRect(null);
      setSpaceHeld(false);
      setCtrlHeld(false);
      if (tool === "draw") {
        setTool("select");
      } else if (tool === "select") {
        setTool("draw");
      } else {
        setTool("select");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tool, setTool, setCtrlHeld]);

  useEffect(() => {
    const cancelDraw = () => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      drawAnchorRef.current = null;
      newRectRef.current = null;
      setNewRect(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) {
          cancelDraw();
          setSpaceHeld(true);
        }
        return;
      }

      if (e.key === "Control" && !e.repeat) {
        cancelDraw();
        setCtrlHeld(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setSpaceHeld(false);
        return;
      }

      if (e.key === "Control") {
        setCtrlHeld(false);
      }
    };

    const onBlur = () => {
      setSpaceHeld(false);
      setCtrlHeld(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [setCtrlHeld]);

  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const evt = e.evt;

      if (evt.ctrlKey || evt.metaKey) {
        const delta = evt.deltaY > 0 ? -0.08 : 0.08;
        setScale(scale + delta);
        return;
      }

      setPan((prev) => ({
        x: prev.x - evt.deltaX,
        y: prev.y - evt.deltaY,
      }));
    },
    [scale, setScale],
  );

  const startPanDrag = useCallback(
    (clientX: number, clientY: number) => {
      isPanDraggingRef.current = true;
      setIsPanDragging(true);
      panDragStartRef.current = {
        x: clientX,
        y: clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [pan.x, pan.y],
  );

  const handleAnnotationPointerDown = (
    id: number,
    event: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    if (!isSelecting || isResizing) return;
    event.cancelBubble = true;
    const native = event.evt as MouseEvent;
    const multiSelectKey =
      native.shiftKey ||
      (!ctrlHeld && (native.ctrlKey || native.metaKey));

    if (multiSelectKey) {
      toggleSelection(id);
      return;
    }
    if (!selectedIds.includes(id)) {
      selectOne(id);
    }
  };

  const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (loading || isResizing) return;

    if (isPanning) {
      e.evt.preventDefault();
      startPanDrag(e.evt.clientX, e.evt.clientY);
      return;
    }

    const target = e.target;
    const stage = stageRef.current;
    if (!stage) return;

    const clickedEmpty =
      target === stage ||
      target.getClassName() === "Image" ||
      target.name() === "page-image";

    if (isSelecting) {
      if (clickedEmpty) {
        clearSelection();
      }
      return;
    }

    if (!isDrawing || !clickedEmpty) return;

    const pos = getPointerInPage();
    if (!pos) return;

    clearSelection();
    isDrawingRef.current = true;
    drawAnchorRef.current = { x: pos.x, y: pos.y };
    const rect = { x: pos.x, y: pos.y, width: 0, height: 0 };
    newRectRef.current = rect;
    setNewRect(rect);
  };

  useEffect(() => {
    if (!isPanning) return;

    const onMouseMove = (e: MouseEvent) => {
      if (!isPanDraggingRef.current) return;
      const start = panDragStartRef.current;
      setPan({
        x: start.panX + (e.clientX - start.x),
        y: start.panY + (e.clientY - start.y),
      });
    };

    const onMouseUp = () => {
      isPanDraggingRef.current = false;
      setIsPanDragging(false);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isPanning]);

  const handleGroupDragEnd = (id: number, node: Konva.Group) => {
    const box = node.findOne(".annotation-box") as Konva.Rect | null;
    if (!box) return;
    const rect = clampAnnotationRect(
      node.x(),
      node.y(),
      box.width(),
      box.height(),
      pageWidth,
      pageHeight,
    );
    node.position({ x: rect.x, y: rect.y });
    onUpdate(id, { x: rect.x, y: rect.y });
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Delete" && selectedIds.length > 0) {
        for (const id of [...selectedIds]) {
          onDelete(id);
        }
        clearSelection();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedIds, onDelete, clearSelection]);

  const cursorClass = isPanning
    ? isPanDragging
      ? "cursor-grabbing"
      : "cursor-grab"
    : isResizing
      ? "cursor-default"
      : isDrawing
        ? "cursor-crosshair"
        : "cursor-default";

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-zinc-950 ${cursorClass}`}
    >
      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/80">
          <Skeleton className="h-[70%] w-[50%] max-w-md" />
          <p className="text-sm text-zinc-400">Loading page…</p>
        </div>
      )}
      <Stage
        ref={stageRef}
        width={containerSize.width}
        height={containerSize.height}
        onWheel={handleWheel}
        onMouseDown={handleStageMouseDown}
        onClick={(e) => {
          if (!isSelecting) return;
          if (e.target === e.target.getStage()) {
            clearSelection();
          }
        }}
      >
        <Layer>
          <Group
            ref={groupRef}
            x={groupX}
            y={groupY}
            scaleX={totalScale}
            scaleY={totalScale}
          >
            {image && showPageImage && (
              <KonvaImage
                name="page-image"
                image={image}
                width={pageWidth}
                height={pageHeight}
                shadowColor="black"
                shadowBlur={16}
                shadowOpacity={0.35}
                shadowOffset={{ x: 0, y: 6 }}
              />
            )}
            {(!showPageImage || !image) && (
              <Rect
                name="page-image"
                width={pageWidth}
                height={pageHeight}
                fill="#ffffff"
                shadowColor="black"
                shadowBlur={16}
                shadowOpacity={0.2}
                shadowOffset={{ x: 0, y: 6 }}
              />
            )}
            {showAnnotations &&
              visibleAnnotations.map((ann) => {
              const color = getLabelColorForAnnotation(layers, ann);
              const isSelected = selectedIds.includes(ann.id);
              const isActiveLayer = ann.layer_id === activeLayer;
              const labelName = getLabelNameForAnnotation(layers, ann);
              return (
                <Group
                  key={ann.id}
                  id={`ann-${ann.id}`}
                  ref={(node) => {
                    if (node) {
                      nodeRefs.current.set(ann.id, node);
                    } else {
                      nodeRefs.current.delete(ann.id);
                    }
                  }}
                  x={ann.x}
                  y={ann.y}
                  rotation={0}
                  opacity={isActiveLayer ? 1 : 0.55}
                  draggable={isSelecting && !isResizing && isActiveLayer}
                  listening={isSelecting && !isResizing}
                  onMouseDown={(e) => handleAnnotationPointerDown(ann.id, e)}
                  onTap={(e) => {
                    e.cancelBubble = true;
                    handleAnnotationPointerDown(ann.id, e);
                  }}
                  onDragStart={(e) => {
                    e.cancelBubble = true;
                    if (!selectedIds.includes(ann.id)) {
                      selectOne(ann.id);
                    }
                  }}
                  onDragEnd={(e) =>
                    handleGroupDragEnd(ann.id, e.target as Konva.Group)
                  }
                >
                  <Rect
                    name="annotation-box"
                    width={ann.width}
                    height={ann.height}
                    stroke={color}
                    strokeWidth={isSelected ? 3 / totalScale : 2 / totalScale}
                    fill={`${color}33`}
                  />
                  <Text
                    x={4 / totalScale}
                    y={4 / totalScale}
                    text={labelName}
                    fontSize={11 / totalScale}
                    fontStyle="bold"
                    fill={color}
                    listening={false}
                  />
                </Group>
              );
            })}
            {newRect && (
              <Rect
                x={newRect.x}
                y={newRect.y}
                width={newRect.width}
                height={newRect.height}
                stroke={getLabelColor(activeLabel, activeLayerLabels)}
                strokeWidth={2 / totalScale}
                dash={[6 / totalScale, 4 / totalScale]}
                listening={false}
              />
            )}
            {isPanning && (
              <Rect
                x={0}
                y={0}
                width={pageWidth}
                height={pageHeight}
                fill="rgba(0,0,0,0.001)"
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                  startPanDrag(e.evt.clientX, e.evt.clientY);
                }}
              />
            )}
          </Group>
        </Layer>
      </Stage>

      <SelectionResizeOverlay
        elements={overlayElements}
        viewport={viewport}
        handleSize={10}
        activeHandle={activeHandle}
        visible={
          !loading &&
          isSelecting &&
          showAnnotations &&
          overlayElements.length > 0
        }
        onHandlePointerDown={(handle, event) => {
          startResize(handle, event.clientX, event.clientY);
        }}
      />
    </div>
  );
}
