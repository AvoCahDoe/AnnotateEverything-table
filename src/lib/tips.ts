const STORAGE_KEY = "annotate-tips-dismissed";

export type TipId =
  | "home-create-project"
  | "home-open-project"
  | "project-upload"
  | "annotate-basics";

function readDismissed(): Set<TipId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed as TipId[]);
  } catch {
    return new Set();
  }
}

export function isTipDismissed(id: TipId): boolean {
  return readDismissed().has(id);
}

export function dismissTip(id: TipId): void {
  const dismissed = readDismissed();
  dismissed.add(id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...dismissed]));
}
