import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDeleteDocument } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteDocumentDialogProps {
  projectId: number;
  documentId: number | null;
  filename?: string;
  pageCount?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteDocumentDialog({
  projectId,
  documentId,
  filename,
  pageCount,
  open,
  onOpenChange,
  onDeleted,
}: DeleteDocumentDialogProps) {
  const deleteDocument = useDeleteDocument(projectId);
  const name = filename ?? "this document";

  const handleDelete = async () => {
    if (documentId == null) return;
    try {
      await deleteDocument.mutateAsync(documentId);
      toast.success("Document deleted");
      onOpenChange(false);
      onDeleted?.();
    } catch {
      toast.error("Failed to delete document");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete document?</DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-medium text-foreground">{name}</span>
            {pageCount != null && (
              <>
                {" "}
                ({pageCount} page{pageCount !== 1 ? "s" : ""})
              </>
            )}
            , including all annotations. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleteDocument.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteDocument.isPending}
            onClick={() => void handleDelete()}
          >
            {deleteDocument.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
