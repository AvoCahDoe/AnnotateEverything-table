import { describe, expect, it } from "vitest";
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
} from "./alignment.utils";

const fixtures: AlignableRect[] = [
  { id: 1, x: 10, y: 20, width: 40, height: 30 },
  { id: 2, x: 80, y: 50, width: 20, height: 10 },
  { id: 3, x: 50, y: 10, width: 30, height: 20 },
];

const distributeFixtures: AlignableRect[] = [
  { id: 1, x: 0, y: 0, width: 20, height: 10 },
  { id: 2, x: 60, y: 0, width: 20, height: 10 },
  { id: 3, x: 100, y: 0, width: 20, height: 10 },
];

const distributeYFixtures: AlignableRect[] = [
  { id: 1, x: 0, y: 0, width: 10, height: 20 },
  { id: 2, x: 0, y: 60, width: 10, height: 20 },
  { id: 3, x: 0, y: 100, width: 10, height: 20 },
];

describe("alignment.utils", () => {
  it("alignLeft sets all x to min x", () => {
    const updates = alignLeft(fixtures);
    expect(updates.get(1)).toBeUndefined();
    expect(updates.get(2)).toEqual({ x: 10, y: 50 });
    expect(updates.get(3)).toEqual({ x: 10, y: 10 });
  });

  it("alignRight aligns right edges", () => {
    const updates = alignRight(fixtures);
    expect(updates.get(1)).toEqual({ x: 60, y: 20 });
    expect(updates.get(2)).toBeUndefined();
    expect(updates.get(3)).toEqual({ x: 70, y: 10 });
  });

  it("alignCenterX uses selection bbox center", () => {
    const updates = alignCenterX(fixtures);
    expect(updates.get(1)?.x).toBe(35);
    expect(updates.get(2)?.x).toBe(45);
    expect(updates.get(3)?.x).toBe(40);
  });

  it("alignTop sets all y to min y", () => {
    const updates = alignTop(fixtures);
    expect(updates.get(1)).toEqual({ x: 10, y: 10 });
    expect(updates.get(2)).toEqual({ x: 80, y: 10 });
    expect(updates.has(3)).toBe(false);
  });

  it("alignBottom aligns bottom edges", () => {
    const updates = alignBottom(fixtures);
    expect(updates.get(1)).toEqual({ x: 10, y: 30 });
    expect(updates.get(2)).toBeUndefined();
    expect(updates.get(3)).toEqual({ x: 50, y: 40 });
  });

  it("alignCenterY uses selection bbox center", () => {
    const updates = alignCenterY(fixtures);
    expect(updates.get(1)).toBeUndefined();
    expect(updates.get(2)?.y).toBe(30);
    expect(updates.get(3)?.y).toBe(25);
  });

  it("distributeX spaces objects evenly", () => {
    const updates = distributeX(distributeFixtures);
    expect(updates.get(1)).toBeUndefined();
    expect(updates.get(2)).toEqual({ x: 50, y: 0 });
    expect(updates.get(3)).toBeUndefined();
  });

  it("distributeY spaces objects evenly", () => {
    const updates = distributeY(distributeYFixtures);
    expect(updates.get(1)).toBeUndefined();
    expect(updates.get(2)).toEqual({ x: 0, y: 50 });
    expect(updates.get(3)).toBeUndefined();
  });

  it("returns empty map for fewer than 2 objects", () => {
    expect(alignLeft([fixtures[0]]).size).toBe(0);
  });

  it("distribute returns empty map for fewer than 3 objects", () => {
    expect(distributeX(fixtures.slice(0, 2)).size).toBe(0);
    expect(distributeY(fixtures.slice(0, 2)).size).toBe(0);
  });
});
