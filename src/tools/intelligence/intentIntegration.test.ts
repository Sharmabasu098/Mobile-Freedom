import { describe, expect, it, vi } from "vitest";
import { resolveIntentRoute, resolveHomepageCommand, handleHomepageCommandSubmission } from "./intentIntegration";
import { bindHomepageCommandSubmit, dispatchHomepageTool } from "./homepageCommandBoundary";
import { createShortTermMemory } from "./shortTermMemory";

describe("Mobile Freedom natural-language foundation — tool intent and safe route", () => {
  it.each([
    "इमेज रीसाइजर",
    "इमेज रीसाइजर खोलो",
    "मुझे इमेज रीसाइजर चाहिए",
    "इमेज रिसाइजर",
    "इमेज रिसाइजर खोलो",
    "मुझे इमेज रिसाइजर चाहिए",
    "इमेज रिसाइज़र",
    "इमेज रिसाइज़र खोलो",
    "इमेज रिजाइजर",
    "इमेज रिजाइजर खोलो",
    "मुझे इमेज रिजाइजर चाहिए",
    "फोटो का आकार बदलना है",
    "इस फोटो को छोटा करना है",
  ])("resolves a natural Hindi image-resize request safely: %s", (message) => {
    const route = resolveIntentRoute(message);
    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("keeps an underspecified emotional or conversational statement out of tool execution", () => {
    expect(resolveIntentRoute("आज मेरा मन ठीक नहीं है")).toEqual({ kind: "clarify" });
  });

  it("does not guess between image compression and dimension resizing when the request is ambiguous", () => {
    expect(resolveIntentRoute("इस फोटो को छोटा कर दो")).toEqual({ kind: "clarify" });
  });

  it("dispatches a clear Hindi request through the real homepage command boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarified = 0;
    const route = handleHomepageCommandSubmission(
      "इमेज रीसाइजर खोलो",
      memory,
      "natural-hindi-homepage",
      {
        clarify: () => { clarified += 1; },
        openTool: (toolId) => { opened.push(toolId); },
      },
    );
    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(opened).toEqual(["image-resize"]);
    expect(clarified).toBe(0);
  });
});

describe("VF-01.7 Image Compressor Hindi command routing — test first", () => {
  it.each(["इमेज कंप्रेसर", "इमेज कंप्रेसर खोलो", "मुझे इमेज कंप्रेसर चाहिए", "फोटो compress करो"])(
    "routes a clear Hindi/Hinglish compressor request: %s",
    (message) => {
      expect(resolveIntentRoute(message)).toEqual({ kind: "open-tool", toolId: "image-compress" });
    },
  );

  it("dispatches a Hindi Image Compressor request through the homepage submit boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarified = 0;
    const route = handleHomepageCommandSubmission("इमेज कंप्रेसर खोलो", memory, "hindi-image-compressor", {
      clarify: () => { clarified += 1; },
      openTool: (toolId) => { opened.push(toolId); },
    });
    expect(route).toEqual({ kind: "open-tool", toolId: "image-compress" });
    expect(opened).toEqual(["image-compress"]);
    expect(clarified).toBe(0);
  });
});

