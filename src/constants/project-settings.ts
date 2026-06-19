import type { KeyboardEvent } from "react";
import type { ProjectSettings } from "@/types";

export const DEFAULT_PAGE_NAV_PREV_KEY = "p";
export const DEFAULT_PAGE_NAV_NEXT_KEY = "n";

const ALLOWED_SINGLE_KEYS = /^[a-z0-9]$/;
const ALLOWED_NAMED_KEYS = new Set([
  "arrowleft",
  "arrowright",
  "arrowup",
  "arrowdown",
  "pageup",
  "pagedown",
  "home",
  "end",
  " ",
]);

export function normalizeNavKey(
  value: string | undefined,
  fallback: string,
): string {
  const key = value?.trim().toLowerCase();
  if (!key) return fallback;
  if (ALLOWED_SINGLE_KEYS.test(key) || ALLOWED_NAMED_KEYS.has(key)) {
    return key;
  }
  return fallback;
}

export function normalizeProjectSettings(
  settings?: Partial<ProjectSettings>,
): ProjectSettings {
  return {
    pageNavPrevKey: normalizeNavKey(
      settings?.pageNavPrevKey,
      DEFAULT_PAGE_NAV_PREV_KEY,
    ),
    pageNavNextKey: normalizeNavKey(
      settings?.pageNavNextKey,
      DEFAULT_PAGE_NAV_NEXT_KEY,
    ),
  };
}

export function formatNavKeyLabel(key: string): string {
  switch (key) {
    case "arrowleft":
      return "←";
    case "arrowright":
      return "→";
    case "arrowup":
      return "↑";
    case "arrowdown":
      return "↓";
    case "pageup":
      return "Page Up";
    case "pagedown":
      return "Page Down";
    case "home":
      return "Home";
    case "end":
      return "End";
    case " ":
      return "Space";
    default:
      return key.toUpperCase();
  }
}

export function captureNavKeyFromEvent(event: KeyboardEvent): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === "shift" || key === "control" || key === "alt" || key === "meta") {
    return null;
  }
  if (ALLOWED_SINGLE_KEYS.test(key) || ALLOWED_NAMED_KEYS.has(key)) {
    return key;
  }
  return null;
}

export function keyboardEventMatchesNavKey(
  event: globalThis.KeyboardEvent,
  configured: string,
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key.toLowerCase() === configured.toLowerCase();
}
