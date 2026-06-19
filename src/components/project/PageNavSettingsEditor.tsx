import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useUpdateProjectSettings } from "@/api/hooks";
import {
  captureNavKeyFromEvent,
  formatNavKeyLabel,
  normalizeProjectSettings,
} from "@/constants/project-settings";
import type { ProjectSettings } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PageNavSettingsEditorProps {
  projectId: number;
  settings?: Partial<ProjectSettings>;
}

function NavKeyInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (key: string) => void;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        readOnly
        value={focused ? "Press a key…" : formatNavKeyLabel(value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          const captured = captureNavKeyFromEvent(event);
          if (!captured) return;
          event.preventDefault();
          onChange(captured);
          event.currentTarget.blur();
        }}
        className="cursor-pointer font-mono"
        placeholder="Press a key"
      />
    </div>
  );
}

export function PageNavSettingsEditor({
  projectId,
  settings,
}: PageNavSettingsEditorProps) {
  const normalized = normalizeProjectSettings(settings);
  const [draft, setDraft] = useState(normalized);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateSettings = useUpdateProjectSettings(projectId);

  useEffect(() => {
    setDraft(normalizeProjectSettings(settings));
  }, [settings]);

  const persist = (next: ProjectSettings) => {
    if (next.pageNavPrevKey === next.pageNavNextKey) {
      toast.error("Previous and next page keys must be different");
      setDraft(normalizeProjectSettings(settings));
      return;
    }

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      updateSettings.mutate(next, {
        onSuccess: () =>
          toast.success("Page navigation keys updated", { duration: 1500 }),
        onError: () => {
          toast.error("Failed to save page navigation keys");
          setDraft(normalizeProjectSettings(settings));
        },
      });
    }, 300);
  };

  const updateKey = (field: keyof ProjectSettings, key: string) => {
    const next = { ...draft, [field]: key };
    setDraft(next);
    persist(next);
  };

  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Page navigation</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Click a field and press the key you want to use while annotating.
          Works on the document viewer only.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NavKeyInput
          id="page-nav-prev"
          label="Previous page"
          value={draft.pageNavPrevKey}
          onChange={(key) => updateKey("pageNavPrevKey", key)}
        />
        <NavKeyInput
          id="page-nav-next"
          label="Next page"
          value={draft.pageNavNextKey}
          onChange={(key) => updateKey("pageNavNextKey", key)}
        />
      </div>
    </section>
  );
}
