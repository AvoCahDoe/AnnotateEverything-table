import { create } from "zustand";
import { DEFAULT_LAYER_ID } from "@/constants/layers";

interface AnnotationState {
  activeLabel: string;
  activeLayer: string;
  hiddenLayerIds: string[];
  selectedIds: number[];
  scale: number;
  tool: "select" | "draw" | "pan";
  ctrlHeld: boolean;
  showPageImage: boolean;
  showAnnotations: boolean;
  setActiveLabel: (label: string) => void;
  setActiveLayer: (layerId: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  setSelectedIds: (ids: number[]) => void;
  selectOne: (id: number | null) => void;
  toggleSelection: (id: number) => void;
  clearSelection: () => void;
  setScale: (scale: number) => void;
  setTool: (tool: "select" | "draw" | "pan") => void;
  setCtrlHeld: (held: boolean) => void;
  toggleShowPageImage: () => void;
  toggleShowAnnotations: () => void;
}

export const useAnnotationStore = create<AnnotationState>((set, get) => ({
  activeLabel: "title",
  activeLayer: DEFAULT_LAYER_ID,
  hiddenLayerIds: [],
  selectedIds: [],
  scale: 1,
  tool: "select",
  ctrlHeld: false,
  showPageImage: true,
  showAnnotations: true,
  setActiveLabel: (label) => set({ activeLabel: label }),
  setActiveLayer: (layerId) => set({ activeLayer: layerId }),
  toggleLayerVisibility: (layerId) => {
    const hidden = get().hiddenLayerIds;
    set({
      hiddenLayerIds: hidden.includes(layerId)
        ? hidden.filter((id) => id !== layerId)
        : [...hidden, layerId],
    });
  },
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  selectOne: (id) => set({ selectedIds: id == null ? [] : [id] }),
  toggleSelection: (id) => {
    const current = get().selectedIds;
    if (current.includes(id)) {
      set({ selectedIds: current.filter((value) => value !== id) });
      return;
    }
    set({ selectedIds: [...current, id] });
  },
  clearSelection: () => set({ selectedIds: [] }),
  setScale: (scale) => set({ scale: Math.min(4, Math.max(0.1, scale)) }),
  setTool: (tool) => set({ tool }),
  setCtrlHeld: (ctrlHeld) => set({ ctrlHeld }),
  toggleShowPageImage: () =>
    set((state) => ({ showPageImage: !state.showPageImage })),
  toggleShowAnnotations: () =>
    set((state) => {
      const showAnnotations = !state.showAnnotations;
      return {
        showAnnotations,
        selectedIds: showAnnotations ? state.selectedIds : [],
      };
    }),
}));

export function useIsManipulating(): boolean {
  const tool = useAnnotationStore((state) => state.tool);
  const ctrlHeld = useAnnotationStore((state) => state.ctrlHeld);
  return tool === "select" || ctrlHeld;
}

/** @deprecated use selectedIds */
export function useSelectedId(): number | null {
  const selectedIds = useAnnotationStore((state) => state.selectedIds);
  return selectedIds[0] ?? null;
}
