import type { ProjectLayer } from "@/types";
import { useAnnotationStore } from "@/stores/annotationStore";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";

interface LayerPanelProps {
  layers: ProjectLayer[];
  onEditLayers?: () => void;
}

export function LayerPanel({ layers, onEditLayers }: LayerPanelProps) {
  const {
    activeLayer,
    hiddenLayerIds,
    setActiveLayer,
    toggleLayerVisibility,
  } = useAnnotationStore();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Layers</h3>
        {onEditLayers && (
          <button
            type="button"
            onClick={onEditLayers}
            className="text-[11px] text-muted-foreground hover:text-foreground"
          >
            Manage
          </button>
        )}
      </div>
      <div className="space-y-1">
        {layers.map((layer) => {
          const isActive = activeLayer === layer.id;
          const isHidden = hiddenLayerIds.includes(layer.id);
          return (
            <div
              key={layer.id}
              className={cn(
                "flex items-center gap-1 rounded-md border px-2 py-1.5 transition-colors",
                isActive
                  ? "border-primary/40 bg-primary/10"
                  : "border-border bg-background hover:bg-muted/50",
              )}
            >
              <button
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className="min-w-0 flex-1 truncate text-left text-xs font-medium"
              >
                {layer.name}
                <span className="ml-1 text-[10px] text-muted-foreground">
                  ({layer.labels.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => toggleLayerVisibility(layer.id)}
                className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
                aria-label={isHidden ? `Show ${layer.name}` : `Hide ${layer.name}`}
              >
                {isHidden ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
