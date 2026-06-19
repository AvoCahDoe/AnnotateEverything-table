import { memo, type ReactNode } from "react";
import {
  AlignCenter,
  AlignCenterVertical,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignLeft,
  AlignRight,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AlignToolbarProps {
  canAlign: boolean;
  canDistribute: boolean;
  alignLeft: () => void;
  alignCenterX: () => void;
  alignRight: () => void;
  distributeX: () => void;
  alignTop: () => void;
  alignCenterY: () => void;
  alignBottom: () => void;
  distributeY: () => void;
}

interface AlignButtonProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function AlignButton({ label, disabled, onClick, children }: AlignButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-md"
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export const AlignToolbar = memo(function AlignToolbar({
  canAlign,
  canDistribute,
  alignLeft,
  alignCenterX,
  alignRight,
  distributeX,
  alignTop,
  alignCenterY,
  alignBottom,
  distributeY,
}: AlignToolbarProps) {
  return (
    <div className="rounded-lg border border-border/80 bg-card/95 p-2 shadow-lg backdrop-blur-sm">
      <div className="mb-1.5 px-0.5 text-xs font-medium text-muted-foreground">
        Align
      </div>
      <div className="grid grid-cols-4 gap-0.5">
        <AlignButton label="Align left" disabled={!canAlign} onClick={alignLeft}>
          <AlignLeft className="h-4 w-4" />
        </AlignButton>
        <AlignButton
          label="Align horizontal center"
          disabled={!canAlign}
          onClick={alignCenterX}
        >
          <AlignCenter className="h-4 w-4" />
        </AlignButton>
        <AlignButton label="Align right" disabled={!canAlign} onClick={alignRight}>
          <AlignRight className="h-4 w-4" />
        </AlignButton>
        <AlignButton
          label="Distribute horizontally"
          disabled={!canDistribute}
          onClick={distributeX}
        >
          <AlignHorizontalSpaceBetween className="h-4 w-4" />
        </AlignButton>
        <AlignButton label="Align top" disabled={!canAlign} onClick={alignTop}>
          <AlignStartVertical className="h-4 w-4" />
        </AlignButton>
        <AlignButton
          label="Align vertical center"
          disabled={!canAlign}
          onClick={alignCenterY}
        >
          <AlignCenterVertical className="h-4 w-4" />
        </AlignButton>
        <AlignButton label="Align bottom" disabled={!canAlign} onClick={alignBottom}>
          <AlignEndVertical className="h-4 w-4" />
        </AlignButton>
        <AlignButton
          label="Distribute vertically"
          disabled={!canDistribute}
          onClick={distributeY}
        >
          <AlignVerticalSpaceBetween className="h-4 w-4" />
        </AlignButton>
      </div>
    </div>
  );
});
