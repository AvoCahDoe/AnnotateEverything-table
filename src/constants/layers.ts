import type { Annotation, Project, ProjectLabel, ProjectLayer } from "@/types";
import {
  DEFAULT_PROJECT_LABELS,
  assignIncrementalShortcuts,
  getLabelColor,
  getLabelName,
  normalizeProjectLabels,
  slugify,
} from "@/constants/labels";
import { normalizeProjectSettings } from "@/constants/project-settings";

export const DEFAULT_LAYER_ID = "default";

export function createDefaultLayer(labels?: ProjectLabel[]): ProjectLayer {
  return {
    id: DEFAULT_LAYER_ID,
    name: "Default",
    labels: normalizeProjectLabels(labels),
  };
}

export function normalizeProjectLayers(
  project: Pick<Project, "layers" | "labels">,
): ProjectLayer[] {
  if (project.layers?.length) {
    return project.layers.map((layer) => ({
      ...layer,
      labels: normalizeProjectLabels(layer.labels),
    }));
  }
  return [createDefaultLayer(project.labels)];
}

export function normalizeProject(project: Project): Project {
  const layers = normalizeProjectLayers(project);
  return {
    ...project,
    layers,
    labels: layers[0]?.labels ?? normalizeProjectLabels(project.labels),
    settings: normalizeProjectSettings(project.settings),
  };
}

export function normalizeAnnotationLayer(annotation: Annotation): Annotation {
  return {
    ...annotation,
    layer_id: annotation.layer_id ?? DEFAULT_LAYER_ID,
  };
}

export function uniqueLayerId(name: string, existing: ProjectLayer[]): string {
  const base = slugify(name) || "layer";
  if (!existing.some((layer) => layer.id === base)) return base;
  let index = 2;
  while (existing.some((layer) => layer.id === `${base}_${index}`)) index++;
  return `${base}_${index}`;
}

export function getLayerById(
  layers: ProjectLayer[],
  layerId: string,
): ProjectLayer | undefined {
  return layers.find((layer) => layer.id === layerId);
}

export function getLayerLabels(
  layers: ProjectLayer[],
  layerId: string,
): ProjectLabel[] {
  return getLayerById(layers, layerId)?.labels ?? [];
}

export function getLabelColorForAnnotation(
  layers: ProjectLayer[],
  annotation: Pick<Annotation, "label" | "layer_id">,
): string {
  const layerId = annotation.layer_id ?? DEFAULT_LAYER_ID;
  return getLabelColor(annotation.label, getLayerLabels(layers, layerId));
}

export function getLabelNameForAnnotation(
  layers: ProjectLayer[],
  annotation: Pick<Annotation, "label" | "layer_id">,
): string {
  const layerId = annotation.layer_id ?? DEFAULT_LAYER_ID;
  return getLabelName(annotation.label, getLayerLabels(layers, layerId));
}

export function prepareLayersForStorage(layers: ProjectLayer[]): ProjectLayer[] {
  return layers.map((layer) => ({
    ...layer,
    labels: assignIncrementalShortcuts(layer.labels),
  }));
}

export function labelsFromLayers(layers: ProjectLayer[]): ProjectLabel[] {
  return layers[0]?.labels ?? [...DEFAULT_PROJECT_LABELS];
}
