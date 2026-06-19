export interface AlignableRect {
  id: string | number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectionBounds {
  minX: number;
  maxRight: number;
  minY: number;
  maxBottom: number;
  centerX: number;
  centerY: number;
}

export type PositionUpdate = { x: number; y: number };

function buildPositionMap(
  objects: AlignableRect[],
  getPosition: (object: AlignableRect) => PositionUpdate,
): Map<string | number, PositionUpdate> {
  const updates = new Map<string | number, PositionUpdate>();

  for (const object of objects) {
    const next = getPosition(object);
    if (next.x !== object.x || next.y !== object.y) {
      updates.set(object.id, next);
    }
  }

  return updates;
}

export function getSelectionBounds(objects: AlignableRect[]): SelectionBounds {
  let minX = Infinity;
  let maxRight = -Infinity;
  let minY = Infinity;
  let maxBottom = -Infinity;

  for (const object of objects) {
    minX = Math.min(minX, object.x);
    maxRight = Math.max(maxRight, object.x + object.width);
    minY = Math.min(minY, object.y);
    maxBottom = Math.max(maxBottom, object.y + object.height);
  }

  return {
    minX,
    maxRight,
    minY,
    maxBottom,
    centerX: (minX + maxRight) / 2,
    centerY: (minY + maxBottom) / 2,
  };
}

export function alignLeft(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { minX } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: minX,
    y: object.y,
  }));
}

export function alignRight(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { maxRight } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: maxRight - object.width,
    y: object.y,
  }));
}

export function alignCenterX(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { centerX } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: centerX - object.width / 2,
    y: object.y,
  }));
}

export function alignTop(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { minY } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: object.x,
    y: minY,
  }));
}

export function alignBottom(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { maxBottom } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: object.x,
    y: maxBottom - object.height,
  }));
}

export function alignCenterY(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 2) return new Map();

  const { centerY } = getSelectionBounds(objects);
  return buildPositionMap(objects, (object) => ({
    x: object.x,
    y: centerY - object.height / 2,
  }));
}

export function distributeX(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 3) return new Map();

  const sorted = [...objects].sort((a, b) => a.x - b.x);
  const { minX, maxRight } = getSelectionBounds(sorted);
  const totalWidth = sorted.reduce((sum, object) => sum + object.width, 0);
  const gap = (maxRight - minX - totalWidth) / (sorted.length - 1);

  const updates = new Map<string | number, PositionUpdate>();
  let cursor = minX;

  for (const object of sorted) {
    const next = { x: cursor, y: object.y };
    if (next.x !== object.x || next.y !== object.y) {
      updates.set(object.id, next);
    }
    cursor += object.width + gap;
  }

  return updates;
}

export function distributeY(objects: AlignableRect[]): Map<string | number, PositionUpdate> {
  if (objects.length < 3) return new Map();

  const sorted = [...objects].sort((a, b) => a.y - b.y);
  const { minY, maxBottom } = getSelectionBounds(sorted);
  const totalHeight = sorted.reduce((sum, object) => sum + object.height, 0);
  const gap = (maxBottom - minY - totalHeight) / (sorted.length - 1);

  const updates = new Map<string | number, PositionUpdate>();
  let cursor = minY;

  for (const object of sorted) {
    const next = { x: object.x, y: cursor };
    if (next.x !== object.x || next.y !== object.y) {
      updates.set(object.id, next);
    }
    cursor += object.height + gap;
  }

  return updates;
}
