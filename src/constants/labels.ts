import type { ProjectLabel } from "@/types";

export const PRESET_COLORS = [
  "#f59e0b",
  "#22c55e",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#3b82f6",
  "#06b6d4",
  "#64748b",
  "#84cc16",
  "#f97316",
  "#a855f7",
  "#14b8a6",
];

export const DEFAULT_PROJECT_LABELS: ProjectLabel[] = [
  { id: "table", name: "Table", color: "#ef4444", shortcut: "1" },
  { id: "header_row", name: "Header Row", color: "#8b5cf6", shortcut: "2" },
  { id: "row", name: "Row", color: "#3b82f6", shortcut: "3" },
  { id: "cell", name: "Cell", color: "#22c55e", shortcut: "4" },
  { id: "caption", name: "Caption", color: "#06b6d4", shortcut: "5" },
  { id: "footer_row", name: "Footer Row", color: "#64748b", shortcut: "6" },
];

export const DETECTION_PROJECT_LABELS: ProjectLabel[] = [
  { id: "table", name: "Table", color: "#ef4444", shortcut: "1" },
];

export const CELLS_PROJECT_LABELS: ProjectLabel[] = [
  { id: "table", name: "Table", color: "#ef4444", shortcut: "1" },
  { id: "cell", name: "Cell", color: "#22c55e", shortcut: "2" },
];

export type LabelPresetId = "table_structure" | "detection" | "cells";

export const LABEL_PRESETS: {
  id: LabelPresetId;
  name: string;
  labels: ProjectLabel[];
}[] = [
  {
    id: "table_structure",
    name: "Table Structure",
    labels: DEFAULT_PROJECT_LABELS,
  },
  { id: "detection", name: "Detection", labels: DETECTION_PROJECT_LABELS },
  { id: "cells", name: "Cells", labels: CELLS_PROJECT_LABELS },
];

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 48) || "label";
}

export function uniqueLabelId(name: string, existing: ProjectLabel[]): string {
  const base = slugify(name);
  if (!existing.some((l) => l.id === base)) return base;
  let i = 2;
  while (existing.some((l) => l.id === `${base}_${i}`)) i++;
  return `${base}_${i}`;
}

export function getLabelColor(labelId: string, labels: ProjectLabel[]): string {
  return labels.find((l) => l.id === labelId)?.color ?? "#6366f1";
}

export function getLabelName(labelId: string, labels: ProjectLabel[]): string {
  return labels.find((l) => l.id === labelId)?.name ?? labelId.replace(/_/g, " ");
}

/** Resolve stored label id to display name for export JSON. */
export function exportLabelName(
  labelId: string,
  labels: ProjectLabel[],
): string {
  return getLabelName(labelId, labels);
}

export function normalizeProjectLabels(
  labels?: ProjectLabel[] | null,
): ProjectLabel[] {
  const base = !labels?.length ? [...DEFAULT_PROJECT_LABELS] : labels;
  return assignIncrementalShortcuts(base);
}

export function nextLabelColor(index: number): string {
  return PRESET_COLORS[index % PRESET_COLORS.length];
}

/** Single-key shortcut for label at index: 1–9, then 0, then a–z. */
export function shortcutForIndex(index: number): string | undefined {
  if (index < 9) return String(index + 1);
  if (index === 9) return "0";
  const letterIndex = index - 10;
  if (letterIndex < 26) return String.fromCharCode(97 + letterIndex);
  return undefined;
}

/** Assign shortcuts 1, 2, 3… in list order. */
export function assignIncrementalShortcuts(labels: ProjectLabel[]): ProjectLabel[] {
  return labels.map((label, index) => ({
    ...label,
    shortcut: shortcutForIndex(index),
  }));
}

export function formatLabelShortcuts(labels: ProjectLabel[]): string {
  const keys = labels
    .map((l) => l.shortcut?.trim())
    .filter((s): s is string => Boolean(s));
  return keys.length > 0 ? keys.join(" · ") : "none";
}
