import type { Annotation, AnnotationCreate } from "@/types";
import { DEFAULT_LAYER_ID } from "@/constants/layers";
import { clampAnnotationRect } from "@/lib/annotation-geometry";

export interface ClipboardItem {
  layer_id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const PASTE_OFFSET = 10;

let clipboard: ClipboardItem[] = [];

export function hasClipboardItems(): boolean {
  return clipboard.length > 0;
}

export function copyAnnotationsToClipboard(
  annotations: Annotation[],
  selectedIds: number[],
): boolean {
  const items = selectedIds
    .map((id) => annotations.find((ann) => ann.id === id))
    .filter((ann): ann is Annotation => ann != null)
    .map(({ layer_id, label, x, y, width, height }) => ({
      layer_id,
      label,
      x,
      y,
      width,
      height,
    }));

  if (items.length === 0) return false;

  clipboard = items;
  return true;
}

export function pasteClipboardAnnotations(
  pageWidth: number,
  pageHeight: number,
  activeLayerId: string = DEFAULT_LAYER_ID,
): AnnotationCreate[] {
  if (clipboard.length === 0) return [];

  const pasted = clipboard.map((item) => {
    const rect = clampAnnotationRect(
      item.x + PASTE_OFFSET,
      item.y + PASTE_OFFSET,
      item.width,
      item.height,
      pageWidth,
      pageHeight,
    );
    return {
      layer_id: activeLayerId,
      label: item.label,
      ...rect,
    };
  });

  clipboard = pasted.map(({ layer_id, label, x, y, width, height }) => ({
    layer_id,
    label,
    x,
    y,
    width,
    height,
  }));

  return pasted;
}
