import { forwardRef } from "react";
import type { Annotation, Page, ProjectLayer } from "@/types";
import { useAnnotations, usePageImageUrl } from "@/api/hooks";
import { getLabelColorForAnnotation } from "@/constants/layers";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface PageThumbnailProps {
  page: Page;
  layers: ProjectLayer[];
  isActive: boolean;
  onClick: () => void;
  showAnnotations?: boolean;
}

export const PageThumbnail = forwardRef<HTMLButtonElement, PageThumbnailProps>(
  function PageThumbnail(
    {
      page,
      layers,
      isActive,
      onClick,
      showAnnotations = true,
    },
    ref,
  ) {
  const { data: src, isLoading } = usePageImageUrl(page);
  const { data: annotations = [] } = useAnnotations(
    showAnnotations ? page.id : 0,
  );

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={cn(
        "group w-full overflow-hidden rounded-lg border text-left transition-all",
        isActive
          ? "border-primary ring-2 ring-primary/25 shadow-sm"
          : "border-border hover:border-primary/40 hover:shadow-sm",
      )}
    >
      <div className="relative aspect-[3/4] w-full bg-white">
        {isLoading || !src ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : (
          <>
            <img
              src={src}
              alt={`Page ${page.page_number}`}
              className="h-full w-full object-contain"
              draggable={false}
            />
            {showAnnotations && annotations.length > 0 && (
              <div className="pointer-events-none absolute inset-0">
                {annotations.map((ann) => (
                  <AnnotationOverlay
                    key={ann.id}
                    ann={ann}
                    pageWidth={page.width}
                    pageHeight={page.height}
                    layers={layers}
                  />
                ))}
              </div>
            )}
          </>
        )}
        <span
          className={cn(
            "absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold shadow-sm",
            isActive
              ? "bg-primary text-primary-foreground"
              : "bg-background/95 text-foreground",
          )}
        >
          {page.page_number}
        </span>
        {showAnnotations && annotations.length > 0 && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
            {annotations.length}
          </span>
        )}
      </div>
    </button>
  );
  },
);

function AnnotationOverlay({
  ann,
  pageWidth,
  pageHeight,
  layers,
}: {
  ann: Annotation;
  pageWidth: number;
  pageHeight: number;
  layers: ProjectLayer[];
}) {
  const color = getLabelColorForAnnotation(layers, ann);
  return (
    <div
      className="absolute border"
      style={{
        left: `${(ann.x / pageWidth) * 100}%`,
        top: `${(ann.y / pageHeight) * 100}%`,
        width: `${(ann.width / pageWidth) * 100}%`,
        height: `${(ann.height / pageHeight) * 100}%`,
        borderColor: color,
        backgroundColor: `${color}33`,
      }}
    />
  );
}
