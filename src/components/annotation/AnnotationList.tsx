import { useEffect, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { Annotation, Page, ProjectLayer } from "@/types";
import {
  getLabelColorForAnnotation,
  getLabelNameForAnnotation,
} from "@/constants/layers";
import { useAnnotationStore } from "@/stores/annotationStore";
import { usePageImageUrl } from "@/api/hooks";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AnnotationListProps {
  annotations: Annotation[];
  activeLayer: ProjectLayer;
  pages: Page[];
  currentPageId?: number;
  onSelectAnnotation: (annotation: Annotation) => void;
}

interface LabelGroup {
  key: string;
  labelId: string;
  labelName: string;
  color: string;
  items: Annotation[];
}

function groupByLayerLabels(
  annotations: Annotation[],
  layer: ProjectLayer,
  pages: Page[],
): LabelGroup[] {
  const pageNumberById = new Map(
    pages.map((page) => [page.id, page.page_number]),
  );

  const sortItems = (items: Annotation[]) =>
    [...items].sort((a, b) => {
      const pageA = pageNumberById.get(a.page_id) ?? 0;
      const pageB = pageNumberById.get(b.page_id) ?? 0;
      if (pageA !== pageB) return pageA - pageB;
      if (a.y !== b.y) return a.y - b.y;
      return a.x - b.x;
    });

  const groups: LabelGroup[] = layer.labels.map((label) => ({
    key: `${layer.id}:${label.id}`,
    labelId: label.id,
    labelName: label.name,
    color: label.color,
    items: sortItems(
      annotations.filter(
        (ann) => ann.layer_id === layer.id && ann.label === label.id,
      ),
    ),
  }));

  const knownKeys = new Set(groups.map((group) => group.key));
  const orphans = new Map<string, Annotation[]>();

  for (const ann of annotations) {
    if (ann.layer_id !== layer.id) continue;
    const key = `${ann.layer_id}:${ann.label}`;
    if (knownKeys.has(key)) continue;
    const bucket = orphans.get(key) ?? [];
    bucket.push(ann);
    orphans.set(key, bucket);
  }

  for (const [key, items] of orphans) {
    const sample = items[0];
    groups.push({
      key,
      labelId: sample.label,
      labelName: getLabelNameForAnnotation([layer], sample),
      color: getLabelColorForAnnotation([layer], sample),
      items,
    });
  }

  return groups;
}

export function AnnotationList({
  annotations,
  activeLayer,
  pages,
  currentPageId,
  onSelectAnnotation,
}: AnnotationListProps) {
  const { selectedIds, toggleSelection, ctrlHeld } = useAnnotationStore();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(),
  );

  const pageById = useMemo(
    () => new Map(pages.map((page) => [page.id, page])),
    [pages],
  );

  const groups = useMemo(
    () => groupByLayerLabels(annotations, activeLayer, pages),
    [annotations, activeLayer, pages],
  );

  useEffect(() => {
    setExpandedGroups(new Set());
  }, [activeLayer.id]);

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(groupKey)) {
        next.delete(groupKey);
      } else {
        next.add(groupKey);
      }
      return next;
    });
  };

  if (groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No labels configured for this layer.
      </p>
    );
  }

  return (
    <ScrollArea className="h-[min(420px,calc(100vh-14rem))]">
      <div className="space-y-3 pr-3">
        {groups.map((group) => {
          const isExpanded = expandedGroups.has(group.key);

          return (
            <section
              key={group.key}
              className="overflow-hidden rounded-lg border border-border"
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.key)}
                className="flex w-full items-center gap-2 bg-muted/30 px-3 py-2 text-left transition-colors hover:bg-muted/50"
              >
                <ChevronRight
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    isExpanded && "rotate-90",
                  )}
                />
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: group.color }}
                />
                <span className="flex-1 truncate text-sm font-medium">
                  {group.labelName}
                </span>
                <Badge variant="secondary" className="tabular-nums">
                  {group.items.length}
                </Badge>
              </button>

              {isExpanded && (
                <div className="space-y-2 border-t border-border p-2">
                  {group.items.length === 0 ? (
                    <p className="px-2 py-1 text-xs text-muted-foreground">
                      No boxes yet
                    </p>
                  ) : (
                    group.items.map((ann, i) => {
                      const page = pageById.get(ann.page_id);
                      const pageNumber = page?.page_number ?? "?";

                      return (
                        <button
                          key={ann.id}
                          type="button"
                          onClick={(event) => {
                            const multiSelectKey =
                              event.shiftKey ||
                              (!ctrlHeld && (event.ctrlKey || event.metaKey));

                            if (multiSelectKey) {
                              toggleSelection(ann.id);
                              return;
                            }
                            onSelectAnnotation(ann);
                          }}
                          className={cn(
                            "w-full overflow-hidden rounded-lg border text-left transition-all",
                            selectedIds.includes(ann.id)
                              ? "border-primary bg-accent ring-1 ring-primary/20"
                              : "border-border hover:border-primary/30 hover:bg-muted/40",
                          )}
                        >
                          {page && (
                            <AnnotationBBoxPreview
                              ann={ann}
                              page={page}
                              layers={[activeLayer]}
                              isSelected={selectedIds.includes(ann.id)}
                            />
                          )}
                          <div className="flex items-center gap-2 px-3 py-2">
                            <span className="flex-1 truncate text-sm text-muted-foreground">
                              {ann.page_id === currentPageId
                                ? `Box ${i + 1}`
                                : `Page ${pageNumber} · Box ${i + 1}`}
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {ann.width}×{ann.height}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </ScrollArea>
  );
}

function AnnotationBBoxPreview({
  ann,
  page,
  layers,
  isSelected,
}: {
  ann: Annotation;
  page: Page;
  layers: ProjectLayer[];
  isSelected: boolean;
}) {
  const { data: imageSrc } = usePageImageUrl(page);
  const color = getLabelColorForAnnotation(layers, ann);

  if (!imageSrc) {
    return (
      <div className="h-20 w-full border-b border-border bg-muted/40" />
    );
  }

  return (
    <div className="relative h-20 w-full overflow-hidden border-b border-border bg-zinc-100">
      <img
        src={imageSrc}
        alt=""
        className="h-full w-full object-cover object-center opacity-90"
        draggable={false}
      />
      <div
        className={cn(
          "absolute border-2 shadow-sm",
          isSelected && "ring-2 ring-primary ring-offset-1",
        )}
        style={{
          left: `${(ann.x / page.width) * 100}%`,
          top: `${(ann.y / page.height) * 100}%`,
          width: `${(ann.width / page.width) * 100}%`,
          height: `${(ann.height / page.height) * 100}%`,
          borderColor: color,
          backgroundColor: `${color}44`,
        }}
      />
    </div>
  );
}
