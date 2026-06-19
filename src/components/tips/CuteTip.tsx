import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useTip } from "@/hooks/useTip";
import type { TipId } from "@/lib/tips";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CuteTipProps {
  tipId: TipId;
  emoji: string;
  title: string;
  children: ReactNode;
  enabled?: boolean;
  placement?: "default" | "annotate";
  className?: string;
}

export function CuteTip({
  tipId,
  emoji,
  title,
  children,
  enabled = true,
  placement = "default",
  className,
}: CuteTipProps) {
  const { visible, dismiss } = useTip(tipId, { enabled });

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed left-4 z-40 max-w-[min(100vw-2rem,22rem)] sm:left-6",
        placement === "annotate" ? "bottom-6" : "bottom-24 sm:bottom-20",
        className,
      )}
    >
      <div className="tip-bounce-in pointer-events-auto relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.07] via-card to-primary/[0.04] p-4 shadow-lg shadow-primary/10 ring-1 ring-primary/5 backdrop-blur-sm">
        <div
          className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-primary/15 blur-2xl"
          aria-hidden
        />
        <div className="flex gap-3">
          <span className="text-2xl leading-none select-none" aria-hidden>
            {emoji}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-display text-sm font-bold tracking-tight text-foreground">
              {title}
            </p>
            <div className="text-sm leading-relaxed text-muted-foreground [&_kbd]:rounded [&_kbd]:border [&_kbd]:border-border [&_kbd]:bg-muted [&_kbd]:px-1 [&_kbd]:py-0.5 [&_kbd]:text-[0.7rem] [&_kbd]:font-medium [&_kbd]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground">
              {children}
            </div>
            <Button
              type="button"
              size="sm"
              className="mt-1 h-7 rounded-full px-4 text-xs"
              onClick={dismiss}
            >
              Got it!
            </Button>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Dismiss tip"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
