import { version as pdfjsVersion } from "pdfjs-dist/package.json";

const CDN_BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsVersion}/`;
const LOCAL_WASM_BASE = `${import.meta.env.BASE_URL}pdfjs/wasm/`;

/** Prefer bundled wasm (CCITT/JBIG2, JPEG2000); CDN is fallback when local files are missing. */
export function getPdfDocumentInit(data: ArrayBuffer | Uint8Array) {
  return {
    data,
    cMapUrl: `${CDN_BASE}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${CDN_BASE}standard_fonts/`,
    useSystemFonts: true,
    wasmUrl: LOCAL_WASM_BASE,
    useWorkerFetch: true,
    isEvalSupported: false,
  };
}
