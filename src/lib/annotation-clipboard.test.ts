import { describe, expect, it } from "vitest";
import type { Annotation } from "@/types";
import {
  copyAnnotationsToClipboard,
  pasteClipboardAnnotations,
} from "./annotation-clipboard";

const annotations: Annotation[] = [
  { id: 1, page_id: 1, layer_id: "default", label: "title", x: 10, y: 20, width: 40, height: 30 },
  { id: 2, page_id: 1, layer_id: "default", label: "body", x: 100, y: 50, width: 20, height: 10 },
];

describe("annotation-clipboard", () => {
  it("copies selected annotations", () => {
    expect(copyAnnotationsToClipboard(annotations, [1, 2])).toBe(true);
    expect(pasteClipboardAnnotations(500, 500)).toEqual([
      { layer_id: "default", label: "title", x: 20, y: 30, width: 40, height: 30 },
      { layer_id: "default", label: "body", x: 110, y: 60, width: 20, height: 10 },
    ]);
  });

  it("offsets each subsequent paste", () => {
    copyAnnotationsToClipboard(annotations, [1]);
    pasteClipboardAnnotations(500, 500);
    expect(pasteClipboardAnnotations(500, 500)).toEqual([
      { layer_id: "default", label: "title", x: 30, y: 40, width: 40, height: 30 },
    ]);
  });

  it("clamps pasted boxes to the page", () => {
    copyAnnotationsToClipboard(
      [{ id: 3, page_id: 1, layer_id: "default", label: "title", x: 88, y: 88, width: 10, height: 10 }],
      [3],
    );
    const [pasted] = pasteClipboardAnnotations(100, 100);
    expect(pasted).toEqual({
      layer_id: "default",
      label: "title",
      x: 95,
      y: 95,
      width: 5,
      height: 5,
    });
  });

  it("returns false when nothing is selected", () => {
    expect(copyAnnotationsToClipboard(annotations, [])).toBe(false);
  });
});
