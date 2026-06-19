import type { ProjectLabel } from "@/types";
import { getLabelColor, getLabelName } from "@/constants/labels";
import { useAnnotationStore } from "@/stores/annotationStore";
import { cn } from "@/lib/utils";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
interface LabelPanelProps {
  labels: ProjectLabel[];
  onEditLabels?: () => void;
  onLabelChange?: (labelId: string) => void;
}

export function LabelPanel({ labels, onEditLabels, onLabelChange }: LabelPanelProps) {
  const { activeLabel, setActiveLabel } = useAnnotationStore();

  const select = (labelId: string) => {
    setActiveLabel(labelId);
    onLabelChange?.(labelId);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Labels</h3>
        {onEditLabels && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-[11px] text-muted-foreground"
            onClick={onEditLabels}
          >
            <Settings2 className="h-3 w-3" />
            Edit
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {labels.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => select(item.id)}
            className={cn(
              "rounded-md border px-2 py-1 text-xs font-medium transition-all duration-150",
              activeLabel === item.id
                ? "scale-105 border-transparent text-white shadow-md"
                : "border-border bg-background hover:scale-[1.02] hover:bg-muted",
            )}
            style={
              activeLabel === item.id
                ? { backgroundColor: getLabelColor(item.id, labels) }
                : undefined
            }
          >
            {item.shortcut && (
              <span className="mr-1 opacity-70">{item.shortcut}</span>
            )}
            {item.name}
          </button>
        ))}
      </div>
      {labels.length === 0 && (
        <p className="text-xs text-muted-foreground">
          No labels configured. Add labels in project settings.
        </p>
      )}
    </div>
  );
}

export { getLabelName };
