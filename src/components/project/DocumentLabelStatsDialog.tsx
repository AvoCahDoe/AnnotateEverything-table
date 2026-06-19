import { BarChart3, Loader2 } from "lucide-react";
import { useDocumentLabelStats, useProject } from "@/api/hooks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LabelStatsDisplay, StatTile } from "@/components/project/LabelStatsDisplay";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/types";

interface DocumentLabelStatsDialogProps {
  projectId: number;
  documentId: number | null;
  documentName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DocumentLabelStatsDialog({
  projectId,
  documentId,
  documentName,
  open,
  onOpenChange,
}: DocumentLabelStatsDialogProps) {
  const { data: project } = useProject(projectId);
  const name = documentName ?? "this document";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Document statistics
          </DialogTitle>
          <DialogDescription>
            Annotation counts for{" "}
            <span className="font-medium text-foreground">{name}</span>.
          </DialogDescription>
        </DialogHeader>
        {open && documentId != null && (
          <DocumentLabelStatsContent
            project={project}
            projectId={projectId}
            documentId={documentId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DocumentLabelStatsContent({
  project,
  projectId,
  documentId,
}: {
  project: Project | undefined;
  projectId: number;
  documentId: number;
}) {
  const { data: stats, isLoading } = useDocumentLabelStats(
    projectId,
    documentId,
    project,
  );

  if (!project) return null;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading stats…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Annotations" value={stats.totalAnnotations} />
        <StatTile label="Pages" value={stats.totalPages} />
      </div>

      <LabelStatsDisplay
        totalAnnotations={stats.totalAnnotations}
        labels={stats.labels}
        emptyMessage="No annotations yet. Draw boxes on this document to see label breakdowns."
      />
    </div>
  );
}
