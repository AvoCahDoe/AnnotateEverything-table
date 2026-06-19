import { useCallback, useEffect, useRef, useState } from "react";
import { GripVertical, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ProjectLabel } from "@/types";
import {
  LABEL_PRESETS,
  assignIncrementalShortcuts,
  nextLabelColor,
  shortcutForIndex,
  uniqueLabelId,
} from "@/constants/labels";
import { useUpdateProjectLabels } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface LabelEditorProps {
  projectId?: number;
  labels: ProjectLabel[];
  asCard?: boolean;
  showPresets?: boolean;
  title?: string;
  onPersist?: (labels: ProjectLabel[]) => void;
  isSaving?: boolean;
}

export function LabelEditor({
  projectId,
  labels,
  asCard = true,
  showPresets = true,
  title = "Project labels",
  onPersist,
  isSaving = false,
}: LabelEditorProps) {
  const [draft, setDraft] = useState<ProjectLabel[]>(labels);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateLabels = useUpdateProjectLabels(projectId ?? 0);

  useEffect(() => {
    setDraft(labels);
  }, [labels]);

  const persist = useCallback(
    (next: ProjectLabel[]) => {
      if (next.length === 0) {
        toast.error("Keep at least one label");
        return;
      }
      const numbered = assignIncrementalShortcuts(next);
      const ids = numbered.map((l) => l.id);
      if (new Set(ids).size !== ids.length) {
        toast.error("Label ids must be unique");
        return;
      }
      setDraft(numbered);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        if (onPersist) {
          onPersist(numbered);
          return;
        }
        if (!projectId) return;
        updateLabels.mutate(numbered, {
          onSuccess: () => toast.success("Labels saved", { duration: 1500 }),
          onError: () => toast.error("Failed to save labels"),
        });
      }, 450);
    },
    [onPersist, projectId, updateLabels],
  );

  const updateAt = (index: number, patch: Partial<ProjectLabel>) => {
    const next = draft.map((l, i) => (i === index ? { ...l, ...patch } : l));
    persist(next);
  };

  const removeAt = (index: number) => {
    persist(draft.filter((_, i) => i !== index));
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.length) return;
    const next = [...draft];
    [next[index], next[target]] = [next[target], next[index]];
    persist(next);
  };

  const addLabel = () => {
    const name = `Label ${draft.length + 1}`;
    const id = uniqueLabelId(name, draft);
    persist([
      ...draft,
      { id, name, color: nextLabelColor(draft.length) },
    ]);
  };

  const applyPreset = (presetId: (typeof LABEL_PRESETS)[number]["id"]) => {
    const preset = LABEL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    persist([...preset.labels]);
    toast.message(`Applied "${preset.name}" preset`);
  };

  const pending = isSaving || (!onPersist && updateLabels.isPending);

  const header = (
    <>
      <div className="flex items-start justify-between gap-3">
        {asCard ? (
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>
              Customize classes. Changes save automatically.
            </CardDescription>
          </div>
        ) : (
          <div>
            <h4 className="text-sm font-semibold">{title}</h4>
            <p className="text-xs text-muted-foreground">
              Customize classes for this layer.
            </p>
          </div>
        )}
        <div className="flex shrink-0 gap-1">
          <Button size="sm" onClick={addLabel}>
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </div>
      {showPresets && (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">Presets</p>
          <div className="flex flex-wrap gap-1.5">
            {LABEL_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {preset.name}
              </Button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5 pt-2">
        {draft.map((l) => (
          <span
            key={l.id}
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-all"
            style={{
              borderColor: l.color,
              backgroundColor: `${l.color}18`,
              color: l.color,
            }}
          >
            {l.shortcut && (
              <kbd className="rounded bg-background/80 px-1 text-[10px] opacity-70">
                {l.shortcut}
              </kbd>
            )}
            {l.name}
          </span>
        ))}
      </div>
    </>
  );

  const body = (
    <div className="space-y-2">
      {draft.map((label, index) => (
        <div
          key={`${label.id}-${index}`}
          className={cn(
            "flex items-center gap-2 rounded-lg border border-border bg-card p-2 transition-all hover:border-primary/20",
            pending && "opacity-80",
          )}
        >
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground disabled:opacity-30"
              disabled={index === 0}
              onClick={() => move(index, -1)}
              aria-label="Move up"
            >
              <GripVertical className="h-4 w-4 rotate-180" />
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground disabled:opacity-30"
              disabled={index === draft.length - 1}
              onClick={() => move(index, 1)}
              aria-label="Move down"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          </div>
          <input
            type="color"
            value={label.color}
            onChange={(e) => updateAt(index, { color: e.target.value })}
            className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
            title="Label color"
          />
          <Input
            value={label.name}
            onChange={(e) => updateAt(index, { name: e.target.value })}
            className="h-9 flex-1"
            placeholder="Label name"
          />
          <kbd
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs font-semibold uppercase text-muted-foreground"
            title="Keyboard shortcut (auto-assigned by order)"
          >
            {label.shortcut ?? shortcutForIndex(index) ?? "—"}
          </kbd>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => removeAt(index)}
            disabled={draft.length <= 1}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      {pending && (
        <p className="text-xs text-muted-foreground animate-pulse">
          Saving…
        </p>
      )}
    </div>
  );

  if (!asCard) {
    return (
      <div className="space-y-4">
        {header}
        {body}
      </div>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        {header}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