describe("VF-01.7 Hindi homepage tool-label routing — regression matrix", () => {
  it.each([
    ["इमेज कंप्रेसर", "image-compress"],
    ["इमेज कन्वर्टर", "image-convert"],
    ["इमेज रिसाइजर", "image-resize"],
    ["PDF मर्जर", "pdf-merge"],
    ["PDF स्प्लिटर", "pdf-split"],
    ["QR कोड जनरेटर", "qr-generate"],
    ["पासवर्ड जनरेटर", "password-generate"],
    ["यूनिट कन्वर्टर", "unit-convert"],
    ["टेक्स्ट टूल्स", "text-utilities"],
    ["फाइल विश्लेषण", "file-analysis"],
  ])("routes Hindi homepage label %s to %s", (message, toolId) => {
    expect(resolveIntentRoute(message)).toEqual({ kind: "open-tool", toolId });
  });

  it("dispatches a Hindi image-converter label through the homepage command boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarified = 0;
    const route = handleHomepageCommandSubmission("इमेज कन्वर्टर", memory, "hindi-homepage-dispatch", {
      clarify: () => { clarified += 1; },
      openTool: (toolId) => { opened.push(toolId); },
    });
    expect(route).toEqual({ kind: "open-tool", toolId: "image-convert" });
    expect(opened).toEqual(["image-convert"]);
    expect(clarified).toBe(0);
  });
});
describe("VF-01.8 command integration — Test-First routing and safety", () => {
  it("routes a clear image compression command to a tool-opening route only", () => {
    expect(resolveIntentRoute("Please compress image size")).toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("routes clear Hindi commands", () => {
    expect(resolveIntentRoute("फोटो compress करो")).toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("routes clear Hinglish commands", () => {
    expect(resolveIntentRoute("Do PDF combine karna hai")).toEqual({ kind: "open-tool", toolId: "pdf-merge" });
  });

  it.each(["image-resize", "Image Resizer"])("routes canonical tool command alias '%s' directly", (command) => {
    expect(resolveIntentRoute(command)).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("maps every supported intent to an existing tool id", () => {
    const cases: Array<[string, string]> = [
      ["Please compress image size", "image-compress"], ["convert image to png", "image-convert"],
      ["resize this photo", "image-resize"], ["merge pdf", "pdf-merge"],
      ["split pdf", "pdf-split"], ["generate QR code", "qr-generate"],
      ["generate a strong password", "password-generate"], ["unit converter", "unit-convert"],
      ["word count", "text-utilities"], ["file analysis", "file-analysis"],
    ];
    for (const [command, toolId] of cases) expect(resolveIntentRoute(command)).toEqual({ kind: "open-tool", toolId });
  });

  it("does not route empty input", () => {
    expect(resolveIntentRoute("")).toEqual({ kind: "clarify" });
    expect(resolveIntentRoute("   \n ")).toEqual({ kind: "clarify" });
  });

  it("does not route unknown input", () => {
    expect(resolveIntentRoute("hello friend")).toEqual({ kind: "clarify" });
  });

  it("asks for clarification when multiple tool intents match", () => {
    expect(resolveIntentRoute("compress image and merge PDF")).toEqual({ kind: "clarify" });
  });

  it("never returns a process, delete, or overwrite action", () => {
    const result = resolveIntentRoute("find duplicate files");
    expect(result.kind).toBe("open-tool");
    if (result.kind === "open-tool") {
      expect(["image-compress", "image-convert", "image-resize", "pdf-merge", "pdf-split", "qr-generate", "password-generate", "unit-convert", "text-utilities", "file-analysis"]).toContain(result.toolId);
    }
  });

  it("does not reuse stale context for an unrelated follow-up", () => {
    expect(resolveIntentRoute("aur kar do", { previousIntent: "image-resize" })).toEqual({ kind: "clarify" });
  });
});

describe("VF-02.1 targeted context-resolution integration", () => {
  it.each(["aur kar do", "next step", "wahi aage karo", "ab kya?"])(
    "clarifies contextless follow-up '%s'",
    (message) => expect(resolveIntentRoute(message)).toEqual({ kind: "clarify" }),
  );

  it("does not route follow-ups from an unknown selected tool value", () => {
    expect(resolveIntentRoute("aur chhota karo", { selectedTool: "unknown-tool" }))
      .toEqual({ kind: "clarify" });
  });

  it("regresses the homepage memory flow: resize photo then aur chhota karo", () => {
    const memory = createShortTermMemory(() => 100);
    const scope = "mobile-freedom-home-command";
    const firstRoute = resolveIntentRoute("resize photo", { scopeId: scope });
    expect(firstRoute).toEqual({ kind: "open-tool", toolId: "image-resize" });
    if (firstRoute.kind !== "open-tool") return;
    memory.update(scope, { activeTask: "resize photo", selectedTool: firstRoute.toolId, currentComponent: firstRoute.toolId });
    // Mirrors openImageResizer() storing its active task/tool after the homepage routes.
    memory.update(scope, { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
    const saved = memory.get(scope);
    expect(saved?.selectedTool).toBe("image-resize");
    expect(saved?.activeTask).toBe("resize photo");
    const followUpRoute = resolveIntentRoute("aur chhota karo", {
      selectedTool: saved?.selectedTool,
      activeTask: saved?.activeTask,
      previousMessage: saved?.activeTask,
      isFollowUp: Boolean(saved?.activeTask),
      scopeId: scope,
    });
    expect(followUpRoute).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });


  it("runs the actual homepage submission boundary and dispatches the follow-up to Image Resizer", () => {
    const memory = createShortTermMemory(() => 100);
    const scope = "homepage-dom-submit-boundary";
    const opened: string[] = [];
    let clarifications = 0;
    const handler = {
      clarify: () => { clarifications += 1; },
      openTool: (toolId: any) => { opened.push(toolId); },
    };
    expect(handleHomepageCommandSubmission("resize photo", memory, scope, handler)).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(opened).toEqual(["image-resize"]);
    expect(memory.get(scope)?.selectedTool).toBe("image-resize");
    expect(handleHomepageCommandSubmission("aur chhota karo", memory, scope, handler)).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(opened).toEqual(["image-resize", "image-resize"]);
    expect(clarifications).toBe(0);
  });
  it("routes image-resize identifier through homepage memory and then resolves Hindi follow-up", () => {
    const memory = createShortTermMemory(() => 100);
    const scope = "homepage-command-alias";
    expect(resolveHomepageCommand("image-resize", memory, scope)).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(memory.get(scope)?.selectedTool).toBe("image-resize");
    expect(resolveHomepageCommand("aur chhota karo", memory, scope)).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("tests the homepage command handler memory retrieval and follow-up route end-to-end", () => {
    const memory = createShortTermMemory(() => 100);
    const scope = "mobile-freedom-home-command";
    expect(resolveHomepageCommand("resize photo", memory, scope)).toEqual({ kind: "open-tool", toolId: "image-resize" });
    const savedAfterFirst = memory.get(scope);
    expect(savedAfterFirst?.selectedTool).toBe("image-resize");
    expect(savedAfterFirst?.activeTask).toBe("resize photo");
    expect(resolveHomepageCommand("aur chhota karo", memory, scope)).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(memory.get(scope)?.selectedTool).toBe("image-resize");
    expect(memory.get(scope)?.activeTask).toBe("aur chhota karo");
  });

  it("resolves resize follow-up from selected tool context when active task text is unavailable", () => {
    expect(resolveIntentRoute("aur chhota karo", { selectedTool: "image-resize" }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("resolves compression follow-up from selected tool context when active task text is unavailable", () => {
    expect(resolveIntentRoute("aur compress", { selectedTool: "image-compress" }))
      .toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("resolves compatible image-resize follow-up from short-term active task", () => {
    expect(resolveIntentRoute("aur chhota karo", { activeTask: "resize photo", previousMessage: "resize photo", isFollowUp: true, scopeId: "home-command" }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("resolves compression follow-up from short-term active task", () => {
    expect(resolveIntentRoute("aur compress", { activeTask: "compress image", previousMessage: "compress image", isFollowUp: true, scopeId: "home-command" }))
      .toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("resolves compatible image-resize follow-up from explicit prior intent", () => {
    expect(resolveIntentRoute("aur chhota karo", { previousIntent: "image-resize", isFollowUp: true, previousMessage: "resize photo" }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("does not reuse incompatible context", () => {
    expect(resolveIntentRoute("aur chhota karo", { previousIntent: "pdf-merge", isFollowUp: true, previousMessage: "merge PDF" }))
      .toEqual({ kind: "clarify" });
  });

  it("explicit new intent overrides prior context", () => {
    expect(resolveIntentRoute("merge pdf", { previousIntent: "image-resize", isFollowUp: true, previousMessage: "resize image" }))
      .toEqual({ kind: "open-tool", toolId: "pdf-merge" });
  });

  it("clarifies when a message contains multiple tool intents even with context", () => {
    expect(resolveIntentRoute("compress image and merge PDF", { previousIntent: "image-resize" }))
      .toEqual({ kind: "clarify" });
  });

  it("resolves follow-up from history in the matching scope", () => {
    expect(resolveIntentRoute("aur chhota karo", { scopeId: "conversation-1", history: [{ scopeId: "conversation-1", text: "resize photo" }] }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("ignores history from a different scope", () => {
    expect(resolveIntentRoute("aur chhota karo", { scopeId: "conversation-1", history: [{ scopeId: "conversation-2", text: "resize photo" }] }))
      .toEqual({ kind: "clarify" });
  });

  it("explicit previous intent takes precedence over scoped history", () => {
    expect(resolveIntentRoute("aur chhota karo", { previousIntent: "image-resize", scopeId: "conversation-1", history: [{ scopeId: "conversation-1", text: "compress image" }] }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });
});


describe("Hindi voice transcript normalization — test first", () => {
  it.each([
    "इमेज कंप्रेसर।",
    "इमेज कंप्रेसर खोलें",
    "इमेज कंप्रेसर खोलना है",
    "मुझे इमेज कंप्रेसर खोलना है",
    "इमेज कंप्रेसर खोलो।",
    "इमेज कंप्रेसर\u200d खोलो",
  ])("routes natural Hindi voice transcript '%s' to Image Compressor", (transcript) => {
    expect(resolveIntentRoute(transcript)).toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("dispatches a punctuation-ended Hindi voice transcript through the homepage boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarified = 0;
    const route = handleHomepageCommandSubmission("इमेज कंप्रेसर।", memory, "hindi-voice-punctuation", {
      clarify: () => { clarified += 1; },
      openTool: (toolId) => { opened.push(toolId); },
    });
    expect(route).toEqual({ kind: "open-tool", toolId: "image-compress" });
    expect(opened).toEqual(["image-compress"]);
    expect(clarified).toBe(0);
  });
});


describe("VF-01.7 Hindi Unit Converter voice routing regression", () => {
  it.each([
    "यूनिट कन्वर्टर",
    "यूनिट कन्वर्टर खोलो",
    "यूनिट कनवर्टर खोलो",
    "यूनिट कन्वर्टर खोलें",
    "मुझे यूनिट कन्वर्टर खोलना है",
    "यूनिट कन्वर्टर चाहिए",
    "यूनिट कन्वर्टर खोलो",
    "यूनिट कन्वर्टर खोल दो",
    "यूनिट कनवर्टर खोलो",
    "यूनिट कनवर्टर खोल दो",
    "इकाई कन्वर्टर खोलो",
    "unit converter kholo",
    "unit converter khol do",
    "unit converter open karo",
    "maap badlo",
    "माप बदलने वाला टूल खोलो",
  ])("routes Hindi Unit Converter transcript '%s'", (transcript) => {
    expect(resolveIntentRoute(transcript)).toEqual({ kind: "open-tool", toolId: "unit-convert" });
  });

  it("routes Hindi Unit Converter through the real homepage submission boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarifications = 0;
    const result = handleHomepageCommandSubmission(
      "यूनिट कन्वर्टर खोलो",
      memory,
      "hindi-unit-converter-voice",
      { clarify: () => { clarifications += 1; }, openTool: (toolId) => { opened.push(toolId); } },
    );
    expect(result).toEqual({ kind: "open-tool", toolId: "unit-convert" });
    expect(opened).toEqual(["unit-convert"]);
    expect(clarifications).toBe(0);
  });
});


describe("VF-01.7 exact kilometer-to-mile homepage dispatch regression", () => {
  it.each([
    "किलोमीटर को मील में बदलो",
    "किलोमीटर से मील में बदलो",
    "किलोमीटर को माइल में बदलो",
    "किमी को मील में बदलो",
  ])("opens Unit Converter through homepage submit and production dispatcher for '%s'", (command) => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarifications = 0;
    const openUnitConverter = () => { opened.push("openUnitConverter"); };
    const openers = {
      "image-compress": () => {},
      "image-convert": () => {},
      "image-resize": () => {},
      "pdf-merge": () => {},
      "pdf-split": () => {},
      "qr-generate": () => {},
      "password-generate": () => {},
      "unit-convert": openUnitConverter,
      "text-utilities": () => {},
      "file-analysis": () => {},
    };

    const result = handleHomepageCommandSubmission(
      command,
      memory,
      "vf17-kilometer-mile-homepage-dispatch",
      {
        clarify: () => { clarifications += 1; },
        openTool: (toolId) => dispatchHomepageTool(toolId, openers),
      },
    );

    expect(result).toEqual({ kind: "open-tool", toolId: "unit-convert" });
    expect(opened).toEqual(["openUnitConverter"]);
    expect(clarifications).toBe(0);
    expect(memory.get("vf17-kilometer-mile-homepage-dispatch")?.selectedTool).toBe("unit-convert");
  });
});


describe("VF-01.7 typed homepage DOM submit — kilometer-to-mile boundary", () => {
  it.each([
    "किलोमीटर को मील में बदलो",
    "  किलोमीटर   को मील में बदलो  ",
    "किलोमीटर को मील में बदलो।",
    "किलोमीटर\u200d को मील में बदलो",
  ])("submits the raw homepage input '%s' and opens Unit Converter", (rawCommand) => {
    const memory = createShortTermMemory(() => 100);
    const input = { value: rawCommand };
    let submitListener: EventListener | undefined;
    const form = {
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        submitListener = listener as EventListener;
      },
    };
    const opened: string[] = [];
    let clarifications = 0;
    const openers = {
      "image-compress": () => {},
      "image-convert": () => {},
      "image-resize": () => {},
      "pdf-merge": () => {},
      "pdf-split": () => {},
      "qr-generate": () => {},
      "password-generate": () => {},
      "unit-convert": () => { opened.push("unit-convert"); },
      "text-utilities": () => {},
      "file-analysis": () => {},
    };

    bindHomepageCommandSubmit(
      form as unknown as HTMLFormElement,
      input,
      memory,
      "vf17-typed-unit-converter-dom-submit",
      {
        clarify: () => { clarifications += 1; },
        openTool: (toolId) => dispatchHomepageTool(toolId, openers),
      },
    );

    const preventDefault = vi.fn();
    submitListener?.({ preventDefault } as unknown as Event);

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(opened).toEqual(["unit-convert"]);
    expect(clarifications).toBe(0);
    expect(memory.get("vf17-typed-unit-converter-dom-submit")?.selectedTool).toBe("unit-convert");
  });

  it("keeps an unrelated typed command on the clarify path and never opens Unit Converter", () => {
    const memory = createShortTermMemory(() => 100);
    const input = { value: "आज मौसम अच्छा है" };
    let submitListener: EventListener | undefined;
    const form = {
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        submitListener = listener as EventListener;
      },
    };
    const opened: string[] = [];
    let clarifications = 0;

    bindHomepageCommandSubmit(
      form as unknown as HTMLFormElement,
      input,
      memory,
      "vf17-typed-clarify-boundary",
      {
        clarify: () => { clarifications += 1; },
        openTool: (toolId) => { opened.push(toolId); },
      },
    );

    submitListener?.({ preventDefault: vi.fn() } as unknown as Event);

    expect(clarifications).toBe(1);
    expect(opened).toEqual([]);
    expect(memory.get("vf17-typed-clarify-boundary")).toBeNull();
  });
});


describe("VF-01.7 Android copied raw phrase — homepage route", () => {
  it("routes the exact copied phrase 'किलोमीटर को मिल में बदलो' to Unit Converter", () => {
    expect(resolveIntentRoute("किलोमीटर को मिल में बदलो"))
      .toEqual({ kind: "open-tool", toolId: "unit-convert" });
  });

  it("submits the exact copied Android phrase through the homepage boundary", () => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarifications = 0;
    const route = handleHomepageCommandSubmission(
      "किलोमीटर को मिल में बदलो",
      memory,
      "android-raw-kilometer-mil",
      {
        clarify: () => { clarifications += 1; },
        openTool: (toolId) => { opened.push(toolId); },
      },
    );
    expect(route).toEqual({ kind: "open-tool", toolId: "unit-convert" });
    expect(opened).toEqual(["unit-convert"]);
    expect(clarifications).toBe(0);
  });
});
