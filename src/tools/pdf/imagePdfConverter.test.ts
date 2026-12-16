import { describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { convertImagesToPdf, convertPdfToImages } from "./imagePdfConverter";

const PNG_1PX = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/n8sAAAAASUVORK5CYII="), c => c.charCodeAt(0));
const JPEG_1PX = Uint8Array.from(atob("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDyyiiivzo/ss//2Q=="), c => c.charCodeAt(0));

describe("Image ↔ PDF Converter — acceptance tests", () => {
  it("creates one PDF page per selected JPG/PNG image and preserves order", async () => {
    const files = [
      new File([JPEG_1PX], "first.jpg", { type: "image/jpeg" }),
      new File([PNG_1PX], "second.png", { type: "image/png" }),
    ];
    const bytes = await convertImagesToPdf(files);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("accepts WebP and screenshot-selected image files through their actual MIME type", async () => {
    const screenshot = new File([PNG_1PX], "Screenshot_2026-12-16.png", { type: "image/png" });
    const webp = new File([new Uint8Array([1, 2, 3])], "photo.webp", { type: "image/webp" });
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob([PNG_1PX], { type: "image/png" })) };
    vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1, close: vi.fn() }));
    vi.stubGlobal("document", { createElement: () => canvas });
    try {
      const bytes = await convertImagesToPdf([screenshot, webp]);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(2);
    } finally { vi.unstubAllGlobals(); }
  });

  it("rejects an empty selection and unsupported files", async () => {
    await expect(convertImagesToPdf([])).rejects.toThrow(/select/i);
    const textFile = new File(["not an image"], "notes.txt", { type: "text/plain" });
    await expect(convertImagesToPdf([textFile])).rejects.toThrow(/unsupported|image/i);
  });

  it("renders every PDF page as a separately named PNG or JPG result", async () => {
    const source = await PDFDocument.create();
    source.addPage([300, 400]);
    source.addPage([400, 300]);
    const file = new File([await source.save()], "document.pdf", { type: "application/pdf" });
    const renderPage = vi.fn(async (_file: File, pageNumber: number, format: "png" | "jpg") =>
      new Blob([new Uint8Array([pageNumber])], { type: format === "png" ? "image/png" : "image/jpeg" })
    );
    const outputs = await convertPdfToImages(file, { format: "png", renderPage });
    expect(outputs).toHaveLength(2);
    expect(outputs.map(item => item.fileName)).toEqual(["document-page-1.png", "document-page-2.png"]);
    expect(outputs.every(item => item.blob.type === "image/png")).toBe(true);
    expect(renderPage).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid PDFs and invalid output options", async () => {
    const invalid = new File(["not a pdf"], "broken.pdf", { type: "application/pdf" });
    await expect(convertPdfToImages(invalid, { format: "png", renderPage: vi.fn() })).rejects.toThrow();
    const validPdf = await PDFDocument.create();
    validPdf.addPage();
    const file = new File([await validPdf.save()], "one-page.pdf", { type: "application/pdf" });
    await expect(convertPdfToImages(file, { format: "gif" as "png", renderPage: vi.fn() })).rejects.toThrow(/format/i);
  });
  it("rejects zero-byte image files with a clear validation error", async () => {
    const empty = new File([], "empty.png", { type: "image/png" });
    await expect(convertImagesToPdf([empty])).rejects.toThrow(/empty|unsupported/i);
  });

  it("accepts exactly 100 images and creates 100 PDF pages", async () => {
    const files = Array.from({ length: 100 }, (_, index) =>
      new File([PNG_1PX], `image-${index + 1}.png`, { type: "image/png" })
    );
    const bytes = await convertImagesToPdf(files);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(100);
  });

  it("rejects 101 images before processing image contents", async () => {
    const files = Array.from({ length: 101 }, (_, index) =>
      new File([PNG_1PX], `image-${index + 1}.png`, { type: "image/png" })
    );
    await expect(convertImagesToPdf(files)).rejects.toThrow(/no more than 100/i);
  });

  it("rejects an empty PDF file", async () => {
    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    await expect(convertPdfToImages(empty, { format: "png" })).rejects.toThrow(/non-empty/i);
  });

  it("rejects a PDF larger than 100 MiB before parsing it", async () => {
    const oversized = new File(["small"], "oversized.pdf", { type: "application/pdf" });
    Object.defineProperty(oversized, "size", { value: 100 * 1024 * 1024 + 1 });
    await expect(convertPdfToImages(oversized, { format: "png" })).rejects.toThrow(/100 MiB/i);
  });

  it("rejects a valid PDF with more than 200 pages before rendering", async () => {
    const source = await PDFDocument.create();
    for (let index = 0; index < 201; index += 1) source.addPage([10, 10]);
    const file = new File([await source.save()], "many-pages.pdf", { type: "application/pdf" });
    const renderPage = vi.fn(async () => new Blob(["page"], { type: "image/png" }));
    await expect(convertPdfToImages(file, { format: "png", renderPage })).rejects.toThrow(/up to 200 pages/i);
    expect(renderPage).not.toHaveBeenCalled();
  });

  it.each([0.49, 3.01, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects invalid PDF render scale %s",
    async scale => {
      const source = await PDFDocument.create();
      source.addPage([10, 10]);
      const file = new File([await source.save()], "scale.pdf", { type: "application/pdf" });
      await expect(convertPdfToImages(file, { format: "png", scale, renderPage: vi.fn() }))
        .rejects.toThrow(/scale/i);
    },
  );

  it("rejects a non-PDF file even when its name ends in .pdf", async () => {
    const fake = new File(["not a PDF"], "fake.pdf", { type: "text/plain" });
    await expect(convertPdfToImages(fake, { format: "png", renderPage: vi.fn() })).rejects.toThrow();
  });

  it("loads one PDF.js document for all pages and cleans page/document resources", async () => {
    const source = await PDFDocument.create();
    source.addPage([10, 10]);
    source.addPage([20, 20]);
    source.addPage([30, 30]);
    const file = new File([await source.save()], "lifecycle.pdf", { type: "application/pdf" });
    const pageCleanup = vi.fn();
    const page = {
      getViewport: ({ scale }: { scale: number }) => ({ width: 10 * scale, height: 10 * scale }),
      render: () => ({ promise: Promise.resolve() }),
      cleanup: pageCleanup,
    };
    const documentCleanup = vi.fn(async () => undefined);
    const documentDestroy = vi.fn(async () => undefined);
    const getPage = vi.fn(async () => page);
    const getDocument = vi.fn(() => ({
      promise: Promise.resolve({ numPages: 3, getPage, cleanup: documentCleanup, destroy: documentDestroy }),
    }));
    const pdfJs = { getDocument };
    const canvas = { width: 0, height: 0, getContext: () => ({}), toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob(["page"], { type: "image/png" })) };
    vi.stubGlobal("document", { createElement: () => canvas });
    let outputs;
    try {
      outputs = await convertPdfToImages(file, { format: "png", pdfJs });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(outputs).toHaveLength(3);
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(getPage).toHaveBeenCalledTimes(3);
    expect(pageCleanup).toHaveBeenCalledTimes(3);
    expect(documentCleanup).toHaveBeenCalledTimes(1);
    expect(documentDestroy).toHaveBeenCalledTimes(1);
  });

  it("destroys the loaded PDF.js document when page rendering fails", async () => {
    const source = await PDFDocument.create();
    source.addPage([10, 10]);
    const file = new File([await source.save()], "render-failure.pdf", { type: "application/pdf" });
    const documentDestroy = vi.fn(async () => undefined);
    const page = {
      getViewport: () => ({ width: 10, height: 10 }),
      render: () => ({ promise: Promise.reject(new Error("render failed")) }),
      cleanup: vi.fn(),
    };
    const getDocument = vi.fn(() => ({
      promise: Promise.resolve({ numPages: 1, getPage: async () => page, destroy: documentDestroy }),
    }));
    const canvas = { width: 0, height: 0, getContext: () => ({}), toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob(["page"], { type: "image/png" })) };
    vi.stubGlobal("document", { createElement: () => canvas });
    try {
      await expect(convertPdfToImages(file, { format: "png", pdfJs: { getDocument } }))
        .rejects.toThrow("render failed");
    } finally {
      vi.unstubAllGlobals();
    }
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(page.cleanup).toHaveBeenCalledTimes(1);
    expect(documentDestroy).toHaveBeenCalledTimes(1);
  });

});
