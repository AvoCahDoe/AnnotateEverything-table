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
import { api, imageUrl } from "@/api/client";
import {
  getLocalPageImageUrl,
  localDb,
  revokePageImageUrl,
} from "./local-db";
import {
  isPdfFile,
  renderImageFile,
  renderPdfToImages,
} from "@/lib/pdf/renderer";

export type StorageMode = "local" | "api";

export interface StorageAdapter {
  mode: StorageMode;
  listProjects(): Promise<Project[]>;
  createProject(name: string): Promise<Project>;
  getProject(id: number): Promise<Project | undefined>;
  deleteProject(projectId: number): Promise<void>;
  updateProjectLabels(
    projectId: number,
    labels: ProjectLabel[],
  ): Promise<Project>;
  updateProjectLayers(
    projectId: number,
    layers: ProjectLayer[],
  ): Promise<Project>;
  updateProjectName(projectId: number, name: string): Promise<Project>;
  updateProjectSettings(
    projectId: number,
    settings: ProjectSettings,
  ): Promise<Project>;
  listDocuments(projectId: number): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  deleteDocument(documentId: number): Promise<void>;
  uploadDocument(
    projectId: number,
    file: File,
    onProgress?: (current: number, total: number) => void,
  ): Promise<Document>;
  listPages(documentId: number): Promise<Page[]>;
  resolvePageImageUrl(page: Page): Promise<string>;
  listAnnotations(pageId: number): Promise<Annotation[]>;
  createAnnotation(pageId: number, data: AnnotationCreate): Promise<Annotation>;
  updateAnnotation(
    pageId: number,
    id: number,
    data: Partial<AnnotationCreate>,
  ): Promise<Annotation>;
  deleteAnnotation(pageId: number, id: number): Promise<void>;
  restoreAnnotation(pageId: number, annotation: Annotation): Promise<Annotation>;
  exportProject(projectId: number): Promise<ExportPage[]>;
  getPageImageBlob(page: Page): Promise<Blob | undefined>;
}

class LocalAdapter implements StorageAdapter {
  mode: StorageMode = "local";

  listProjects = () => localDb.listProjects();
  createProject = (name: string) => localDb.createProject(name);
  getProject = (id: number) => localDb.getProject(id);
  deleteProject = (projectId: number) => localDb.deleteProject(projectId);
  updateProjectLabels = (projectId: number, labels: ProjectLabel[]) =>
    localDb.updateProjectLabels(projectId, labels);
  updateProjectLayers = (projectId: number, layers: ProjectLayer[]) =>
    localDb.updateProjectLayers(projectId, layers);
  updateProjectName = (projectId: number, name: string) =>
    localDb.updateProjectName(projectId, name);
  updateProjectSettings = (projectId: number, settings: ProjectSettings) =>
    localDb.updateProjectSettings(projectId, settings);
  listDocuments = (pid: number) => localDb.listDocuments(pid);
  getDocument = (id: number) => localDb.getDocument(id);
  deleteDocument = (documentId: number) => localDb.deleteDocument(documentId);

  async uploadDocument(
    projectId: number,
    file: File,
    onProgress?: (current: number, total: number) => void,
  ) {
    const rendered = isPdfFile(file)
      ? await renderPdfToImages(file, onProgress)
      : [await renderImageFile(file)];
    return localDb.createDocument(projectId, file.name, rendered);
  }

  listPages = (docId: number) => localDb.listPages(docId);

  async resolvePageImageUrl(page: Page): Promise<string> {
    const blob = await localDb.getPageBlob(page.id);
    if (!blob) return "";
    return getLocalPageImageUrl(page.id, blob);
  }

  listAnnotations = (pageId: number) => localDb.listAnnotations(pageId);
  createAnnotation = (pageId: number, data: AnnotationCreate) =>
    localDb.createAnnotation(pageId, data);
  updateAnnotation = (pageId: number, id: number, data: Partial<AnnotationCreate>) =>
    localDb.updateAnnotation(pageId, id, data);
  deleteAnnotation = (pageId: number, id: number) =>
    localDb.deleteAnnotation(pageId, id);
  restoreAnnotation = (pageId: number, annotation: Annotation) =>
    localDb.restoreAnnotation(pageId, annotation);
  exportProject = (projectId: number) => localDb.exportProject(projectId);
  getPageImageBlob = (page: Page) => localDb.getPageBlob(page.id);
}

