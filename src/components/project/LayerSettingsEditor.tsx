import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ProjectLabel, ProjectLayer } from "@/types";
import {
  createDefaultLayer,
  prepareLayersForStorage,
  uniqueLayerId,
} from "@/constants/layers";
import { useUpdateProjectLayers } from "@/api/hooks";
import { LabelEditor } from "@/components/annotation/LabelEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface LayerSettingsEditorProps {
  projectId: number;
  layers: ProjectLayer[];
}

export function LayerSettingsEditor({
  projectId,
  layers,
}: LayerSettingsEditorProps) {
  const [draft, setDraft] = useState<ProjectLayer[]>(layers);
  const [selectedLayerId, setSelectedLayerId] = useState(layers[0]?.id ?? "");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateLayers = useUpdateProjectLayers(projectId);

  useEffect(() => {
    setDraft(layers);
    if (!layers.some((layer) => layer.id === selectedLayerId)) {
      setSelectedLayerId(layers[0]?.id ?? "");
    }
  }, [layers, selectedLayerId]);

  const persist = useCallback(
    (next: ProjectLayer[]) => {
      if (next.length === 0) {
        toast.error("Keep at least one layer");
        return;
      }
      const prepared = prepareLayersForStorage(next);
      const layerIds = prepared.map((layer) => layer.id);
      if (new Set(layerIds).size !== layerIds.length) {
        toast.error("Layer ids must be unique");
        return;
      }
      setDraft(prepared);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        updateLayers.mutate(prepared, {
          onSuccess: () => toast.success("Layers saved", { duration: 1500 }),
          onError: () => toast.error("Failed to save layers"),
        });
      }, 450);
    },
    [updateLayers],
  );

  const updateLayerAt = (layerId: string, patch: Partial<ProjectLayer>) => {
    persist(
      draft.map((layer) =>
        layer.id === layerId ? { ...layer, ...patch } : layer,
      ),
    );
  };

  const updateLayerLabels = (layerId: string, labels: ProjectLabel[]) => {
    updateLayerAt(layerId, { labels });
  };

  const addLayer = () => {
    const name = `Layer ${draft.length + 1}`;
    const layer = {
      ...createDefaultLayer(),
      id: uniqueLayerId(name, draft),
      name,
    };
    const next = [...draft, layer];
    persist(next);
    setSelectedLayerId(layer.id);
  };

  const removeLayer = (layerId: string) => {
    if (draft.length <= 1) {
      toast.error("Keep at least one layer");
      return;
    }
    const next = draft.filter((layer) => layer.id !== layerId);
    persist(next);
    if (selectedLayerId === layerId) {
      setSelectedLayerId(next[0]?.id ?? "");
    }
  };

  const selectedLayer = draft.find((layer) => layer.id === selectedLayerId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Annotation layers</h3>
          <p className="text-xs text-muted-foreground">
            Each layer has its own label set. Boxes are drawn on the active layer.
          </p>
        </div>
        <Button size="sm" onClick={addLayer}>
          <Plus className="h-3.5 w-3.5" />
          Add layer
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {draft.map((layer) => (
          <button
            key={layer.id}
            type="button"
            onClick={() => setSelectedLayerId(layer.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              selectedLayerId === layer.id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:bg-muted/50",
            )}
          >
            {layer.name}
          </button>
        ))}
      </div>

      {selectedLayer && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="flex items-center gap-2">
            <Input
              value={selectedLayer.name}
              onChange={(e) =>
                updateLayerAt(selectedLayer.id, { name: e.target.value })
              }
              placeholder="Layer name"
              className="h-9"
            />
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => removeLayer(selectedLayer.id)}
              disabled={draft.length <= 1}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <LabelEditor
            labels={selectedLayer.labels}
            onPersist={(labels) => updateLayerLabels(selectedLayer.id, labels)}
            isSaving={updateLayers.isPending}
            asCard={false}
            showPresets
            title={`Labels for ${selectedLayer.name}`}
          />
        </div>
      )}
    </div>
  );
}
