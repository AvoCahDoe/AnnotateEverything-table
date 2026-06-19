import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  Annotation,
  AnnotationCreate,
  Document,
  ExportPage,
  Page,
  Project,
  ProjectLabel,
  ProjectLayer,
  ProjectSettings,
} from "@/types";
import { DEFAULT_PROJECT_LABELS, exportLabelName } from "@/constants/labels";
import {
  createDefaultLayer,
  DEFAULT_LAYER_ID,
  getLayerById,
  labelsFromLayers,
  normalizeAnnotationLayer,
  normalizeProject,
  normalizeProjectLayers,
  prepareLayersForStorage,
} from "@/constants/layers";
import {
  documentFolderName,
  exportImagePath,
} from "@/lib/export/export-paths";
import type { RenderedPage } from "@/lib/pdf/renderer";

interface Counters {
  project: number;
  document: number;
  page: number;
  annotation: number;
}

interface BboxDB extends DBSchema {
  meta: { key: string; value: Counters };
  projects: { key: number; value: Project };
  documents: { key: number; value: Document; indexes: { "by-project": number } };
  pages: { key: number; value: Page; indexes: { "by-document": number } };
  pageImages: { key: number; value: Blob };
  annotations: {
    key: number;
    value: Annotation;
    indexes: { "by-page": number };
  };
}

const DB_NAME = "table-bbox";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<BboxDB>> | null = null;
const blobUrlCache = new Map<number, string>();

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<BboxDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore("meta");
        db.createObjectStore("projects", { keyPath: "id" });
        const docs = db.createObjectStore("documents", { keyPath: "id" });
        docs.createIndex("by-project", "project_id");
        const pages = db.createObjectStore("pages", { keyPath: "id" });
        pages.createIndex("by-document", "document_id");
        db.createObjectStore("pageImages");
        const anns = db.createObjectStore("annotations", { keyPath: "id" });
        anns.createIndex("by-page", "page_id");
      },
    });
  }
  return dbPromise;
}

async function getCounters(db: IDBPDatabase<BboxDB>): Promise<Counters> {
  const existing = await db.get("meta", "counters");
  if (existing) return existing;
  const counters: Counters = {
    project: 0,
    document: 0,
    page: 0,
    annotation: 0,
  };
  await db.put("meta", counters, "counters");
  return counters;
}

async function nextId(
  db: IDBPDatabase<BboxDB>,
  key: keyof Counters,
): Promise<number> {
  const counters = await getCounters(db);
  counters[key] += 1;
  await db.put("meta", counters, "counters");
  return counters[key];
}

export function getLocalPageImageUrl(pageId: number, blob: Blob): string {
  const cached = blobUrlCache.get(pageId);
  if (cached) return cached;
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(pageId, url);
  return url;
}

export function revokePageImageUrl(pageId: number) {
  const url = blobUrlCache.get(pageId);
  if (url) {
    URL.revokeObjectURL(url);
    blobUrlCache.delete(pageId);
  }
}

function withLabels(project: Project): Project {
  return normalizeProject(project);
}

