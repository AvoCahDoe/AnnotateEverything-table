import JSZip from "jszip";
import { exportLabelName } from "@/constants/labels";
import {
  getLayerById,
  normalizeProjectLayers,
} from "@/constants/layers";
import {
  documentFolderName,
  padPage,
  safePathSegment,
} from "@/lib/export/export-paths";
import type { StorageAdapter } from "@/lib/storage/adapter";
import type { Annotation, ExportPage, Project } from "@/types";

function extensionForBlob(blob: Blob, fallbackPath: string): string {
  if (blob.type === "image/png") return "png";
  if (blob.type === "image/webp") return "webp";
  if (blob.type === "image/jpeg") return "jpg";
  const fromPath = fallbackPath.match(/\.[a-z0-9]+$/i)?.[0]?.slice(1);
  return fromPath || "jpg";
}

export interface ExportPageDetail extends ExportPage {
  relative_image: string;
}

export interface ProjectManifest {
  version: 1;
  exported_at: string;
  project: Pick<Project, "id" | "name" | "created_at" | "labels" | "layers">;
  documents: {
    id: number;
    filename: string;
    page_count: number;
    folder: string;
  }[];
}

export interface ArchiveExportProgress {
  phase: "pages" | "compressing";
  current: number;
  total: number;
}

function reportArchiveProgress(
  onProgress: ((progress: ArchiveExportProgress) => void) | undefined,
  progress: ArchiveExportProgress,
) {
  onProgress?.(progress);
}

