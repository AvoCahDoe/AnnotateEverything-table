import { useCallback, useEffect, useRef, useState } from "react";
import type { Annotation } from "@/types";

export type HistoryEntry =
  | { kind: "create"; annotation: Annotation }
  | { kind: "delete"; annotation: Annotation }
  | { kind: "update"; before: Annotation; after: Annotation }
  | {
      kind: "batch-update";
      changes: { before: Annotation; after: Annotation }[];
    };

const MAX_HISTORY = 100;

export function useAnnotationHistory(pageId: number) {
  const undoRef = useRef<HistoryEntry[]>([]);
  const redoRef = useRef<HistoryEntry[]>([]);
  const applyingRef = useRef(false);
  const [revision, setRevision] = useState(0);

  const sync = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    undoRef.current = [];
    redoRef.current = [];
    sync();
  }, [pageId, sync]);

  const push = useCallback(
    (entry: HistoryEntry) => {
      if (applyingRef.current) return;
      undoRef.current = [...undoRef.current.slice(-MAX_HISTORY + 1), entry];
      redoRef.current = [];
      sync();
    },
    [sync],
  );

  const recordCreate = useCallback(
    (annotation: Annotation) => {
      push({ kind: "create", annotation });
    },
    [push],
  );

  const recordDelete = useCallback(
    (annotation: Annotation) => {
      push({ kind: "delete", annotation });
    },
    [push],
  );

  const recordUpdate = useCallback(
    (before: Annotation, after: Annotation) => {
      const changed =
        before.label !== after.label ||
        before.x !== after.x ||
        before.y !== after.y ||
        before.width !== after.width ||
        before.height !== after.height;
      if (!changed) return;
      push({ kind: "update", before, after });
    },
    [push],
  );

  const recordBatchUpdate = useCallback(
    (changes: { before: Annotation; after: Annotation }[]) => {
      const filtered = changes.filter(
        ({ before, after }) =>
          before.label !== after.label ||
          before.x !== after.x ||
          before.y !== after.y ||
          before.width !== after.width ||
          before.height !== after.height,
      );
      if (filtered.length === 0) return;
      if (filtered.length === 1) {
        push({
          kind: "update",
          before: filtered[0].before,
          after: filtered[0].after,
        });
        return;
      }
      push({ kind: "batch-update", changes: filtered });
    },
    [push],
  );

  const runApplying = useCallback(async (fn: () => Promise<void>) => {
    applyingRef.current = true;
    try {
      await fn();
    } finally {
      applyingRef.current = false;
    }
  }, []);

  const takeUndo = useCallback(() => {
    const entry = undoRef.current.pop();
    if (!entry) return null;
    redoRef.current.push(entry);
    sync();
    return entry;
  }, [sync]);

  const takeRedo = useCallback(() => {
    const entry = redoRef.current.pop();
    if (!entry) return null;
    undoRef.current.push(entry);
    sync();
    return entry;
  }, [sync]);

  return {
    revision,
    canUndo: undoRef.current.length > 0,
    canRedo: redoRef.current.length > 0,
    recordCreate,
    recordDelete,
    recordUpdate,
    recordBatchUpdate,
    runApplying,
    takeUndo,
    takeRedo,
  };
}
