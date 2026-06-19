import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Annotation,
  AnnotationCreate,
  ExportPage,
  Page,
  Project,
  ProjectLabel,
  ProjectLayer,
  ProjectSettings,
} from "@/types";
import { useStorage } from "@/context/StorageContext";
import { fetchDocumentLabelStats, fetchProjectLabelStats } from "@/lib/project-label-stats";

function invalidateProjectStats(
  qc: ReturnType<typeof useQueryClient>,
  storage: ReturnType<typeof useStorage>["storage"],
) {
  qc.invalidateQueries({ queryKey: ["project-stats", storage?.mode] });
  qc.invalidateQueries({ queryKey: ["document-stats", storage?.mode] });
}

function invalidateDocumentAnnotations(
  qc: ReturnType<typeof useQueryClient>,
  storage: ReturnType<typeof useStorage>["storage"],
) {
  qc.invalidateQueries({ queryKey: ["document-annotations", storage?.mode] });
}

export function useProjects() {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["projects", storage?.mode],
    queryFn: () => storage!.listProjects(),
    enabled: !loading && !!storage,
  });
}

export function useProject(id: number) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["projects", storage?.mode, id],
    queryFn: () => storage!.getProject(id),
    enabled: !loading && !!storage && id > 0,
  });
}

export function useProjectLabelStats(projectId: number, project?: Project) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["project-stats", storage?.mode, projectId],
    queryFn: () => fetchProjectLabelStats(storage!, project!),
    enabled: !loading && !!storage && projectId > 0 && !!project,
  });
}

export function useDocumentLabelStats(
  projectId: number,
  documentId: number,
  project?: Project,
) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["document-stats", storage?.mode, projectId, documentId],
    queryFn: () =>
      fetchDocumentLabelStats(storage!, project!, documentId),
    enabled:
      !loading && !!storage && projectId > 0 && documentId > 0 && !!project,
  });
}

export function useCreateProject() {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => storage!.createProject(name),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] }),
  });
}

export function useDeleteProject() {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: number) => storage!.deleteProject(projectId),
    onSuccess: (_void, projectId) => {
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] });
      qc.removeQueries({ queryKey: ["projects", storage?.mode, projectId] });
      qc.removeQueries({ queryKey: ["documents", storage?.mode, projectId] });
    },
  });
}

export function useDocuments(projectId: number) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["documents", storage?.mode, projectId],
    queryFn: () => storage!.listDocuments(projectId),
    enabled: !loading && !!storage && projectId > 0,
  });
}

export function useDocument(documentId: number) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["documents", storage?.mode, "detail", documentId],
    queryFn: () => storage!.getDocument(documentId),
    enabled: !loading && !!storage && documentId > 0,
  });
}

export function useUploadDocument(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      file,
      onProgress,
    }: {
      file: File;
      onProgress?: (current: number, total: number) => void;
    }) => storage!.uploadDocument(projectId, file, onProgress),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["documents", storage?.mode, projectId],
      });
      invalidateProjectStats(qc, storage);
    },
  });
}

export function useDeleteDocument(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (documentId: number) => storage!.deleteDocument(documentId),
    onSuccess: (_void, documentId) => {
      qc.invalidateQueries({
        queryKey: ["documents", storage?.mode, projectId],
      });
      qc.removeQueries({
        queryKey: ["documents", storage?.mode, "detail", documentId],
      });
      qc.removeQueries({ queryKey: ["pages", storage?.mode, documentId] });
      invalidateProjectStats(qc, storage);
    },
  });
}

export function usePages(documentId: number) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["pages", storage?.mode, documentId],
    queryFn: () => storage!.listPages(documentId),
    enabled: !loading && !!storage && documentId > 0,
  });
}

export function usePageImageUrl(page: Page | undefined) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["page-image", storage?.mode, page?.id],
    queryFn: () => storage!.resolvePageImageUrl(page!),
    enabled: !loading && !!storage && !!page,
    staleTime: Infinity,
  });
}

