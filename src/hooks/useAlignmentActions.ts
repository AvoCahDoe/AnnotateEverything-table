import { useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useStorage } from "@/context/StorageContext";
import { clampAnnotationRect } from "@/lib/annotation-geometry";
import {
  alignBottom,
  alignCenterX,
  alignCenterY,
  alignLeft,
  alignRight,
  alignTop,
  distributeX,
  distributeY,
  type AlignableRect,
  type PositionUpdate,
} from "@/lib/alignment/alignment.utils";
import type { Annotation } from "@/types";

type AlignmentFn = (objects: AlignableRect[]) => Map<string | number, PositionUpdate>;

interface UseAlignmentActionsOptions {
  pageId: number;
  pageWidth: number;
  pageHeight: number;
  annotations: Annotation[];
  selectedIds: number[];
  updateAnnotation: {
    mutate: (payload: Partial<Annotation> & { id: number }) => void;
  };
  recordBatchUpdate: (
    changes: { before: Annotation; after: Annotation }[],
  ) => void;
}

export function useAlignmentActions({
  pageId,
  pageWidth,
  pageHeight,
  annotations,
  selectedIds,
  updateAnnotation,
  recordBatchUpdate,
}: UseAlignmentActionsOptions) {
  const { storage } = useStorage();
  const queryClient = useQueryClient();

  const selectedAnnotations = useMemo(
    () => annotations.filter((annotation) => selectedIds.includes(annotation.id)),
    [annotations, selectedIds],
  );

  const canAlign = selectedIds.length >= 2;
  const canDistribute = selectedIds.length >= 3;

  const applyAlignment = useCallback(
    (alignFn: AlignmentFn) => {
      if (!canAlign) return;

      const updates = alignFn(selectedAnnotations);
      if (updates.size === 0) return;

      const changes: { before: Annotation; after: Annotation }[] = [];

      for (const annotation of selectedAnnotations) {
        const position = updates.get(annotation.id);
        if (!position) continue;

        const clamped = clampAnnotationRect(
          position.x,
          position.y,
          annotation.width,
          annotation.height,
          pageWidth,
          pageHeight,
        );

        if (clamped.x === annotation.x && clamped.y === annotation.y) continue;

        changes.push({
          before: annotation,
          after: {
            ...annotation,
            x: clamped.x,
            y: clamped.y,
          },
        });
      }

      if (changes.length === 0) return;

      const key = ["annotations", storage?.mode, pageId];
      queryClient.setQueryData<Annotation[]>(key, (previous) => {
        if (!previous) return previous;
        const patchById = new Map(
          changes.map((change) => [change.after.id, change.after]),
        );
        return previous.map(
          (annotation) => patchById.get(annotation.id) ?? annotation,
        );
      });

      recordBatchUpdate(changes);

      for (const change of changes) {
        updateAnnotation.mutate({
          id: change.after.id,
          x: change.after.x,
          y: change.after.y,
        });
      }
    },
    [
      canAlign,
      selectedAnnotations,
      pageWidth,
      pageHeight,
      storage?.mode,
      pageId,
      queryClient,
      recordBatchUpdate,
      updateAnnotation,
    ],
  );

  return {
    canAlign,
    canDistribute,
    alignLeft: useCallback(() => applyAlignment(alignLeft), [applyAlignment]),
    alignRight: useCallback(() => applyAlignment(alignRight), [applyAlignment]),
    alignCenterX: useCallback(
      () => applyAlignment(alignCenterX),
      [applyAlignment],
    ),
    alignTop: useCallback(() => applyAlignment(alignTop), [applyAlignment]),
    alignBottom: useCallback(() => applyAlignment(alignBottom), [applyAlignment]),
    alignCenterY: useCallback(
      () => applyAlignment(alignCenterY),
      [applyAlignment],
    ),
    distributeX: useCallback(() => {
      if (!canDistribute) return;
      applyAlignment(distributeX);
    }, [applyAlignment, canDistribute]),
    distributeY: useCallback(() => {
      if (!canDistribute) return;
      applyAlignment(distributeY);
    }, [applyAlignment, canDistribute]),
  };
}
