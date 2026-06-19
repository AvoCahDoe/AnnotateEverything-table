export function safePathSegment(name: string): string {
  const unsafe = new Set('<>:"/\\|?*'.split(""));
  let cleaned = "";
  for (const ch of name.trim()) {
    const code = ch.charCodeAt(0);
    cleaned += code < 32 || unsafe.has(ch) ? "_" : ch;
  }
  cleaned = cleaned.replace(/\s+/g, "_").replace(/_+/g, "_").replace(/^\.+|\.+$/g, "");
  return cleaned.slice(0, 80) || "untitled";
}

export function padPage(pageNumber: number): string {
  return String(pageNumber).padStart(3, "0");
}

/** Unique per document — avoids ZIP paths colliding when filenames repeat. */
export function documentFolderName(doc: { id: number; filename: string }): string {
  const base = safePathSegment(doc.filename.replace(/\.[^.]+$/, "") || "document");
  return `${base}__doc${doc.id}`;
}

export function exportImagePath(
  docFolder: string,
  pageNumber: number,
  extension = "jpg",
): string {
  return `${docFolder}/page_${padPage(pageNumber)}.${extension}`;
}
