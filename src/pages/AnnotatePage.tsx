import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAnnotations,
  useCreateAnnotation,
  useDeleteAnnotation,
  useDocumentAnnotations,
  useDocument,
  usePageImageUrl,
  usePages,
  useProject,
  useUpdateAnnotation,
} from "@/api/hooks";
import { useStorage } from "@/context/StorageContext";
import { AnnotationCanvas } from "@/components/canvas/AnnotationCanvas";
import { CanvasToolbar } from "@/components/canvas/CanvasToolbar";
import { AlignToolbar } from "@/components/canvas/AlignToolbar";
import { PageThumbnail } from "@/components/canvas/PageThumbnail";
import { LabelPanel } from "@/components/annotation/LabelPanel";
import { AnnotationList } from "@/components/annotation/AnnotationList";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useAnnotationHistory, type HistoryEntry } from "@/hooks/useAnnotationHistory";
import { useAlignmentActions } from "@/hooks/useAlignmentActions";
import { useAnnotationStore, useIsManipulating } from "@/stores/annotationStore";
import {
  copyAnnotationsToClipboard,
  pasteClipboardAnnotations,
} from "@/lib/annotation-clipboard";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatLabelShortcuts } from "@/constants/labels";
import {
  formatNavKeyLabel,
  normalizeProjectSettings,
} from "@/constants/project-settings";
import {
  getLayerById,
  getLayerLabels,
  getLabelNameForAnnotation,
  normalizeProjectLayers,
} from "@/constants/layers";
import { LayerPanel } from "@/components/annotation/LayerPanel";
import { ProjectLabelSettingsDialog } from "@/components/project/ProjectLabelSettingsDialog";
import { DeleteDocumentDialog } from "@/components/project/DeleteDocumentDialog";
import { DocumentLabelStatsDialog } from "@/components/project/DocumentLabelStatsDialog";
import { ExportProjectMenu } from "@/components/project/ExportProjectMenu";
import { CuteTip } from "@/components/tips/CuteTip";

