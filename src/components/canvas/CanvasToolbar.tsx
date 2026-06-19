import {
  BoxSelect,
  Eye,
  EyeOff,
  Hand,
  Image,
  MousePointer2,
  SquarePlus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAnnotationStore } from "@/stores/annotationStore";

interface CanvasToolbarProps {
  onDelete?: () => void;
  canDelete?: boolean;
}

export function CanvasToolbar({ onDelete, canDelete }: CanvasToolbarProps) {
  const {
    tool,
    scale,
    setTool,
    setScale,
    clearSelection,
    showPageImage,
    showAnnotations,
    toggleShowPageImage,
    toggleShowAnnotations,
  } = useAnnotationStore();

  const activateTool = (next: "select" | "draw" | "pan") => {
    if (next === "draw") {
      clearSelection();
    }
    setTool(next);
  };

  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-lg backdrop-blur-sm">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={tool === "select" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => activateTool("select")}
          >
            <MousePointer2 className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Select & move (V, hold Ctrl)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={tool === "draw" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => activateTool("draw")}
          >
            <SquarePlus className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Draw box (B, Esc to toggle with select)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={tool === "pan" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => activateTool("pan")}
          >
            <Hand className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Pan canvas (or hold Space + drag)</TooltipContent>
      </Tooltip>
      <div className="mx-1 h-5 w-px bg-border" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setScale(scale - 0.1)}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Zoom out</TooltipContent>
      </Tooltip>
      <span className="min-w-[2.75rem] text-center text-xs tabular-nums text-muted-foreground">
        {Math.round(scale * 100)}%
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setScale(scale + 0.1)}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Zoom in (Ctrl + scroll)</TooltipContent>
      </Tooltip>
      <div className="mx-1 h-5 w-px bg-border" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={showPageImage ? "ghost" : "default"}
            size="icon"
            className="h-8 w-8"
            onClick={toggleShowPageImage}
          >
            {showPageImage ? (
              <Image className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {showPageImage
            ? "White page (keep boxes visible)"
            : "Show page image"}
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={showAnnotations ? "ghost" : "default"}
            size="icon"
            className="h-8 w-8"
            onClick={toggleShowAnnotations}
          >
            {showAnnotations ? (
              <BoxSelect className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {showAnnotations ? "Hide boxes" : "Show boxes"}
        </TooltipContent>
      </Tooltip>
      <div className="mx-1 h-5 w-px bg-border" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onDelete}
            disabled={!canDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete (Del)</TooltipContent>
      </Tooltip>
    </div>
  );
}
