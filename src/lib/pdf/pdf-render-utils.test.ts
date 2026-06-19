import { describe, expect, it } from "vitest";
import {
  MAX_CANVAS_DIMENSION,
  TARGET_RENDER_DPI,
  computePdfRenderScale,
} from "./pdf-render-utils";

describe("computePdfRenderScale", () => {
  it("targets ~200 dpi for a letter-sized page", () => {
    const scale = computePdfRenderScale(612, 792);
    expect(scale).toBeCloseTo(TARGET_RENDER_DPI / 72, 2);
  });

  it("caps scale for very large pages", () => {
    const scale = computePdfRenderScale(10000, 14000);
    const width = 10000 * scale;
    const height = 14000 * scale;
    expect(Math.max(width, height)).toBeLessThanOrEqual(MAX_CANVAS_DIMENSION + 1);
  });

  it("never returns zero or negative scale", () => {
    expect(computePdfRenderScale(20000, 30000)).toBeGreaterThan(0);
  });
});
