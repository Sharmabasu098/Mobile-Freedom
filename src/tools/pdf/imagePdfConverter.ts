import { PDFDocument } from "pdf-lib";

export type PdfPageSize = "a4" | "image";
export type PdfImageOptions = {
  pageSize?: PdfPageSize;
  orientation?: "auto" | "portrait" | "landscape";
  marginMm?: number;
};
export type PdfImageOutputFormat = "png" | "jpg";
export type PdfPageImage = { blob: Blob; fileName: string; pageNumber: number };
export type PdfRenderOptions = {
  format: PdfImageOutputFormat;
  scale?: number;
  renderPage?: (file: File, pageNumber: number, format: PdfImageOutputFormat, scale: number) => Promise<Blob>;
  /** Test seam for deterministic PDF.js lifecycle coverage; production callers omit this. */
  pdfJs?: PdfJsModule;
};

const SUPPORTED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_COUNT = 100;
const MAX_PDF_BYTES = 100 * 1024 * 1024;
const MAX_RENDER_SCALE = 3;

function isSupportedImage(file: File): boolean {
  const ext = file.name.toLowerCase().split(".").pop();
  return SUPPORTED_IMAGE_MIMES.has(file.type) ||
    (!file.type && ["jpg", "jpeg", "png", "webp"].includes(ext ?? ""));
}

async function imageBytes(file: File): Promise<{ bytes: Uint8Array; kind: "jpg" | "png" }> {
  if (!isSupportedImage(file) || file.size === 0) {
    throw new Error(`Unsupported or empty image: ${file.name}. Choose JPG, PNG, or WebP.`);
  }
  if (file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name)) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: "jpg" };
  }
  if (file.type === "image/png" || /\.png$/i.test(file.name)) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: "png" };
  }

  // WebP is decoded by the browser and re-encoded as PNG for PDF compatibility.
  const bitmap = await createImageBitmap(file);
  const canvas = globalThis.document.createElement("canvas");
  try {
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot process the selected image.");
    context.drawImage(bitmap, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      value => value ? resolve(value) : reject(new Error("Could not convert WebP image.")),
      "image/png",
    ));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: "png" };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function convertImagesToPdf(
  files: File[],
  options: PdfImageOptions = {},
): Promise<Uint8Array> {
  if (!files.length) throw new Error("Please select at least one image.");
  if (files.length > MAX_IMAGE_COUNT) throw new Error(`Select no more than ${MAX_IMAGE_COUNT} images at a time.`);
  const pdf = await PDFDocument.create();
  const margin = Math.max(0, Math.min(40, options.marginMm ?? 8)) * 72 / 25.4;
  for (const file of files) {
    const { bytes, kind } = await imageBytes(file);
    const embedded = kind === "jpg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
    let width: number;
    let height: number;
    if ((options.pageSize ?? "a4") === "image") {
      width = embedded.width + margin * 2;
      height = embedded.height + margin * 2;
    } else {
      const portrait = options.orientation === "portrait" ||
        (options.orientation === "auto" || !options.orientation ? embedded.height >= embedded.width : false);
      width = portrait ? 595.28 : 841.89;
      height = portrait ? 841.89 : 595.28;
    }
    const page = pdf.addPage([width, height]);
    const maxWidth = Math.max(1, width - margin * 2);
    const maxHeight = Math.max(1, height - margin * 2);
    const scale = Math.min(maxWidth / embedded.width, maxHeight / embedded.height);
    const drawWidth = embedded.width * scale;
    const drawHeight = embedded.height * scale;
    page.drawImage(embedded, {
      x: (width - drawWidth) / 2,
      y: (height - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
  }
  return pdf.save();
}

type PdfJsPage = {
  getViewport: (options: { scale: number }) => { width: number; height: number };
  render: (options: { canvas: HTMLCanvasElement; canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void> };
  cleanup: () => void;
};
type PdfJsDocument = {
  numPages: number;
  getPage: (page: number) => Promise<PdfJsPage>;
  cleanup?: () => void | Promise<void>;
  destroy: () => void | Promise<void>;
};
type PdfJsModule = { getDocument: (options: { data: Uint8Array }) => { promise: Promise<PdfJsDocument> }; GlobalWorkerOptions?: { workerSrc: string } };

let pdfJsPromise: Promise<PdfJsModule> | undefined;
async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    // The renderer is code-only; PDF bytes are passed locally and never uploaded.
    const moduleUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
    pdfJsPromise = import(/* @vite-ignore */ moduleUrl).then((module: PdfJsModule) => {
      if (module.GlobalWorkerOptions) {
        module.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
      }
      return module;
    });
  }
  return pdfJsPromise;
}

async function renderPdfPage(pdfDocument: PdfJsDocument, pageNumber: number, format: PdfImageOutputFormat, scale: number): Promise<Blob> {
  const page = await pdfDocument.getPage(pageNumber);
  let canvas: HTMLCanvasElement | undefined;
  try {
    const viewport = page.getViewport({ scale });
    canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot render PDF pages.");
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    return await new Promise<Blob>((resolve, reject) => canvas!.toBlob(
      blob => blob ? resolve(blob) : reject(new Error(`Could not export PDF page ${pageNumber}.`)),
      format === "jpg" ? "image/jpeg" : "image/png",
      format === "jpg" ? 0.9 : undefined,
    ));
  } finally {
    try {
      page.cleanup();
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  }
}

export async function convertPdfToImages(
  file: File,
  options: PdfRenderOptions,
): Promise<PdfPageImage[]> {
  if (options.format !== "png" && options.format !== "jpg") throw new Error("Choose PNG or JPG output format.");
  if (file.size <= 0 || file.size > MAX_PDF_BYTES) throw new Error("PDF must be non-empty and no larger than 100 MiB.");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please select a valid PDF file.");
  }
  const scale = options.scale ?? 1.5;
  if (!Number.isFinite(scale) || scale < 0.5 || scale > MAX_RENDER_SCALE) {
    throw new Error("Image resolution scale must be between 0.5 and 3.");
  }
  const baseName = file.name.replace(/\\.pdf$/i, "") || "document";
  if (options.renderPage) {
    const pageCount = (await PDFDocument.load(await file.arrayBuffer())).getPageCount();
    if (pageCount > 200) throw new Error("For device memory safety, convert PDFs with up to 200 pages at a time.");
    const outputs: PdfPageImage[] = [];
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const blob = await options.renderPage(file, pageNumber, options.format, scale);
      outputs.push({ blob, pageNumber, fileName: `${baseName}-page-${pageNumber}.${options.format}` });
    }
    return outputs;
  }

  const pdfjs = options.pdfJs ?? await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    if (doc.numPages > 200) {
      throw new Error("For device memory safety, convert PDFs with up to 200 pages at a time.");
    }
    const outputs: PdfPageImage[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const blob = await renderPdfPage(doc, pageNumber, options.format, scale);
      outputs.push({
        blob,
        pageNumber,
        fileName: `${baseName}-page-${pageNumber}.${options.format}`,
      });
    }
    return outputs;
  } finally {
    try {
      await doc.cleanup?.();
    } finally {
      await doc.destroy();
    }
  }
}