export function archiveExportPercent(progress: ArchiveExportProgress): number {
  if (progress.phase === "pages") {
    if (progress.total === 0) return 0;
    return (progress.current / progress.total) * 85;
  }
  return 85 + (progress.current / progress.total) * 15;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function mapAnnotationForExport(a: Annotation, project: Project) {
  const layers = normalizeProjectLayers(project);
  const layer = getLayerById(layers, a.layer_id);
  const layerLabels = layer?.labels ?? project.labels;
  return {
    id: a.id,
    layer: layer?.name ?? a.layer_id,
    layer_id: a.layer_id,
    label: exportLabelName(a.label, layerLabels),
    x: a.x,
    y: a.y,
    width: a.width,
    height: a.height,
    bbox: [a.x, a.y, a.x + a.width, a.y + a.height] as [number, number, number, number],
  };
}

export async function collectProjectExportPages(
  storage: StorageAdapter,
  project: Project,
): Promise<ExportPageDetail[]> {
  const documents = await storage.listDocuments(project.id);
  const pages: ExportPageDetail[] = [];

  for (const doc of documents) {
    const docFolder = documentFolderName(doc);
    const docPages = await storage.listPages(doc.id);

    for (const page of docPages) {
      const annotations = await storage.listAnnotations(page.id);
      const blob = await storage.getPageImageBlob(page);
      const imageExt = extensionForBlob(blob ?? new Blob(), page.image_path);
      const pageFolder = `page_${padPage(page.page_number)}`;
      const relativeImage = `documents/${docFolder}/pages/${pageFolder}/image.${imageExt}`;

      pages.push({
        document_id: doc.id,
        document_filename: doc.filename,
        page_id: page.id,
        page_number: page.page_number,
        relative_image: relativeImage,
        image: `${docFolder}/pages/${pageFolder}/image.${imageExt}`,
        width: page.width,
        height: page.height,
        annotations: annotations.map((annotation) => {
          const layer = getLayerById(
            normalizeProjectLayers(project),
            annotation.layer_id,
          );
          return {
            layer: layer?.name ?? annotation.layer_id,
            label: exportLabelName(
              annotation.label,
              layer?.labels ?? project.labels,
            ),
            bbox: [
              annotation.x,
              annotation.y,
              annotation.x + annotation.width,
              annotation.y + annotation.height,
            ],
          };
        }),
      });
    }
  }

  return pages;
}

export async function downloadProjectJson(
  storage: StorageAdapter,
  project: Project,
): Promise<void> {
  const data = await collectProjectExportPages(storage, project);
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${safePathSegment(project.name)}_annotations.json`);
}

export async function downloadProjectArchive(
  storage: StorageAdapter,
  project: Project,
  onProgress?: (progress: ArchiveExportProgress) => void,
): Promise<void> {
  const root = safePathSegment(project.name);
  const zip = new JSZip();
  const exportedAt = new Date().toISOString();
  const documents = await storage.listDocuments(project.id);
  const flatAnnotations: ExportPageDetail[] = [];

  let totalPages = 0;
  for (const doc of documents) {
    const docPages = await storage.listPages(doc.id);
    totalPages += docPages.length;
  }
  reportArchiveProgress(onProgress, { phase: "pages", current: 0, total: totalPages });

  let processedPages = 0;

  const manifest: ProjectManifest = {
    version: 1,
    exported_at: exportedAt,
    project: {
      id: project.id,
      name: project.name,
      created_at: project.created_at,
      labels: project.labels,
      layers: normalizeProjectLayers(project),
    },
    documents: [],
  };

  zip.file(
    `${root}/README.txt`,
    [
      "TableBBox export",
      "===============",
      "",
      `${root}/manifest.json       Project metadata and label definitions`,
      `${root}/annotations.json    All pages (flat index)`,
      `${root}/documents/          Per-document folders`,
      "  <document>/document.json  Document metadata",
      "  <document>/pages/         Rendered page images + annotations",
      "    page_NNN/image.<ext>",
      "    page_NNN/annotations.json",
      "",
      `Exported: ${exportedAt}`,
    ].join("\n"),
  );

  for (const doc of documents) {
    const docFolder = documentFolderName(doc);
    const docPath = `${root}/documents/${docFolder}`;
    const docPages = await storage.listPages(doc.id);

    manifest.documents.push({
      id: doc.id,
      filename: doc.filename,
      page_count: docPages.length,
      folder: `documents/${docFolder}`,
    });

    zip.file(
      `${docPath}/document.json`,
      JSON.stringify(
        {
          id: doc.id,
          project_id: doc.project_id,
          filename: doc.filename,
          created_at: doc.created_at,
          page_count: docPages.length,
        },
        null,
        2,
      ),
    );

    for (const page of docPages) {
      const pageFolder = `page_${padPage(page.page_number)}`;
      const pagePath = `${docPath}/pages/${pageFolder}`;
      const annotations = await storage.listAnnotations(page.id);
      const annotationPayload = annotations.map((a: Annotation) =>
        mapAnnotationForExport(a, project),
      );

      const blob = await storage.getPageImageBlob(page);
      const imageExt = extensionForBlob(blob ?? new Blob(), page.image_path);
      const relativeImage = `documents/${docFolder}/pages/${pageFolder}/image.${imageExt}`;

      zip.file(
        `${pagePath}/annotations.json`,
        JSON.stringify(
          {
            page_id: page.id,
            page_number: page.page_number,
            width: page.width,
            height: page.height,
            image: `image.${imageExt}`,
            annotations: annotationPayload,
          },
          null,
          2,
        ),
      );

      if (blob) {
        zip.file(`${pagePath}/image.${imageExt}`, blob);
      }

      flatAnnotations.push({
        document_id: doc.id,
        document_filename: doc.filename,
        page_id: page.id,
        page_number: page.page_number,
        relative_image: relativeImage,
        image: `${docFolder}/pages/${pageFolder}/image.${imageExt}`,
        width: page.width,
        height: page.height,
        annotations: annotationPayload.map(({ layer, label, bbox }) => ({
          layer,
          label,
          bbox,
        })),
      });

      processedPages += 1;
      reportArchiveProgress(onProgress, {
        phase: "pages",
        current: processedPages,
        total: totalPages,
      });
    }
  }

  zip.file(`${root}/manifest.json`, JSON.stringify(manifest, null, 2));
  zip.file(`${root}/annotations.json`, JSON.stringify(flatAnnotations, null, 2));

  reportArchiveProgress(onProgress, {
    phase: "compressing",
    current: 0,
    total: 100,
  });

  const archive = await zip.generateAsync(
    {
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    },
    (metadata) => {
      reportArchiveProgress(onProgress, {
        phase: "compressing",
        current: metadata.percent,
        total: 100,
      });
    },
  );

  triggerDownload(archive, `${root}_export.zip`);
}

export { safePathSegment } from "@/lib/export/export-paths";
