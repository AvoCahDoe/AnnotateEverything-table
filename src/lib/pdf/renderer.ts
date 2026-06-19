import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { computePdfRenderScale } from "@/lib/pdf/pdf-render-utils";
import { getPdfDocumentInit } from "@/lib/pdf/pdf-document-options";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface RenderedPage {
  blob: Blob;
  width: number;
  height: number;
  pageNumber: number;
  /** File extension without dot, e.g. png or jpg */
  imageExtension: string;
}

async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (!blob) throw new Error("Failed to render page");
  return blob;
}

async function renderPdfPage(
  page: pdfjsLib.PDFPageProxy,
  pageNumber: number,
): Promise<RenderedPage> {
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = computePdfRenderScale(baseViewport.width, baseViewport.height);
  const viewport = page.getViewport({ scale });
  const width = Math.floor(viewport.width);
  const height = Math.floor(viewport.height);

  if (width < 1 || height < 1) {
    throw new Error(`Invalid PDF page dimensions on page ${pageNumber}`);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
    intent: "print",
  }).promise;

  const blob = await canvasToPngBlob(canvas);

  return {
    blob,
    width,
    height,
    pageNumber,
    imageExtension: "png",
  };
}

export async function renderPdfToImages(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<RenderedPage[]> {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument(getPdfDocumentInit(data)).promise;

  const total = pdf.numPages;
  const pages: RenderedPage[] = [];

  for (let i = 1; i <= total; i++) {
    onProgress?.(i, total);
    const page = await pdf.getPage(i);
    pages.push(await renderPdfPage(page, i));
  }

  return pages;
}

export async function renderImageFile(file: File): Promise<RenderedPage> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const usePng = file.type === "image/png";
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to render image"))),
      usePng ? "image/png" : "image/jpeg",
      usePng ? undefined : 0.92,
    );
  });

  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    pageNumber: 1,
    imageExtension: usePng ? "png" : "jpg",
  };
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}
