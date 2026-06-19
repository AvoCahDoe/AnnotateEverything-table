import { useEffect } from "react";
import type { ProjectLabel } from "@/types";
import { keyboardEventMatchesNavKey } from "@/constants/project-settings";
import { useAnnotationStore } from "@/stores/annotationStore";

interface KeyboardShortcutsProps {
  labels: ProjectLabel[];
  pageNavPrevKey?: string;
  pageNavNextKey?: string;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  onDelete?: () => void;
  onAssignLabel?: (labelId: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
}

export function useKeyboardShortcuts({
  labels,
  pageNavPrevKey = "p",
  pageNavNextKey = "n",
  onPrevPage,
  onNextPage,
  onDelete,
  onAssignLabel,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
}: KeyboardShortcutsProps) {
  const { setActiveLabel, selectedIds, setTool, clearSelection, setCtrlHeld } =
    useAnnotationStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === "z" && !e.shiftKey) {
        e.preventDefault();
        onUndo?.();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (key === "y" || (key === "z" && e.shiftKey))
      ) {
        e.preventDefault();
        onRedo?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === "c") {
        e.preventDefault();
        onCopy?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === "v") {
        e.preventDefault();
        onPaste?.();
        return;
      }

      if (keyboardEventMatchesNavKey(e, pageNavPrevKey)) {
        e.preventDefault();
        onPrevPage?.();
        return;
      }
      if (keyboardEventMatchesNavKey(e, pageNavNextKey)) {
        e.preventDefault();
        onNextPage?.();
        return;
      }
      if (key === "v" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setTool("select");
        return;
      }
      if (key === "b") {
        e.preventDefault();
        clearSelection();
        setTool("draw");
        return;
      }

      if (e.key === "Control" && !e.repeat) {
        setCtrlHeld(true);
        return;
      }

      if (key === "delete" || key === "backspace") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          onDelete?.();
        }
        return;
      }

      const shortcutLabel = labels.find(
        (l) => l.shortcut?.toLowerCase() === key,
      );
      if (shortcutLabel) {
        e.preventDefault();
        setActiveLabel(shortcutLabel.id);
        onAssignLabel?.(shortcutLabel.id);
      }
    };

    window.addEventListener("keydown", handler);
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Control") {
        setCtrlHeld(false);
      }
    };
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    labels,
    pageNavPrevKey,
    pageNavNextKey,
    onPrevPage,
    onNextPage,
    onDelete,
    onAssignLabel,
    onUndo,
    onRedo,
    onCopy,
    onPaste,
    selectedIds,
    setActiveLabel,
    setTool,
    clearSelection,
    setCtrlHeld,
  ]);
}
