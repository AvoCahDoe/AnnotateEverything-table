/** PDF user space is 72 dpi. */
export const PDF_POINT_DPI = 72;

/** Target rasterization dpi for crisp text while staying within canvas limits. */
export const TARGET_RENDER_DPI = 200;

/** Stay within typical WebGL / Konva texture limits. */
export const MAX_CANVAS_DIMENSION = 4096;

export const MIN_RENDER_SCALE = 0.25;
export const MAX_RENDER_SCALE = 4;

export function computePdfRenderScale(
  pageWidthPts: number,
  pageHeightPts: number,
): number {
  if (pageWidthPts <= 0 || pageHeightPts <= 0) {
    return 1;
  }

  let scale = TARGET_RENDER_DPI / PDF_POINT_DPI;
  const maxDimPts = Math.max(pageWidthPts, pageHeightPts);
  const scaledMax = maxDimPts * scale;

  if (scaledMax > MAX_CANVAS_DIMENSION) {
    scale = MAX_CANVAS_DIMENSION / maxDimPts;
  }

  return Math.min(MAX_RENDER_SCALE, Math.max(MIN_RENDER_SCALE, scale));
}
