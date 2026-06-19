export type ResizeHandle =
  | "n"
  | "s"
  | "e"
  | "w"
  | "nw"
  | "ne"
  | "sw"
  | "se";

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ResizeElement {
  id: string | number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface ResizeSession {
  handle: ResizeHandle;
  pointerStart: Point;
  elementsStart: ResizeElement[];
  groupBoundsStart: Bounds;
  maintainAspectRatio: boolean;
  resizeFromCenter: boolean;
}

export const RESIZE_HANDLES: ResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

export const HANDLE_CURSORS: Record<ResizeHandle, string> = {
  nw: "nwse-resize",
  n: "ns-resize",
  ne: "nesw-resize",
  e: "ew-resize",
  se: "nwse-resize",
  s: "ns-resize",
  sw: "nesw-resize",
  w: "ew-resize",
};
