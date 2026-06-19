import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderOpen,
  Image,
  Layers,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useCreateProject, useProjects } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VantaPageLayout } from "@/components/layout/VantaPageLayout";
import { ProjectLabelSettingsDialog } from "@/components/project/ProjectLabelSettingsDialog";
import { DeleteProjectDialog } from "@/components/project/DeleteProjectDialog";
import { CuteTip } from "@/components/tips/CuteTip";

const FEATURES = [
  {
    icon: Upload,
    title: "Upload anything",
    description: "PDFs and images, processed in your browser.",
  },
  {
    icon: Layers,
    title: "Custom labels",
    description: "Define classes that fit your use case.",
  },
  {
    icon: Image,
    title: "Export JSON",
    description: "Training-ready annotations in one click.",
  },
];

export function ProjectsPage() {
  const navigate = useNavigate();
  const { data: projects, isLoading } = useProjects();
  const createProject = useCreateProject();
  const [name, setName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [settingsProjectId, setSettingsProjectId] = useState<number | null>(null);
  const [deleteProjectId, setDeleteProjectId] = useState<number | null>(null);
  const settingsProject = projects?.find((p) => p.id === settingsProjectId);
  const deleteProject = projects?.find((p) => p.id === deleteProjectId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createProject.mutateAsync(name.trim());
      setName("");
      setShowForm(false);
      toast.success("Project created");
    } catch {
      toast.error("Failed to create project");
    }
  };

  return (
    <VantaPageLayout>
      <section className="border-b border-border py-12 sm:py-16">
        <p className="mb-3 text-sm font-medium text-primary">
          Open annotation workspace
        </p>
        <h1 className="font-display max-w-xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Annotate tables on any document
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
          Draw bounding boxes around tables, rows, and cells, then export
          training-ready datasets for table detection and structure models.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-8 sm:py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Your projects
            </h2>
            <p className="mt-1 text-muted-foreground">
              Create a project, upload files, and start annotating.
            </p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            size="lg"
            className="shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>

        {showForm && (
          <Card className="mb-8 border-primary/20 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Create project</CardTitle>
              <CardDescription>
                e.g. Invoice dataset, Research papers, Product catalog
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
                <Input
                  placeholder="Project name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-1"
                  autoFocus
                />
                <Button type="submit" disabled={createProject.isPending} className="shrink-0">
                  Create
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : projects?.length === 0 ? (
          <Card className="border-dashed shadow-sm">
            <CardContent className="flex flex-col items-center py-20 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <FolderOpen className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-foreground">No projects yet</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Create a project and upload a PDF or image to start annotating.
              </p>
              <Button className="mt-6" onClick={() => setShowForm(true)}>
                <Sparkles className="h-4 w-4" />
                Get started
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {projects?.map((project) => (
              <Card
                key={project.id}
                role="link"
                tabIndex={0}
                className="group h-full cursor-pointer transition-all hover:border-primary/30 hover:shadow-md"
                onClick={() => navigate(`/projects/${project.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/projects/${project.id}`);
                  }
                }}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="line-clamp-1 text-base text-foreground group-hover:text-primary">
                        {project.name}
                      </CardTitle>
                      <CardDescription>
                        {new Date(project.created_at).toLocaleDateString(
                          undefined,
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          },
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground"
                        aria-label={`Project settings for ${project.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSettingsProjectId(project.id);
                        }}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${project.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteProjectId(project.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </section>

      <ProjectLabelSettingsDialog
        projectId={settingsProjectId}
        projectName={settingsProject?.name}
        open={settingsProjectId !== null}
        onOpenChange={(open) => !open && setSettingsProjectId(null)}
      />
      <DeleteProjectDialog
        projectId={deleteProjectId}
        projectName={deleteProject?.name}
        open={deleteProjectId !== null}
        onOpenChange={(open) => !open && setDeleteProjectId(null)}
      />

      <CuteTip
        tipId="home-create-project"
        emoji="🌱"
        title="Welcome!"
        enabled={!isLoading && projects?.length === 0}
      >
        Your blank canvas awaits! Tap <strong>New Project</strong> and give it a
        cozy name — invoices, papers, anything goes.
      </CuteTip>
      <CuteTip
        tipId="home-open-project"
        emoji="👆"
        title="Quick hop in"
        enabled={!isLoading && (projects?.length ?? 0) > 0}
      >
        Click anywhere on a card to open a project. The little icons?{" "}
        <strong>Labels</strong> and <strong>delete</strong> — handle with care!
      </CuteTip>
    </VantaPageLayout>
  );
}