export function useAnnotations(pageId: number) {
  const { storage, loading } = useStorage();
  return useQuery({
    queryKey: ["annotations", storage?.mode, pageId],
    queryFn: () => storage!.listAnnotations(pageId),
    enabled: !loading && !!storage && pageId > 0,
  });
}

export function useDocumentAnnotations(
  documentId: number,
  pages: Page[] | undefined,
) {
  const { storage, loading } = useStorage();
  const pageIds = pages?.map((page) => page.id).join(",") ?? "";
  return useQuery({
    queryKey: ["document-annotations", storage?.mode, documentId, pageIds],
    queryFn: async () => {
      if (!pages?.length) return [];
      const batches = await Promise.all(
        pages.map((page) => storage!.listAnnotations(page.id)),
      );
      return batches.flat();
    },
    enabled: !loading && !!storage && documentId > 0 && !!pages?.length,
  });
}

export function useCreateAnnotation(pageId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AnnotationCreate) =>
      storage!.createAnnotation(pageId, payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["annotations", storage?.mode, pageId],
      });
      invalidateDocumentAnnotations(qc, storage);
      invalidateProjectStats(qc, storage);
    },
  });
}

export function useUpdateAnnotation(pageId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: Partial<AnnotationCreate> & { id: number }) =>
      storage!.updateAnnotation(pageId, id, payload),
    onMutate: ({ id, ...payload }) => {
      const key = ["annotations", storage?.mode, pageId];
      qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Annotation[]>(key);
      if (previous) {
        qc.setQueryData(
          key,
          previous.map((ann) =>
            ann.id === id ? { ...ann, ...payload } : ann,
          ),
        );
      }
      return { previous };
    },
    onSuccess: (updated) => {
      const key = ["annotations", storage?.mode, pageId];
      qc.setQueryData<Annotation[]>(key, (prev) =>
        prev?.map((ann) => (ann.id === updated.id ? updated : ann)) ?? prev,
      );
      invalidateDocumentAnnotations(qc, storage);
      invalidateProjectStats(qc, storage);
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        qc.setQueryData(
          ["annotations", storage?.mode, pageId],
          context.previous,
        );
      }
    },
  });
}

export function useDeleteAnnotation(pageId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => storage!.deleteAnnotation(pageId, id),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["annotations", storage?.mode, pageId],
      });
      invalidateDocumentAnnotations(qc, storage);
      invalidateProjectStats(qc, storage);
    },
  });
}

export function useUpdateProjectLayers(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (layers: ProjectLayer[]) =>
      storage!.updateProjectLayers(projectId, layers),
    onSuccess: (data) => {
      qc.setQueryData(["projects", storage?.mode, projectId], data);
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] });
    },
  });
}

export function useUpdateProjectLabels(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (labels: ProjectLabel[]) =>
      storage!.updateProjectLabels(projectId, labels),
    onSuccess: (data) => {
      qc.setQueryData(["projects", storage?.mode, projectId], data);
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] });
    },
  });
}

export function useUpdateProjectName(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => storage!.updateProjectName(projectId, name),
    onSuccess: (data) => {
      qc.setQueryData(["projects", storage?.mode, projectId], data);
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] });
    },
  });
}

export function useUpdateProjectSettings(projectId: number) {
  const { storage } = useStorage();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: ProjectSettings) =>
      storage!.updateProjectSettings(projectId, settings),
    onSuccess: (data) => {
      qc.setQueryData(["projects", storage?.mode, projectId], data);
      qc.invalidateQueries({ queryKey: ["projects", storage?.mode] });
    },
  });
}

export async function exportProjectData(
  storage: NonNullable<ReturnType<typeof useStorage>["storage"]>,
  projectId: number,
): Promise<ExportPage[]> {
  return storage.exportProject(projectId);
}
