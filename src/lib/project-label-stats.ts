import { getLabelName } from "@/constants/labels";
import { getLayerById, normalizeProjectLayers } from "@/constants/layers";
import type { StorageAdapter } from "@/lib/storage/adapter";
import type { Project, ProjectLabel } from "@/types";

export interface LabelStat extends ProjectLabel {
  layerId: string;
  layerName: string;
  count: number;
}

export interface ProjectLabelStats {
  totalDocuments: number;
  totalPages: number;
  totalAnnotations: number;
  labels: LabelStat[];
}

export interface DocumentLabelStats {
  totalPages: number;
  totalAnnotations: number;
  labels: LabelStat[];
}

function buildLabelStatsFromCounts(
  counts: Map<string, number>,
  project: Project,
): LabelStat[] {
  const layers = normalizeProjectLayers(project);
  const labels: LabelStat[] = [];

  for (const layer of layers) {
    for (const label of layer.labels) {
      const key = `${layer.id}:${label.id}`;
      const count = counts.get(key) ?? 0;
      if (count > 0) {
        labels.push({
          ...label,
          layerId: layer.id,
          layerName: layer.name,
          count,
        });
      }
    }
  }

  for (const [key, count] of counts) {
    if (labels.some((label) => `${label.layerId}:${label.id}` === key)) continue;
    const [layerId, labelId] = key.split(":");
    const layer = getLayerById(layers, layerId);
    labels.push({
      id: labelId,
      name: getLabelName(labelId, layer?.labels ?? project.labels),
      color: "#64748b",
      layerId,
      layerName: layer?.name ?? layerId,
      count,
    });
  }

  labels.sort(
    (a, b) =>
      a.layerName.localeCompare(b.layerName) ||
      b.count - a.count ||
      a.name.localeCompare(b.name),
  );

  return labels;
}

async function collectAnnotationCounts(
  storage: StorageAdapter,
  pageIds: number[],
): Promise<{ counts: Map<string, number>; totalAnnotations: number }> {
  const counts = new Map<string, number>();
  let totalAnnotations = 0;

  for (const pageId of pageIds) {
    const annotations = await storage.listAnnotations(pageId);
    totalAnnotations += annotations.length;
    for (const ann of annotations) {
      const key = `${ann.layer_id}:${ann.label}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return { counts, totalAnnotations };
}

export async function fetchDocumentLabelStats(
  storage: StorageAdapter,
  project: Project,
  documentId: number,
): Promise<DocumentLabelStats> {
  const pages = await storage.listPages(documentId);
  const pageIds = pages.map((page) => page.id);
  const { counts, totalAnnotations } = await collectAnnotationCounts(
    storage,
    pageIds,
  );

  return {
    totalPages: pages.length,
    totalAnnotations,
    labels: buildLabelStatsFromCounts(counts, project),
  };
}

export async function fetchProjectLabelStats(
  storage: StorageAdapter,
  project: Project,
): Promise<ProjectLabelStats> {
  const documents = await storage.listDocuments(project.id);
  const counts = new Map<string, number>();
  let totalPages = 0;
  let totalAnnotations = 0;

  for (const doc of documents) {
    const pages = await storage.listPages(doc.id);
    totalPages += pages.length;
    for (const page of pages) {
      const annotations = await storage.listAnnotations(page.id);
      totalAnnotations += annotations.length;
      for (const ann of annotations) {
        const key = `${ann.layer_id}:${ann.label}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }

  const labels = buildLabelStatsFromCounts(counts, project);

  return {
    totalDocuments: documents.length,
    totalPages,
    totalAnnotations,
    labels,
  };
}
