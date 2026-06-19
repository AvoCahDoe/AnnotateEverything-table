import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, FileText, Loader2, Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useDocuments,
  useProject,
  useUploadDocument,
} from "@/api/hooks";
import { FileDropzone } from "@/components/upload/FileDropzone";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { VantaPageLayout } from "@/components/layout/VantaPageLayout";
import { ProjectLabelSettingsDialog } from "@/components/project/ProjectLabelSettingsDialog";
import { ProjectLabelStatsDialog } from "@/components/project/ProjectLabelStatsDialog";
import { ExportProjectMenu } from "@/components/project/ExportProjectMenu";
import { DeleteProjectDialog } from "@/components/project/DeleteProjectDialog";
import { DeleteDocumentDialog } from "@/components/project/DeleteDocumentDialog";
import { DocumentLabelStatsDialog } from "@/components/project/DocumentLabelStatsDialog";
import { CuteTip } from "@/components/tips/CuteTip";

export function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = Number(projectId);
  const navigate = useNavigate();
  const { data: project } = useProject(id);
  const { data: documents, isLoading } = useDocuments(id);
  const upload = useUploadDocument(id);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteDocumentId, setDeleteDocumentId] = useState<number | null>(null);
  const [statsDocumentId, setStatsDocumentId] = useState<number | null>(null);
  const deleteDocument = documents?.find((d) => d.id === deleteDocumentId);
  const statsDocument = documents?.find((d) => d.id === statsDocumentId);

  const handleUpload = async (file: File) => {
    try {
      setProgress({ current: 0, total: 1 });
      const doc = await upload.mutateAsync({
        file,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setProgress(null);
      toast.success(`Uploaded ${doc.filename} (${doc.page_count} pages)`);
      navigate(`/projects/${id}/documents/${doc.id}`);
    } catch {
      setProgress(null);
      toast.error("Upload failed");
    }
  };

  return (
    <VantaPageLayout className="py-8 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate("/")} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="font-display truncate text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {project?.name ?? "Project"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Upload documents and annotate table regions
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <ExportProjectMenu projectId={id} projectName={project?.name} />
          <Button
            variant="outline"
            size="icon"
            onClick={() => setStatsOpen(true)}
            aria-label="Label statistics"
          >
            <BarChart3 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Project settings"
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setDeleteOpen(true)}
            aria-label="Delete project"
            className="text-muted-foreground hover:border-destructive/50 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card className="mb-8 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Upload document</CardTitle>
          <CardDescription>
            PDF files are rendered in your browser. Images work too.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {progress && (
            <div className="mb-4 rounded-lg bg-muted/60 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Loader2 className="h-4 w-4 animate-spin" />
                Rendering page {progress.current} of {progress.total}…
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${(progress.current / progress.total) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}
          <FileDropzone
            onUpload={handleUpload}
            isUploading={upload.isPending}
          />
        </CardContent>
      </Card>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Documents</h2>
        {documents && documents.length > 0 && (
          <Badge variant="secondary">{documents.length}</Badge>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      ) : documents?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No documents yet. Drop a PDF above to begin.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {documents?.map((doc) => (
            <Card
              key={doc.id}
              className="cursor-pointer transition-all hover:border-primary/30 hover:shadow-sm"
              onClick={() => navigate(`/projects/${id}/documents/${doc.id}`)}
            >
              <CardContent className="flex items-center gap-4 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{doc.filename}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.page_count} page{doc.page_count !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label={`Statistics for ${doc.filename}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatsDocumentId(doc.id);
                    }}
                  >
                    <BarChart3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Delete ${doc.filename}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteDocumentId(doc.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Badge variant="outline">Open</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ProjectLabelStatsDialog
        projectId={id}
        projectName={project?.name}
        open={statsOpen}
        onOpenChange={setStatsOpen}
      />
      <ProjectLabelSettingsDialog
        projectId={id}
        projectName={project?.name}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
      <DeleteProjectDialog
        projectId={id}
        projectName={project?.name}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate("/")}
      />
      <DeleteDocumentDialog
        projectId={id}
        documentId={deleteDocumentId}
        filename={deleteDocument?.filename}
        pageCount={deleteDocument?.page_count}
        open={deleteDocumentId !== null}
        onOpenChange={(open) => !open && setDeleteDocumentId(null)}
      />
      <DocumentLabelStatsDialog
        projectId={id}
        documentId={statsDocumentId}
        documentName={statsDocument?.filename}
        open={statsDocumentId !== null}
        onOpenChange={(open) => !open && setStatsDocumentId(null)}
      />

      <CuteTip
        tipId="project-upload"
        emoji="📎"
        title="Feed me files!"
        enabled={!isLoading && documents?.length === 0}
      >
        Drag a PDF or image into the drop zone — I&apos;ll slice it into pages,
        ready for your bounding boxes.
      </CuteTip>
    </VantaPageLayout>
  );
}