class ApiAdapter implements StorageAdapter {
  mode: StorageMode = "api";

  async listProjects() {
    const { data } = await api.get<Project[]>("/api/projects");
    return data;
  }

  async createProject(name: string) {
    const { data } = await api.post<Project>("/api/projects", { name });
    return data;
  }

  async getProject(id: number) {
    const { data } = await api.get<Project>(`/api/projects/${id}`);
    return data;
  }

  async deleteProject(projectId: number) {
    await api.delete(`/api/projects/${projectId}`);
  }

  async updateProjectLabels(projectId: number, labels: ProjectLabel[]) {
    const { data } = await api.patch<Project>(
      `/api/projects/${projectId}/labels`,
      { labels },
    );
    return data;
  }

  async updateProjectLayers(projectId: number, layers: ProjectLayer[]) {
    const { data } = await api.patch<Project>(
      `/api/projects/${projectId}/layers`,
      { layers },
    );
    return data;
  }

  async updateProjectName(projectId: number, name: string) {
    const { data } = await api.patch<Project>(`/api/projects/${projectId}`, {
      name,
    });
    return data;
  }

  async updateProjectSettings(projectId: number, settings: ProjectSettings) {
    const { data } = await api.patch<Project>(
      `/api/projects/${projectId}/settings`,
      settings,
    );
    return data;
  }

  async listDocuments(projectId: number) {
    const { data } = await api.get<Document[]>(
      `/api/projects/${projectId}/documents`,
    );
    return data;
  }

  async getDocument(id: number) {
    const { data } = await api.get<Document>(`/api/documents/${id}`);
    return data;
  }

  async deleteDocument(documentId: number) {
    await api.delete(`/api/documents/${documentId}`);
  }

  async uploadDocument(projectId: number, file: File) {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post<Document>(
      `/api/projects/${projectId}/documents`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  }

  async listPages(documentId: number) {
    const { data } = await api.get<Page[]>(
      `/api/documents/${documentId}/pages`,
    );
    return data;
  }

  async resolvePageImageUrl(page: Page) {
    return imageUrl(page.image_url);
  }

  async listAnnotations(pageId: number) {
    const { data } = await api.get<Annotation[]>(
      `/api/pages/${pageId}/annotations`,
    );
    return data;
  }

  async createAnnotation(pageId: number, payload: AnnotationCreate) {
    const { data } = await api.post<Annotation>(
      `/api/pages/${pageId}/annotations`,
      payload,
    );
    return data;
  }

  async updateAnnotation(
    pageId: number,
    id: number,
    payload: Partial<AnnotationCreate>,
  ) {
    const { data } = await api.patch<Annotation>(
      `/api/pages/${pageId}/annotations/${id}`,
      payload,
    );
    return data;
  }

  async deleteAnnotation(pageId: number, id: number) {
    await api.delete(`/api/pages/${pageId}/annotations/${id}`);
  }

  async restoreAnnotation(pageId: number, annotation: Annotation) {
    const { data } = await api.put<Annotation>(
      `/api/pages/${pageId}/annotations/${annotation.id}`,
      {
        layer_id: annotation.layer_id,
        label: annotation.label,
        x: annotation.x,
        y: annotation.y,
        width: annotation.width,
        height: annotation.height,
      },
    );
    return data;
  }

  async exportProject(projectId: number) {
    const { data } = await api.get<ExportPage[]>(
      `/api/projects/${projectId}/export`,
    );
    return data;
  }

  async getPageImageBlob(page: Page): Promise<Blob | undefined> {
    const url = await this.resolvePageImageUrl(page);
    if (!url) return undefined;
    const res = await fetch(url);
    if (!res.ok) return undefined;
    return res.blob();
  }
}

function resolveApiUrl(): string {
  const env = import.meta.env.VITE_API_URL;
  if (env === "") return "";
  if (env) return env;
  return "http://localhost:8000";
}

async function probeApi(): Promise<boolean> {
  try {
    const base = resolveApiUrl();
    const healthUrl = base ? `${base}/health` : "/health";
    const res = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createStorageAdapter(): Promise<StorageAdapter> {
  const mode = import.meta.env.VITE_STORAGE_MODE as string | undefined;

  if (mode === "local") return new LocalAdapter();
  if (mode === "api") return new ApiAdapter();

  const apiAvailable = await probeApi();
  return apiAvailable ? new ApiAdapter() : new LocalAdapter();
}

export { revokePageImageUrl };
