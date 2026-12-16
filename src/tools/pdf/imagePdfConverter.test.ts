import { describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { convertImagesToPdf, convertPdfToImages } from "./imagePdfConverter";

const PNG_1PX = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/n8sAAAAASUVORK5CYII="), c => c.charCodeAt(0));
const JPEG_1PX = Uint8Array.from(atob("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EB//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EB//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EB//9k="), c => c.charCodeAt(0));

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
});
