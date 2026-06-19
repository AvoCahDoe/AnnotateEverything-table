import { useState } from "react";
import { Archive, Download, FileJson, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/api/hooks";
import { useStorage } from "@/context/StorageContext";
import {
  archiveExportPercent,
  downloadProjectArchive,
  downloadProjectJson,
  type ArchiveExportProgress,
} from "@/lib/export/project-export";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ExportProjectMenuProps {
  projectId: number;
  projectName?: string;
  variant?: "default" | "compact";
}

function exportProgressLabel(progress: ArchiveExportProgress): string {
  if (progress.phase === "compressing") {
    return "Compressing archive…";
  }
  if (progress.total === 0) {
    return "Preparing export…";
  }
  return `Packaging page ${progress.current} of ${progress.total}…`;
}

export function ExportProjectMenu({
  projectId,
  projectName,
  variant = "default",
}: ExportProjectMenuProps) {
  const { storage } = useStorage();
  const { data: project } = useProject(projectId);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<"json" | "archive" | null>(null);
  const [archiveProgress, setArchiveProgress] =
    useState<ArchiveExportProgress | null>(null);

  const name = projectName ?? project?.name ?? "Project";
  const isExporting = loading !== null;

  const runExport = async (mode: "json" | "archive") => {
    if (!storage || !project) return;
    setLoading(mode);
    if (mode === "archive") {
      setArchiveProgress({ phase: "pages", current: 0, total: 0 });
    }
    try {
      if (mode === "json") {
        await downloadProjectJson(storage, project);
        toast.success("JSON export downloaded");
      } else {
        await downloadProjectArchive(storage, project, setArchiveProgress);
        toast.success("Archive export downloaded");
      }
      setOpen(false);
    } catch {
      toast.error("Export failed");
    } finally {
      setLoading(null);
      setArchiveProgress(null);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (isExporting) return;
    setOpen(next);
    if (!next) setArchiveProgress(null);
  };

  const progressPercent = archiveProgress
    ? archiveExportPercent(archiveProgress)
    : 0;

  return (
    <>
      <Button
        variant="outline"
        size={variant === "compact" ? "sm" : "default"}
        onClick={() => setOpen(true)}
      >
        <Download className="h-4 w-4" />
        <span className={variant === "compact" ? "hidden sm:inline" : undefined}>
          Export
        </span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Export project</DialogTitle>
            <DialogDescription>
              Choose how to export <span className="font-medium text-foreground">{name}</span>.
            </DialogDescription>
          </DialogHeader>

          {loading === "archive" && archiveProgress && (
            <div className="rounded-lg bg-muted/60 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Loader2 className="h-4 w-4 animate-spin" />
                {exportProgressLabel(archiveProgress)}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {Math.round(progressPercent)}%
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void runExport("json")}
              className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/40 disabled:opacity-60"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {loading === "json" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <FileJson className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="font-medium">JSON only</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Lightweight file with page sizes and bounding boxes — good for training pipelines.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void runExport("archive")}
              className="flex items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/40 disabled:opacity-60"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {loading === "archive" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Archive className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="font-medium">Full archive (ZIP)</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Organised folders with page images, per-page annotations, manifest, and flat index — compressed.
                </p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