export function AnnotatePage() {
  const { projectId, documentId } = useParams<{
    projectId: string;
    documentId: string;
  }>();
  const docId = Number(documentId);
  const projId = Number(projectId);
  const navigate = useNavigate();
  const { storage } = useStorage();
  const queryClient = useQueryClient();

  const { data: project } = useProject(projId);
  const { data: doc } = useDocument(docId);
  const { data: pages, isLoading: pagesLoading } = usePages(docId);
  const [pageIndex, setPageIndex] = useState(0);
  const [labelSettingsOpen, setLabelSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const pageThumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const currentPage = pages?.[pageIndex];
  const pageId = currentPage?.id ?? 0;

  const { data: imgSrc, isLoading: imageLoading } =
    usePageImageUrl(currentPage);
  const { data: annotations = [] } = useAnnotations(pageId);
  const { data: documentAnnotations = [] } = useDocumentAnnotations(
    docId,
    pages,
  );
  const createAnnotation = useCreateAnnotation(pageId);
  const updateAnnotation = useUpdateAnnotation(pageId);
  const deleteAnnotation = useDeleteAnnotation(pageId);
  const history = useAnnotationHistory(pageId);

  const {
    selectedIds,
    selectOne,
    setSelectedIds,
    clearSelection,
    activeLabel,
    setActiveLabel,
    activeLayer,
    setActiveLayer,
  } = useAnnotationStore();
  const isManipulating = useIsManipulating();

  const primarySelectedId = selectedIds[selectedIds.length - 1] ?? null;

  const alignmentActions = useAlignmentActions({
    pageId,
    pageWidth: currentPage?.width ?? 0,
    pageHeight: currentPage?.height ?? 0,
    annotations,
    selectedIds,
    updateAnnotation,
    recordBatchUpdate: history.recordBatchUpdate,
  });

  const projectLayers = normalizeProjectLayers(project ?? { labels: [] });
  const projectSettings = normalizeProjectSettings(project?.settings);
  const activeLayerLabels = getLayerLabels(projectLayers, activeLayer);
  const activeLayerConfig =
    getLayerById(projectLayers, activeLayer) ?? projectLayers[0];

  const documentLayerAnnotations = useMemo(
    () =>
      documentAnnotations.filter((ann) => ann.layer_id === activeLayer),
    [documentAnnotations, activeLayer],
  );

  const handleSelectFromList = useCallback(
    (ann: { id: number; page_id: number }) => {
      const nextIndex = pages?.findIndex((page) => page.id === ann.page_id) ?? -1;
      if (nextIndex >= 0 && nextIndex !== pageIndex) {
        setPageIndex(nextIndex);
      }
      selectOne(ann.id);
    },
    [pages, pageIndex, selectOne],
  );

  const refreshAnnotations = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["annotations", storage?.mode, pageId],
    });
    await queryClient.invalidateQueries({
      queryKey: ["document-annotations", storage?.mode],
    });
  }, [pageId, queryClient, storage?.mode]);

  const deleteById = useCallback(
    (id: number, trackHistory = true) => {
      const existing = annotations.find((ann) => ann.id === id);
      if (trackHistory && existing) {
        history.recordDelete(existing);
      }
      deleteAnnotation.mutate(id);
    },
    [annotations, deleteAnnotation, history],
  );

  const deleteSelected = useCallback(() => {
    for (const id of [...selectedIds]) {
      deleteById(id);
    }
    clearSelection();
  }, [clearSelection, deleteById, selectedIds]);

  const handleCopy = useCallback(() => {
    copyAnnotationsToClipboard(annotations, selectedIds);
  }, [annotations, selectedIds]);

  const handlePaste = useCallback(async () => {
    const pageWidth = currentPage?.width ?? 0;
    const pageHeight = currentPage?.height ?? 0;
    if (pageWidth <= 0 || pageHeight <= 0) return;

    const items = pasteClipboardAnnotations(
      pageWidth,
      pageHeight,
      activeLayer,
    );
    if (items.length === 0) return;

    try {
      const created = await Promise.all(
        items.map((item) => createAnnotation.mutateAsync(item)),
      );
      for (const ann of created) {
        history.recordCreate(ann);
      }
      setSelectedIds(created.map((ann) => ann.id));
    } catch {
      toast.error("Failed to paste annotation");
    }
  }, [
    activeLayer,
    createAnnotation,
    currentPage?.height,
    currentPage?.width,
    history,
    setSelectedIds,
  ]);

  const applyHistoryEntry = useCallback(
    async (entry: HistoryEntry, direction: "undo" | "redo") => {
      if (!storage) return;

      await history.runApplying(async () => {
        if (entry.kind === "create") {
          if (direction === "undo") {
            await storage.deleteAnnotation(pageId, entry.annotation.id);
            if (selectedIds.includes(entry.annotation.id)) {
              clearSelection();
            }
          } else {
            await storage.restoreAnnotation(pageId, entry.annotation);
            selectOne(entry.annotation.id);
          }
        } else if (entry.kind === "delete") {
          if (direction === "undo") {
            await storage.restoreAnnotation(pageId, entry.annotation);
            selectOne(entry.annotation.id);
          } else {
            await storage.deleteAnnotation(pageId, entry.annotation.id);
            if (selectedIds.includes(entry.annotation.id)) {
              clearSelection();
            }
          }
        } else if (entry.kind === "batch-update") {
          for (const change of entry.changes) {
            const target = direction === "undo" ? change.before : change.after;
            await storage.updateAnnotation(pageId, target.id, {
              layer_id: target.layer_id,
              label: target.label,
              x: target.x,
              y: target.y,
              width: target.width,
              height: target.height,
            });
          }
        } else {
          const target = direction === "undo" ? entry.before : entry.after;
          await storage.updateAnnotation(pageId, target.id, {
            layer_id: target.layer_id,
            label: target.label,
            x: target.x,
            y: target.y,
            width: target.width,
            height: target.height,
          });
          selectOne(target.id);
        }
        await refreshAnnotations();
      });
    },
    [
      history,
      pageId,
      refreshAnnotations,
      clearSelection,
      selectOne,
      selectedIds,
      storage,
    ],
  );

  const handleUndo = useCallback(async () => {
    const entry = history.takeUndo();
    if (!entry) return;
    await applyHistoryEntry(entry, "undo");
  }, [applyHistoryEntry, history]);

  const handleRedo = useCallback(async () => {
    const entry = history.takeRedo();
    if (!entry) return;
    await applyHistoryEntry(entry, "redo");
  }, [applyHistoryEntry, history]);

  useEffect(() => {
    if (!projectLayers.some((layer) => layer.id === activeLayer)) {
      setActiveLayer(projectLayers[0]?.id ?? "default");
    }
  }, [projectLayers, activeLayer, setActiveLayer]);

  useEffect(() => {
    if (activeLayerLabels.length === 0) return;
    if (!activeLayerLabels.some((label) => label.id === activeLabel)) {
      setActiveLabel(activeLayerLabels[0].id);
    }
  }, [activeLayerLabels, activeLabel, setActiveLabel]);

  const goPrev = () => setPageIndex((i) => Math.max(0, i - 1));
  const goNext = () =>
    setPageIndex((i) => Math.min((pages?.length ?? 1) - 1, i + 1));

  useEffect(() => {
    setPageIndex(0);
    clearSelection();
  }, [docId, clearSelection]);

  useEffect(() => {
    if (!pages?.length) return;
    setPageIndex((index) => Math.min(index, pages.length - 1));
  }, [pages]);

  useEffect(() => {
    const node = pageThumbRefs.current[pageIndex];
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [pageIndex, pages?.length]);

  useKeyboardShortcuts({
    labels: activeLayerLabels,
    pageNavPrevKey: projectSettings.pageNavPrevKey,
    pageNavNextKey: projectSettings.pageNavNextKey,
    onPrevPage: goPrev,
    onNextPage: goNext,
    onDelete: () => {
      if (selectedIds.length > 0) {
        deleteSelected();
      }
    },
    onAssignLabel: (labelId) => {
      for (const id of selectedIds) {
        const before = annotations.find((ann) => ann.id === id);
        if (!before || before.layer_id !== activeLayer) continue;
        history.recordUpdate(before, { ...before, label: labelId });
        updateAnnotation.mutate({ id, label: labelId });
      }
    },
    onUndo: handleUndo,
    onRedo: handleRedo,
    onCopy: handleCopy,
    onPaste: handlePaste,
  });

  if (pagesLoading) {
    return (
      <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center gap-3">
        <Skeleton className="h-8 w-8 rounded-full" />
        <p className="text-sm text-muted-foreground">Loading document…</p>
      </div>
    );
  }

  if (!pages || pages.length === 0) {
    return (
      <div className="flex h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">No pages found in this document.</p>
        <Button variant="outline" asChild>
          <Link to={`/projects/${projId}`}>Back to project</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="flex items-center justify-between border-b border-border bg-card/50 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="icon" className="shrink-0" asChild>
            <Link to={`/projects/${projId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {doc?.filename}
            </p>
            <p className="text-xs text-muted-foreground">
              Page {pageIndex + 1} of {pages.length}
              {currentPage && ` · ${currentPage.width}×${currentPage.height}px`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLabelSettingsOpen(true)}
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setStatsOpen(true)}
            aria-label="Document statistics"
          >
            <BarChart3 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setDeleteOpen(true)}
            aria-label="Delete document"
            className="text-muted-foreground hover:border-destructive/50 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <ExportProjectMenu
            projectId={projId}
            projectName={project?.name}
            variant="compact"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={goPrev}
            disabled={pageIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={goNext}
            disabled={pageIndex >= pages.length - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-36 shrink-0 flex-col border-r border-border bg-muted/20 p-2 sm:w-40 md:w-44 xl:w-52">
          <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Pages
          </p>
          <ScrollArea className="flex-1">
            <div className="grid gap-2 pr-1">
              {pages.map((p, i) => (
                <PageThumbnail
                  key={p.id}
                  ref={(node) => {
                    pageThumbRefs.current[i] = node;
                  }}
                  page={p}
                  layers={projectLayers}
                  isActive={i === pageIndex}
                  showAnnotations
                  onClick={() => {
                    setPageIndex(i);
                    clearSelection();
                  }}
                />
              ))}
            </div>
          </ScrollArea>
        </aside>

        <div className="relative min-w-0 flex-1">
          <div className="absolute left-4 top-4 z-10">
            <CanvasToolbar
              canDelete={selectedIds.length > 0}
              onDelete={deleteSelected}
            />
          </div>
          {isManipulating && selectedIds.length >= 2 && (
            <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2">
              <AlignToolbar {...alignmentActions} />
            </div>
          )}
          {currentPage && (
            <AnnotationCanvas
              imageUrl={imgSrc ?? ""}
              imageLoading={imageLoading}
              pageWidth={currentPage.width}
              pageHeight={currentPage.height}
              layers={projectLayers}
              annotations={annotations}
              onCreate={async (data) => {
                try {
                  const ann = await createAnnotation.mutateAsync(data);
                  history.recordCreate(ann);
                  clearSelection();
                } catch {
                  toast.error("Failed to save annotation");
                }
              }}
              onUpdate={(id, data) => {
                const before = annotations.find((ann) => ann.id === id);
                if (before) {
                  history.recordUpdate(before, { ...before, ...data });
                }
                updateAnnotation.mutate({ id, ...data });
              }}
              onDelete={(id) => {
                deleteById(id);
              }}
            />
          )}
        </div>

        <aside className="w-64 shrink-0 border-l border-border bg-card xl:w-72">
          <Tabs defaultValue="labels" className="flex h-full flex-col p-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="labels">Labels</TabsTrigger>
              <TabsTrigger value="list">
                Boxes ({documentLayerAnnotations.length})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="labels" className="flex-1 overflow-auto">
              <LayerPanel
                layers={projectLayers}
                onEditLayers={() => setLabelSettingsOpen(true)}
              />
              <div className="my-4 border-t border-border" />
              <LabelPanel
                labels={activeLayerLabels}
                onEditLabels={() => setLabelSettingsOpen(true)}
                onLabelChange={(labelId) => {
                  for (const id of selectedIds) {
                    const before = annotations.find((ann) => ann.id === id);
                    if (!before || before.layer_id !== activeLayer) continue;
                    history.recordUpdate(before, { ...before, label: labelId });
                    updateAnnotation.mutate({ id, label: labelId });
                  }
                }}
              />
              <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
                Shortcuts:{" "}
                <kbd className="rounded bg-muted px-1">
                  {formatLabelShortcuts(activeLayerLabels)}
                </kbd>{" "}
                labels · <kbd className="rounded bg-muted px-1">Shift</kbd>+click
                multi-select · <kbd className="rounded bg-muted px-1">Shift</kbd>
                lock ratio · <kbd className="rounded bg-muted px-1">Alt</kbd> from
                center · <kbd className="rounded bg-muted px-1">Space</kbd>+drag
                pan ·{" "}
                <kbd className="rounded bg-muted px-1">
                  {formatNavKeyLabel(projectSettings.pageNavPrevKey)}
                </kbd>
                /
                <kbd className="rounded bg-muted px-1">
                  {formatNavKeyLabel(projectSettings.pageNavNextKey)}
                </kbd>{" "}
                pages · <kbd className="rounded bg-muted px-1">Del</kbd> remove ·{" "}
                <kbd className="rounded bg-muted px-1">Ctrl+C</kbd>/
                <kbd className="rounded bg-muted px-1">Ctrl+V</kbd> copy/paste ·{" "}
                <kbd className="rounded bg-muted px-1">Ctrl+Z</kbd> undo ·{" "}
                <kbd className="rounded bg-muted px-1">Ctrl+Y</kbd> redo
              </p>
            </TabsContent>
            <TabsContent value="list" className="flex-1 overflow-hidden">
              {activeLayerConfig ? (
                <AnnotationList
                  annotations={documentLayerAnnotations}
                  activeLayer={activeLayerConfig}
                  pages={pages ?? []}
                  currentPageId={currentPage?.id}
                  onSelectAnnotation={handleSelectFromList}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No layer selected.
                </p>
              )}
              {primarySelectedId != null && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Selected {selectedIds.length > 1 ? `${selectedIds.length} boxes` : "1 box"}
                  {" · "}layer:{" "}
                  {getLayerById(
                    projectLayers,
                    annotations.find((ann) => ann.id === primarySelectedId)
                      ?.layer_id ?? activeLayer,
                  )?.name ?? activeLayer}
                  {" · "}label:{" "}
                  {getLabelNameForAnnotation(
                    projectLayers,
                    annotations.find((ann) => ann.id === primarySelectedId) ?? {
                      layer_id: activeLayer,
                      label: activeLabel,
                    },
                  )}
                </p>
              )}
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      <ProjectLabelSettingsDialog
        projectId={projId}
        projectName={project?.name}
        open={labelSettingsOpen}
        onOpenChange={setLabelSettingsOpen}
      />
      <DeleteDocumentDialog
        projectId={projId}
        documentId={docId}
        filename={doc?.filename}
        pageCount={pages?.length}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate(`/projects/${projId}`)}
      />
      <DocumentLabelStatsDialog
        projectId={projId}
        documentId={docId}
        documentName={doc?.filename}
        open={statsOpen}
        onOpenChange={setStatsOpen}
      />

      <CuteTip
        tipId="annotate-basics"
        emoji="🎨"
        title="Annotation time!"
        placement="annotate"
        enabled={!pagesLoading && (pages?.length ?? 0) > 0}
      >
        Pick a label, grab the <strong>draw</strong> tool, and press number keys
        for speed. Hold <kbd>Ctrl</kbd> to temporarily select. You&apos;ve got
        this!
      </CuteTip>
    </div>
  );
}
