import type { Bounds, Point, ResizeElement, ResizeHandle } from "./types";

export const MIN_ELEMENT_SIZE = 5;

const DEG = Math.PI / 180;

export function degToRad(deg: number): number {
  return deg * DEG;
}

export function radToDeg(rad: number): number {
  return rad / DEG;
}

export function getElementCenter(element: ResizeElement): Point {
  return {
    x: element.x + element.width / 2,
    y: element.y + element.height / 2,
  };
}

export function rotatePoint(point: Point, center: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/** Map world-space point into element local space (origin top-left, unrotated). */
export function worldToLocal(point: Point, element: ResizeElement): Point {
  const center = getElementCenter(element);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const cos = Math.cos(-element.rotation);
  const sin = Math.sin(-element.rotation);
  return {
    x: dx * cos - dy * sin + element.width / 2,
    y: dx * sin + dy * cos + element.height / 2,
  };
}

/** Map local-space point to world coordinates. */
export function localToWorld(point: Point, element: ResizeElement): Point {
  const center = getElementCenter(element);
  const dx = point.x - element.width / 2;
  const dy = point.y - element.height / 2;
  const cos = Math.cos(element.rotation);
  const sin = Math.sin(element.rotation);
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function getElementCorners(element: ResizeElement): Point[] {
  const corners: Point[] = [
    { x: 0, y: 0 },
    { x: element.width, y: 0 },
    { x: element.width, y: element.height },
    { x: 0, y: element.height },
  ];
  return corners.map((corner) => localToWorld(corner, element));
}

export function getBoundsFromPoints(points: Point[]): Bounds {
  if (points.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function getElementBounds(element: ResizeElement): Bounds {
  return getBoundsFromPoints(getElementCorners(element));
}

export function getGroupBounds(elements: ResizeElement[]): Bounds {
  const points = elements.flatMap((element) => getElementCorners(element));
  return getBoundsFromPoints(points);
}

export function normalizeBounds(
  x: number,
  y: number,
  width: number,
  height: number,
  minSize = MIN_ELEMENT_SIZE,
  enforceMin = true,
): Bounds {
  let nextX = x;
  let nextY = y;
  let nextWidth = width;
  let nextHeight = height;

  if (nextWidth < 0) {
    nextX += nextWidth;
    nextWidth = Math.abs(nextWidth);
  }
  if (nextHeight < 0) {
    nextY += nextHeight;
    nextHeight = Math.abs(nextHeight);
  }

  if (enforceMin) {
    nextWidth = Math.max(minSize, nextWidth);
    nextHeight = Math.max(minSize, nextHeight);
  }

  return { x: nextX, y: nextY, width: nextWidth, height: nextHeight };
}

/** Flip negative dimensions without forcing minimum size — keeps cursor edge pinned. */
export function normalizeFlippedBounds(
  left: number,
  top: number,
  width: number,
  height: number,
): Bounds {
  return normalizeBounds(left, top, width, height, MIN_ELEMENT_SIZE, false);
}

function enforceMinSizeFromHandle(
  bounds: Bounds,
  handle: ResizeHandle,
  minSize: number,
): Bounds {
  let { x, y, width, height } = bounds;

  if (width < minSize) {
    if (handle.includes("w")) {
      x = x + width - minSize;
    }
    width = minSize;
  }
  if (height < minSize) {
    if (handle.includes("n")) {
      y = y + height - minSize;
    }
    height = minSize;
  }

  return { x, y, width, height };
}

export function flipHandle(handle: ResizeHandle): ResizeHandle {
  const flipMap: Record<ResizeHandle, ResizeHandle> = {
    n: "s",
    s: "n",
    e: "w",
    w: "e",
    nw: "se",
    ne: "sw",
    sw: "ne",
    se: "nw",
  };
  return flipMap[handle];
}

export function flipHandleHorizontal(handle: ResizeHandle): ResizeHandle {
  const map: Record<ResizeHandle, ResizeHandle> = {
    n: "n",
    s: "s",
    e: "w",
    w: "e",
    nw: "ne",
    ne: "nw",
    sw: "se",
    se: "sw",
  };
  return map[handle];
}

export function flipHandleVertical(handle: ResizeHandle): ResizeHandle {
  const map: Record<ResizeHandle, ResizeHandle> = {
    n: "s",
    s: "n",
    e: "e",
    w: "w",
    nw: "sw",
    ne: "se",
    sw: "nw",
    se: "ne",
  };
  return map[handle];
}

function isWest(handle: ResizeHandle): boolean {
  return handle === "w" || handle === "nw" || handle === "sw";
}

function isNorth(handle: ResizeHandle): boolean {
  return handle === "n" || handle === "nw" || handle === "ne";
}

function getAnchorLocal(
  handle: ResizeHandle,
  width: number,
  height: number,
  fromCenter: boolean,
): Point {
  if (fromCenter) {
    return { x: width / 2, y: height / 2 };
  }
  const anchorMap: Record<ResizeHandle, Point> = {
    nw: { x: width, y: height },
    n: { x: width / 2, y: height },
    ne: { x: 0, y: height },
    e: { x: 0, y: height / 2 },
    se: { x: 0, y: 0 },
    s: { x: width / 2, y: 0 },
    sw: { x: width, y: 0 },
    w: { x: width, y: height / 2 },
  };
  return anchorMap[handle];
}

function applyAspectRatio(
  width: number,
  height: number,
  aspectRatio: number,
  handle: ResizeHandle,
): { width: number; height: number } {
  const isCorner = handle.length === 2;
  if (isCorner) {
    const dominant = Math.abs(width / aspectRatio) > Math.abs(height);
    if (dominant) {
      return { width, height: width / aspectRatio };
    }
    return { width: height * aspectRatio, height };
  }
  if (handle === "n" || handle === "s") {
    return { width: height * aspectRatio, height };
  }
  return { width, height: width / aspectRatio };
}

function solveElementPosition(
  worldTopLeft: Point,
  width: number,
  height: number,
  rotation: number,
): { x: number; y: number } {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const cx = worldTopLeft.x + (width / 2) * cos - (height / 2) * sin;
  const cy = worldTopLeft.y + (width / 2) * sin + (height / 2) * cos;
  return { x: cx - width / 2, y: cy - height / 2 };
}

function buildElementFromLocal(
  anchorLocal: Point,
  pointerLocal: Point,
  start: ResizeElement,
  handle: ResizeHandle,
  maintainAspectRatio: boolean,
  resizeFromCenter: boolean,
): ResizeElement {
  let anchor = { ...anchorLocal };
  let pointer = { ...pointerLocal };

  if (resizeFromCenter) {
    pointer = {
      x: anchor.x + (pointer.x - anchor.x) * 2,
      y: anchor.y + (pointer.y - anchor.y) * 2,
    };
  }

  let localX = Math.min(anchor.x, pointer.x);
  let localY = Math.min(anchor.y, pointer.y);
  let width = pointer.x - anchor.x;
  let height = pointer.y - anchor.y;

  let activeHandle = handle;
  if (width < 0) {
    localX += width;
    width = -width;
    activeHandle = flipHandleHorizontal(activeHandle);
  }
  if (height < 0) {
    localY += height;
    height = -height;
    activeHandle = flipHandleVertical(activeHandle);
  }

  if (maintainAspectRatio && start.height > 0) {
    const aspectRatio = start.width / start.height;
    const sized = applyAspectRatio(width, height, aspectRatio, activeHandle);
    width = sized.width;
    height = sized.height;

    if (isWest(activeHandle)) {
      localX = anchor.x - width;
    }
    if (isNorth(activeHandle)) {
      localY = anchor.y - height;
    }
  }

  const normalized = normalizeBounds(localX, localY, width, height);
  const newTopLeftWorld = localToWorld(
    { x: normalized.x, y: normalized.y },
    start,
  );
  const position = solveElementPosition(
    newTopLeftWorld,
    normalized.width,
    normalized.height,
    start.rotation,
  );

  return {
    ...start,
    x: position.x,
    y: position.y,
    width: normalized.width,
    height: normalized.height,
  };
}

/** Axis-aligned resize — pointer tracks handle 1:1 (rotation = 0). */
export function resizeAxisAligned(
  start: ResizeElement,
  handle: ResizeHandle,
  pointer: Point,
  options: {
    maintainAspectRatio?: boolean;
    resizeFromCenter?: boolean;
    minSize?: number;
  } = {},
): ResizeElement {
  const maintainAspectRatio = options.maintainAspectRatio ?? false;
  const resizeFromCenter = options.resizeFromCenter ?? false;
  const minSize = options.minSize ?? MIN_ELEMENT_SIZE;

  const cx = start.x + start.width / 2;
  const cy = start.y + start.height / 2;

  let px = pointer.x;
  let py = pointer.y;

  if (resizeFromCenter) {
    px = cx + (px - cx) * 2;
    py = cy + (py - cy) * 2;
  }

  let left = start.x;
  let right = start.x + start.width;
  let top = start.y;
  let bottom = start.y + start.height;

  if (handle.includes("e")) right = px;
  if (handle.includes("w")) left = px;
  if (handle.includes("s")) bottom = py;
  if (handle.includes("n")) top = py;

  if (left > right) {
    const swap = left;
    left = right;
    right = swap;
  }
  if (top > bottom) {
    const swap = top;
    top = bottom;
    bottom = swap;
  }

  let width = right - left;
  let height = bottom - top;

  if (maintainAspectRatio && start.height > 0) {
    const aspectRatio = start.width / start.height;
    if (handle === "n" || handle === "s") {
      width = height * aspectRatio;
      if (handle === "n") {
        left = right - width;
      }
      if (resizeFromCenter) {
        left = cx - width / 2;
        right = left + width;
      }
    } else if (handle === "e" || handle === "w") {
      height = width / aspectRatio;
      if (handle === "w") {
        top = bottom - height;
      }
      if (resizeFromCenter) {
        top = cy - height / 2;
        bottom = top + height;
      }
    } else {
      const dominant = Math.abs(width / aspectRatio) > Math.abs(height);
      if (dominant) {
        height = width / aspectRatio;
      } else {
        width = height * aspectRatio;
      }
      if (handle.includes("w")) left = right - width;
      if (handle.includes("n")) top = bottom - height;
    }
  }

  const normalized = normalizeFlippedBounds(left, top, width, height);
  const bounded = enforceMinSizeFromHandle(normalized, handle, minSize);

  return {
    ...start,
    x: bounded.x,
    y: bounded.y,
    width: bounded.width,
    height: bounded.height,
  };
}

/** Resize a single element from an active handle toward the current pointer. */
export function resizeSingleElement(
  start: ResizeElement,
  handle: ResizeHandle,
  pointerWorld: Point,
  options: {
    maintainAspectRatio?: boolean;
    resizeFromCenter?: boolean;
    minSize?: number;
  } = {},
): ResizeElement {
  if (start.rotation === 0) {
    return resizeAxisAligned(start, handle, pointerWorld, options);
  }

  const maintainAspectRatio = options.maintainAspectRatio ?? false;
  const resizeFromCenter = options.resizeFromCenter ?? false;

  const anchorLocal = getAnchorLocal(
    handle,
    start.width,
    start.height,
    resizeFromCenter,
  );
  const pointerLocal = worldToLocal(pointerWorld, start);

  const result = buildElementFromLocal(
    anchorLocal,
    pointerLocal,
    start,
    handle,
    maintainAspectRatio,
    resizeFromCenter,
  );

  return {
    ...result,
    x: result.x,
    y: result.y,
    width: Math.max(options.minSize ?? MIN_ELEMENT_SIZE, result.width),
    height: Math.max(options.minSize ?? MIN_ELEMENT_SIZE, result.height),
  };
}

/** Resize group bounds and scale all elements proportionally. */
export function resizeMultiElements(
  elements: ResizeElement[],
  groupBoundsStart: Bounds,
  nextGroupBounds: Bounds,
  handle: ResizeHandle,
  options: {
    maintainAspectRatio?: boolean;
    resizeFromCenter?: boolean;
    minSize?: number;
  } = {},
): ResizeElement[] {
  if (elements.length === 0) {
    return [];
  }

  const maintainAspectRatio = options.maintainAspectRatio ?? false;
  const resizeFromCenter = options.resizeFromCenter ?? false;
  const minSize = options.minSize ?? MIN_ELEMENT_SIZE;

  let { x, y, width, height } = nextGroupBounds;
  let activeHandle = handle;

  if (width < 0) {
    x += width;
    width = Math.abs(width);
    activeHandle = flipHandleHorizontal(activeHandle);
  }
  if (height < 0) {
    y += height;
    height = Math.abs(height);
    activeHandle = flipHandleVertical(activeHandle);
  }

  if (maintainAspectRatio && groupBoundsStart.height > 0) {
    const aspectRatio = groupBoundsStart.width / groupBoundsStart.height;
    const sized = applyAspectRatio(width, height, aspectRatio, activeHandle);
    width = sized.width;
    height = sized.height;
    if (isWest(activeHandle)) {
      x = groupBoundsStart.x + groupBoundsStart.width - width;
    }
    if (isNorth(activeHandle)) {
      y = groupBoundsStart.y + groupBoundsStart.height - height;
    }
  }

  if (resizeFromCenter) {
    const cx = groupBoundsStart.x + groupBoundsStart.width / 2;
    const cy = groupBoundsStart.y + groupBoundsStart.height / 2;
    x = cx - width / 2;
    y = cy - height / 2;
  }

  const normalized = normalizeBounds(x, y, width, height, minSize);
  const scaleX =
    groupBoundsStart.width === 0 ? 1 : normalized.width / groupBoundsStart.width;
  const scaleY =
    groupBoundsStart.height === 0
      ? 1
      : normalized.height / groupBoundsStart.height;

  return elements.map((element) => {
    const center = getElementCenter(element);
    const relCenterX = center.x - groupBoundsStart.x;
    const relCenterY = center.y - groupBoundsStart.y;

    const nextCenter = {
      x: normalized.x + relCenterX * scaleX,
      y: normalized.y + relCenterY * scaleY,
    };

    const nextWidth = Math.max(minSize, element.width * scaleX);
    const nextHeight = Math.max(minSize, element.height * scaleY);

    return {
      ...element,
      x: nextCenter.x - nextWidth / 2,
      y: nextCenter.y - nextHeight / 2,
      width: nextWidth,
      height: nextHeight,
    };
  });
}

export function resizeElements(
  elements: ResizeElement[],
  handle: ResizeHandle,
  pointerWorld: Point,
  groupBoundsStart: Bounds,
  options: {
    maintainAspectRatio?: boolean;
    resizeFromCenter?: boolean;
    minSize?: number;
  } = {},
): ResizeElement[] {
  if (elements.length === 1) {
    return [
      resizeSingleElement(elements[0], handle, pointerWorld, options),
    ];
  }

  const resizeFromCenter = options.resizeFromCenter ?? false;
  const maintainAspectRatio = options.maintainAspectRatio ?? false;
  const minSize = options.minSize ?? MIN_ELEMENT_SIZE;

  const cx = groupBoundsStart.x + groupBoundsStart.width / 2;
  const cy = groupBoundsStart.y + groupBoundsStart.height / 2;

  let px = pointerWorld.x;
  let py = pointerWorld.y;

  if (resizeFromCenter) {
    px = cx + (px - cx) * 2;
    py = cy + (py - cy) * 2;
  }

  let left = groupBoundsStart.x;
  let right = groupBoundsStart.x + groupBoundsStart.width;
  let top = groupBoundsStart.y;
  let bottom = groupBoundsStart.y + groupBoundsStart.height;

  if (handle.includes("e")) right = px;
  if (handle.includes("w")) left = px;
  if (handle.includes("s")) bottom = py;
  if (handle.includes("n")) top = py;

  if (left > right) {
    const swap = left;
    left = right;
    right = swap;
  }
  if (top > bottom) {
    const swap = top;
    top = bottom;
    bottom = swap;
  }

  let width = right - left;
  let height = bottom - top;

  let activeHandle = handle;
  if (width < 0) {
    left += width;
    width = -width;
    activeHandle = flipHandleHorizontal(activeHandle);
  }
  if (height < 0) {
    top += height;
    height = -height;
    activeHandle = flipHandleVertical(activeHandle);
  }

  if (maintainAspectRatio && groupBoundsStart.height > 0) {
    const aspectRatio = groupBoundsStart.width / groupBoundsStart.height;
    const sized = applyAspectRatio(width, height, aspectRatio, activeHandle);
    width = sized.width;
    height = sized.height;
    if (isWest(activeHandle)) {
      left = right - width;
    }
    if (isNorth(activeHandle)) {
      top = bottom - height;
    }
  }

  const nextGroupBounds = enforceMinSizeFromHandle(
    normalizeFlippedBounds(left, top, width, height),
    activeHandle,
    minSize,
  );

  return resizeMultiElements(
    elements,
    groupBoundsStart,
    nextGroupBounds,
    activeHandle,
    options,
  );
}

export function getHandleWorldPosition(
  bounds: Bounds,
  handle: ResizeHandle,
): Point {
  const { x, y, width, height } = bounds;
  const map: Record<ResizeHandle, Point> = {
    nw: { x, y },
    n: { x: x + width / 2, y },
    ne: { x: x + width, y },
    e: { x: x + width, y: y + height / 2 },
    se: { x: x + width, y: y + height },
    s: { x: x + width / 2, y: y + height },
    sw: { x, y: y + height },
    w: { x, y: y + height / 2 },
  };
  return map[handle];
}

export function getHandleWorldPositionsRotated(
  element: ResizeElement,
): Record<ResizeHandle, Point> {
  const local: Record<ResizeHandle, Point> = {
    nw: { x: 0, y: 0 },
    n: { x: element.width / 2, y: 0 },
    ne: { x: element.width, y: 0 },
    e: { x: element.width, y: element.height / 2 },
    se: { x: element.width, y: element.height },
    s: { x: element.width / 2, y: element.height },
    sw: { x: 0, y: element.height },
    w: { x: 0, y: element.height / 2 },
  };

  return Object.fromEntries(
    RESIZE_HANDLE_NAMES.map((handle) => [
      handle,
      localToWorld(local[handle], element),
    ]),
  ) as Record<ResizeHandle, Point>;
}

const RESIZE_HANDLE_NAMES: ResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

export function getSelectionBounds(elements: ResizeElement[]): Bounds {
  if (elements.length === 1) {
    const el = elements[0];
    return { x: el.x, y: el.y, width: el.width, height: el.height };
  }
  return getGroupBounds(elements);
}

export function getSelectionHandlePositions(
  elements: ResizeElement[],
): Record<ResizeHandle, Point> {
  const bounds = getSelectionBounds(elements);
  return Object.fromEntries(
    RESIZE_HANDLE_NAMES.map((handle) => [
      handle,
      getHandleWorldPosition(bounds, handle),
    ]),
  ) as Record<ResizeHandle, Point>;
}

export function clientToPage(
  clientX: number,
  clientY: number,
  containerRect: DOMRect,
  viewport: { offsetX: number; offsetY: number; scale: number },
): Point {
  const localX = clientX - containerRect.left;
  const localY = clientY - containerRect.top;
  return {
    x: (localX - viewport.offsetX) / viewport.scale,
    y: (localY - viewport.offsetY) / viewport.scale,
  };
}

export function pageToScreen(
  point: Point,
  viewport: { offsetX: number; offsetY: number; scale: number },
): Point {
  return {
    x: viewport.offsetX + point.x * viewport.scale,
    y: viewport.offsetY + point.y * viewport.scale,
  };
}

export function screenToPage(
  point: Point,
  viewport: { offsetX: number; offsetY: number; scale: number },
): Point {
  return {
    x: (point.x - viewport.offsetX) / viewport.scale,
    y: (point.y - viewport.offsetY) / viewport.scale,
  };
}
