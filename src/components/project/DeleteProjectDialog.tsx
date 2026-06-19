import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDeleteProject } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteProjectDialogProps {
  projectId: number | null;
  projectName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteProjectDialog({
  projectId,
  projectName,
  open,
  onOpenChange,
  onDeleted,
}: DeleteProjectDialogProps) {
  const deleteProject = useDeleteProject();
  const [confirmName, setConfirmName] = useState("");

  const name = projectName ?? "this project";
  const canConfirm = confirmName === name;

  const handleOpenChange = (next: boolean) => {
    if (!next) setConfirmName("");
    onOpenChange(next);
  };

  const handleDelete = async () => {
    if (projectId == null || !canConfirm) return;
    try {
      await deleteProject.mutateAsync(projectId);
      toast.success("Project deleted");
      handleOpenChange(false);
      onDeleted?.();
    } catch {
      toast.error("Failed to delete project");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete project?</DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-medium text-foreground">{name}</span>, including
            all documents, pages, and annotations. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label htmlFor="confirm-delete" className="text-sm text-muted-foreground">
            Type <span className="font-medium text-foreground">{name}</span> to confirm
          </label>
          <input
            id="confirm-delete"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder={name}
            autoComplete="off"
          />
        </div>

        <DialogFooter className="gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={deleteProject.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!canConfirm || deleteProject.isPending}
            onClick={() => void handleDelete()}
          >
            {deleteProject.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
