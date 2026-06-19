import { BarChart3, Loader2 } from "lucide-react";
import { useProject, useProjectLabelStats } from "@/api/hooks";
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

interface ProjectLabelStatsDialogProps {
  projectId: number;
  projectName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectLabelStatsDialog({
  projectId,
  projectName,
  open,
  onOpenChange,
}: ProjectLabelStatsDialogProps) {
  const { data: project } = useProject(projectId);
  const name = projectName ?? project?.name ?? "Project";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Label statistics
          </DialogTitle>
          <DialogDescription>
            Annotation counts across all documents in{" "}
            <span className="font-medium text-foreground">{name}</span>.
          </DialogDescription>
        </DialogHeader>
        {open && <ProjectLabelStatsContent project={project} />}
      </DialogContent>
    </Dialog>
  );
}

function ProjectLabelStatsContent({ project }: { project: Project | undefined }) {
  const { data: stats, isLoading } = useProjectLabelStats(
    project?.id ?? 0,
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
      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Annotations" value={stats.totalAnnotations} />
        <StatTile label="Pages" value={stats.totalPages} />
        <StatTile label="Documents" value={stats.totalDocuments} />
      </div>

      <LabelStatsDisplay
        totalAnnotations={stats.totalAnnotations}
        labels={stats.labels}
        emptyMessage="No annotations yet. Open a document and start labeling regions."
      />
    </div>
  );
}
