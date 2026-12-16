import { describe, expect, it } from "vitest";
import { createShortTermMemory } from "./shortTermMemory";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

function submitHomepageCommand(value: string, callbacks: { clarify: () => void; openTool: (toolId: string) => void }) {
  let submitListener: EventListener | undefined;
  const form = {
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      submitListener = listener as EventListener;
    },
  };
  const input = { value };
  const memory = createShortTermMemory(() => 100);
  bindHomepageCommandSubmit(form as unknown as HTMLFormElement, input, memory, "homepage-real-submit-regression", callbacks);
  let prevented = false;
  submitListener?.({ preventDefault: () => { prevented = true; } } as unknown as Event);
  return { prevented, memory };
}

describe("VF-01.7 actual homepage submit boundary regression", () => {
  it("submits the typed Hindi Image Compressor command through the production form binding", () => {
    const opened: string[] = [];
    let clarified = 0;
    const result = submitHomepageCommand("इमेज कंप्रेसर खोलो", {
      clarify: () => { clarified += 1; },
      openTool: (toolId) => { opened.push(toolId); },
    });

    expect(result.prevented).toBe(true);
    expect(opened).toEqual(["image-compress"]);
    expect(clarified).toBe(0);
    expect(result.memory.get("homepage-real-submit-regression")?.selectedTool).toBe("image-compress");
  });

  it("calls clarification and never opens a tool for an ambiguous request", () => {
    const opened: string[] = [];
    let clarified = 0;
    const result = submitHomepageCommand("इस फोटो को छोटा कर दो", {
      clarify: () => { clarified += 1; },
      openTool: (toolId) => { opened.push(toolId); },
    });

    expect(result.prevented).toBe(true);
    expect(clarified).toBe(1);
    expect(opened).toEqual([]);
  });

  it("dispatches image-compress to the exact Image Compressor opener used by main.ts", () => {
    const calls: string[] = [];
    const openers: HomepageToolOpeners = {
      "image-compress": () => { calls.push("openImageCompressor"); },
      "image-convert": () => { calls.push("openImageConverter"); },
      "image-resize": () => { calls.push("openImageResizer"); },
      "pdf-merge": () => { calls.push("openPdfMerger"); },
      "pdf-split": () => { calls.push("openPdfSplitter"); },
      "image-pdf-convert": () => { calls.push("openImagePdfConverter"); },
      "qr-generate": () => { calls.push("openQrGenerator"); },
      "password-generate": () => { calls.push("openPasswordGenerator"); },
      "unit-convert": () => { calls.push("openUnitConverter"); },
      "text-utilities": () => { calls.push("openTextUtilities"); },
      "file-analysis": () => { calls.push("openFileAnalysis"); },
    };

    dispatchHomepageTool("image-compress", openers);
    expect(calls).toEqual(["openImageCompressor"]);
  });
});
