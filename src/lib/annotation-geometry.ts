export function clampAnnotationRect(
  x: number,
  y: number,
  width: number,
  height: number,
  pageWidth: number,
  pageHeight: number,
) {
  const minSize = 5;
  let nextX = Math.max(0, Math.round(x));
  let nextY = Math.max(0, Math.round(y));
  let nextWidth = Math.max(minSize, Math.round(width));
  let nextHeight = Math.max(minSize, Math.round(height));

  if (nextX + nextWidth > pageWidth) {
    nextWidth = Math.max(minSize, pageWidth - nextX);
  }
  if (nextY + nextHeight > pageHeight) {
    nextHeight = Math.max(minSize, pageHeight - nextY);
  }
  if (nextX + nextWidth > pageWidth) {
    nextX = Math.max(0, pageWidth - nextWidth);
  }
  if (nextY + nextHeight > pageHeight) {
    nextY = Math.max(0, pageHeight - nextHeight);
  }

  return {
    x: nextX,
    y: nextY,
    width: nextWidth,
    height: nextHeight,
  };
}

export function normalizeKonvaRect(
  x: number,
  y: number,
  width: number,
  height: number,
  scaleX: number,
  scaleY: number,
) {
  let nextX = x;
  let nextY = y;
  let nextWidth = width * scaleX;
  let nextHeight = height * scaleY;

  if (nextWidth < 0) {
    nextX += nextWidth;
    nextWidth = Math.abs(nextWidth);
  }
  if (nextHeight < 0) {
    nextY += nextHeight;
    nextHeight = Math.abs(nextHeight);
  }

  return {
    x: nextX,
    y: nextY,
    width: Math.max(5, nextWidth),
    height: Math.max(5, nextHeight),
  };
}
