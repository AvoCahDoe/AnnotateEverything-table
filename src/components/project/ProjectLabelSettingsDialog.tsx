import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useProject, useUpdateProjectName } from "@/api/hooks";
import { LayerSettingsEditor } from "@/components/project/LayerSettingsEditor";
import { PageNavSettingsEditor } from "@/components/project/PageNavSettingsEditor";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { normalizeProjectLayers } from "@/constants/layers";

interface ProjectLabelSettingsDialogProps {
  projectId: number | null;
  projectName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectLabelSettingsDialog({
  projectId,
  projectName,
  open,
  onOpenChange,
}: ProjectLabelSettingsDialogProps) {
  const { data: project } = useProject(projectId ?? 0);
  const layers = normalizeProjectLayers(project ?? { labels: [] });
  const resolvedName = projectName ?? project?.name ?? "";
  const [nameDraft, setNameDraft] = useState(resolvedName);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateName = useUpdateProjectName(projectId ?? 0);

  useEffect(() => {
    setNameDraft(resolvedName);
  }, [resolvedName]);

  const persistName = useCallback(
    (next: string) => {
      const trimmed = next.trim();
      if (!trimmed) {
        toast.error("Project name cannot be empty");
        setNameDraft(resolvedName);
        return;
      }
      if (trimmed === resolvedName.trim()) return;

      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        updateName.mutate(trimmed, {
          onSuccess: () =>
            toast.success("Project renamed", { duration: 1500 }),
          onError: () => {
            toast.error("Failed to rename project");
            setNameDraft(resolvedName);
          },
        });
      }, 450);
    },
    [resolvedName, updateName],
  );

  const handleNameChange = (value: string) => {
    setNameDraft(value);
    persistName(value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Project settings</DialogTitle>
          <DialogDescription>
            Rename the project, set page navigation keys, manage annotation
            layers, and configure labels per layer. Changes save automatically.
          </DialogDescription>
        </DialogHeader>
        {projectId != null && open && (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                value={nameDraft}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Project name"
                className={updateName.isPending ? "opacity-80" : undefined}
              />
            </div>
            <PageNavSettingsEditor
              projectId={projectId}
              settings={project?.settings}
            />
            <LayerSettingsEditor projectId={projectId} layers={layers} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