export const localDb = {
  async listProjects(): Promise<Project[]> {
    const db = await getDb();
    const all = await db.getAll("projects");
    return all
      .map(withLabels)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  },

  async createProject(name: string): Promise<Project> {
    const db = await getDb();
    const layers = [createDefaultLayer()];
    const project: Project = {
      id: await nextId(db, "project"),
      name,
      labels: labelsFromLayers(layers),
      layers,
      created_at: new Date().toISOString(),
    };
    await db.put("projects", project);
    return project;
  },

  async getProject(id: number): Promise<Project | undefined> {
    const db = await getDb();
    const project = await db.get("projects", id);
    return project ? withLabels(project) : undefined;
  },

  async updateProjectLabels(
    projectId: number,
    labels: ProjectLabel[],
  ): Promise<Project> {
    const db = await getDb();
    const project = await db.get("projects", projectId);
    if (!project) throw new Error("Project not found");
    const normalized = normalizeProject(project);
    const layers = normalized.layers!.map((layer, index) =>
      index === 0 ? { ...layer, labels } : layer,
    );
    const updated = {
      ...project,
      labels,
      layers,
    };
    await db.put("projects", updated);
    return withLabels(updated);
  },

  async updateProjectLayers(
    projectId: number,
    layers: ProjectLayer[],
  ): Promise<Project> {
    const db = await getDb();
    const project = await db.get("projects", projectId);
    if (!project) throw new Error("Project not found");
    const prepared = prepareLayersForStorage(layers);
    const updated = {
      ...project,
      layers: prepared,
      labels: labelsFromLayers(prepared),
    };
    await db.put("projects", updated);
    return withLabels(updated);
  },

  async updateProjectName(projectId: number, name: string): Promise<Project> {
    const db = await getDb();
    const project = await db.get("projects", projectId);
    if (!project) throw new Error("Project not found");
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Project name cannot be empty");
    const updated = { ...project, name: trimmed };
    await db.put("projects", updated);
    return withLabels(updated);
  },

  async updateProjectSettings(
    projectId: number,
    settings: ProjectSettings,
  ): Promise<Project> {
    const db = await getDb();
    const project = await db.get("projects", projectId);
    if (!project) throw new Error("Project not found");
    const updated = { ...project, settings };
    await db.put("projects", updated);
    return withLabels(updated);
  },

  async deleteProject(projectId: number): Promise<void> {
    const db = await getDb();
    const project = await db.get("projects", projectId);
    if (!project) throw new Error("Project not found");

    const documents = await db.getAllFromIndex(
      "documents",
      "by-project",
      projectId,
    );

    for (const doc of documents) {
      const pages = await db.getAllFromIndex("pages", "by-document", doc.id);
      for (const page of pages) {
        revokePageImageUrl(page.id);
        const annotations = await db.getAllFromIndex(
          "annotations",
          "by-page",
          page.id,
        );
        for (const ann of annotations) {
          await db.delete("annotations", ann.id);
        }
        await db.delete("pageImages", page.id);
        await db.delete("pages", page.id);
      }
      await db.delete("documents", doc.id);
    }

    await db.delete("projects", projectId);
  },

  async deleteDocument(documentId: number): Promise<void> {
    const db = await getDb();
    const doc = await db.get("documents", documentId);
    if (!doc) throw new Error("Document not found");

    const pages = await db.getAllFromIndex("pages", "by-document", documentId);
    for (const page of pages) {
      revokePageImageUrl(page.id);
      const annotations = await db.getAllFromIndex(
        "annotations",
        "by-page",
        page.id,
      );
      for (const ann of annotations) {
        await db.delete("annotations", ann.id);
      }
      await db.delete("pageImages", page.id);
      await db.delete("pages", page.id);
    }
    await db.delete("documents", documentId);
  },

  async listDocuments(projectId: number): Promise<Document[]> {
    const db = await getDb();
    const all = await db.getAllFromIndex("documents", "by-project", projectId);
    const withCounts = await Promise.all(
      all.map(async (doc) => {
        const pages = await db.getAllFromIndex("pages", "by-document", doc.id);
        return { ...doc, page_count: pages.length };
      }),
    );
    return withCounts.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  },

  async getDocument(id: number): Promise<Document | undefined> {
    const db = await getDb();
    const doc = await db.get("documents", id);
    if (!doc) return undefined;
    const pages = await db.getAllFromIndex("pages", "by-document", id);
    return { ...doc, page_count: pages.length };
  },

  async createDocument(
    projectId: number,
    filename: string,
    renderedPages: RenderedPage[],
  ): Promise<Document> {
    const db = await getDb();
    const docId = await nextId(db, "document");
    const document: Document = {
      id: docId,
      project_id: projectId,
      filename,
      created_at: new Date().toISOString(),
      page_count: renderedPages.length,
    };
    await db.put("documents", document);

    for (const rp of renderedPages) {
      const pageId = await nextId(db, "page");
      const page: Page = {
        id: pageId,
        document_id: docId,
        page_number: rp.pageNumber,
        image_path: `page_${String(rp.pageNumber).padStart(3, "0")}.${rp.imageExtension ?? "jpg"}`,
        width: rp.width,
        height: rp.height,
        image_url: "",
      };
      await db.put("pages", page);
      await db.put("pageImages", rp.blob, pageId);
    }

    return document;
  },

  async listPages(documentId: number): Promise<Page[]> {
    const db = await getDb();
    const pages = await db.getAllFromIndex("pages", "by-document", documentId);
    return pages
      .sort((a, b) => a.page_number - b.page_number)
      .map((p) => ({ ...p, image_url: `local://${p.id}` }));
  },

  async getPageBlob(pageId: number): Promise<Blob | undefined> {
    const db = await getDb();
    return db.get("pageImages", pageId);
  },

  async listAnnotations(pageId: number): Promise<Annotation[]> {
    const db = await getDb();
    const annotations = await db.getAllFromIndex("annotations", "by-page", pageId);
    return annotations.map(normalizeAnnotationLayer);
  },

  async createAnnotation(
    pageId: number,
    data: AnnotationCreate,
  ): Promise<Annotation> {
    const db = await getDb();
    const annotation: Annotation = normalizeAnnotationLayer({
      id: await nextId(db, "annotation"),
      page_id: pageId,
      ...data,
      layer_id: data.layer_id ?? DEFAULT_LAYER_ID,
    });
    await db.put("annotations", annotation);
    return annotation;
  },

  async updateAnnotation(
    pageId: number,
    id: number,
    data: Partial<AnnotationCreate>,
  ): Promise<Annotation> {
    const db = await getDb();
    const existing = await db.get("annotations", id);
    if (!existing || existing.page_id !== pageId) {
      throw new Error("Annotation not found");
    }
    const updated = { ...existing, ...data };
    await db.put("annotations", updated);
    return updated;
  },

  async deleteAnnotation(pageId: number, id: number): Promise<void> {
    const db = await getDb();
    const existing = await db.get("annotations", id);
    if (existing?.page_id === pageId) {
      await db.delete("annotations", id);
    }
  },

  async restoreAnnotation(
    pageId: number,
    annotation: Annotation,
  ): Promise<Annotation> {
    const db = await getDb();
    if (annotation.page_id !== pageId) {
      throw new Error("Annotation page mismatch");
    }
    await db.put("annotations", annotation);
    return annotation;
  },

  async exportProject(projectId: number): Promise<ExportPage[]> {
    const db = await getDb();
    const projectRecord = await db.get("projects", projectId);
    const project = projectRecord ? normalizeProject(projectRecord) : null;
    const documents = await db.getAllFromIndex(
      "documents",
      "by-project",
      projectId,
    );
    const result: ExportPage[] = [];

    for (const doc of documents) {
      const docFolder = documentFolderName(doc);
      const pages = await db.getAllFromIndex("pages", "by-document", doc.id);
      for (const page of pages.sort((a, b) => a.page_number - b.page_number)) {
        const annotations = await db.getAllFromIndex(
          "annotations",
          "by-page",
          page.id,
        );
        result.push({
          document_id: doc.id,
          document_filename: doc.filename,
          page_id: page.id,
          page_number: page.page_number,
          image: exportImagePath(docFolder, page.page_number),
          width: page.width,
          height: page.height,
          annotations: annotations.map((annotation) => {
            const normalized = normalizeAnnotationLayer(annotation);
            const layer = project
              ? getLayerById(normalizeProjectLayers(project), normalized.layer_id)
              : undefined;
            return {
              layer: layer?.name ?? normalized.layer_id,
              label: exportLabelName(
                normalized.label,
                layer?.labels ?? project?.labels ?? DEFAULT_PROJECT_LABELS,
              ),
              bbox: [
                normalized.x,
                normalized.y,
                normalized.x + normalized.width,
                normalized.y + normalized.height,
              ],
            };
          }),
        });
      }
    }
    return result;
  },
};
