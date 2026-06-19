import type { LabelStat } from "@/lib/project-label-stats";

interface LabelStatsDisplayProps {
  totalAnnotations: number;
  labels: LabelStat[];
  emptyMessage: string;
}

export function LabelStatsDisplay({
  totalAnnotations,
  labels,
  emptyMessage,
}: LabelStatsDisplayProps) {
  if (totalAnnotations === 0) {
    return (
      <p className="text-sm text-muted-foreground">{emptyMessage}</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {labels
          .filter((label) => label.count > 0)
          .map((label) => {
            const pct =
              totalAnnotations > 0
                ? (label.count / totalAnnotations) * 100
                : 0;
            return (
              <div key={`${label.layerId}-${label.id}`} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="truncate font-medium">
                      {label.layerName} · {label.name}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {label.count}
                    <span className="ml-1 text-xs">({pct.toFixed(0)}%)</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: label.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
      </div>

      {labels.some((label) => label.count === 0) && (
        <p className="text-xs text-muted-foreground">
          {labels.filter((label) => label.count === 0).length} configured label
          {labels.filter((label) => label.count === 0).length !== 1 ? "s" : ""}{" "}
          unused.
        </p>
      )}
    </div>
  );
}

export function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-center">
      <p className="text-lg font-semibold tabular-nums text-foreground">
        {value}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
