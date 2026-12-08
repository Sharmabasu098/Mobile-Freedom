import { describe, expect, it } from "vitest";
import { understandIntent, understandIntentWithContext } from "./intentEngine";

describe("VF-01 deterministic intent understanding and false-positive guards", () => {
  it("routes a specific Hinglish PDF merge request", () => {
    const result = understandIntent("Meri do PDF ek saath merge karni hain");
    expect(result.intent).toBe("pdf-merge");
    expect(result.suggestedTool).toBe("PDF Merger");
    expect(result.needsClarification).toBe(false);
  });

  it("routes explicit Hindi storage cleanup intent", () => {
    const result = understandIntent("Mere phone me storage kam hai, kya karun?");
    expect(result.intent).toBe("file-analysis");
    expect(result.suggestedTool).toBe("File Analysis");
  });

  it("recognizes English image compression", () => {
    expect(understandIntent("Please compress image size").intent).toBe("image-compress");
  });

  it("asks clarification for empty or unrelated input", () => {
    expect(understandIntent("").needsClarification).toBe(true);
    expect(understandIntent("hello friend").intent).toBe("unknown");
    expect(understandIntent("hello friend").needsClarification).toBe(true);
  });

  it("does not route generic storage mentions", () => {
    for (const message of ["Tell me about storage", "storage", "My phone is slow", "I have a problem"]) {
      const result = understandIntent(message);
      expect(result.suggestedTool).toBe(null);
      expect(result.needsClarification).toBe(true);
    }
  });

  it("does not route generic merge without PDF context", () => {
    const result = understandIntent("Can you merge these things?");
    expect(result.intent).toBe("unknown");
    expect(result.suggestedTool).toBe(null);
    expect(result.needsClarification).toBe(true);
  });

  it("returns clarification instead of selecting when multiple tools match", () => {
    const result = understandIntent("Compress image and merge PDF");
    expect(result.intent).toBe("unknown");
    expect(result.suggestedTool).toBe(null);
    expect(result.needsClarification).toBe(true);
  });

  it("recognizes explicit password generation but never executes it", () => {
    const result = understandIntent("Generate a strong password");
    expect(result.intent).toBe("password-generate");
    expect(result.suggestedTool).toBe("Password Generator");
  });
  it("understands Hindi and Hinglish image compression variations", () => {
    for (const message of ["फोटो compress करो", "Photo compress karna hai", "Image ka size kam karo"]) {
      const result = understandIntent(message);
      expect(result.intent).toBe("image-compress");
      expect(result.suggestedTool).toBe("Image Compressor");
      expect(result.needsClarification).toBe(false);
    }
  });

  it("understands mixed Hindi-English PDF merge requests", () => {
    for (const message of ["PDF merge कर दो", "दो PDF files जोड़ दो", "Do PDF combine karna hai"]) {
      const result = understandIntent(message);
      expect(result.intent).toBe("pdf-merge");
      expect(result.suggestedTool).toBe("PDF Merger");
      expect(result.needsClarification).toBe(false);
    }
  });

  it("understands Hindi and Hinglish image resizing variations", () => {
    for (const message of ["फोटो resize करना है", "Resize this photo", "Image ko chhota karna hai"]) {
      const result = understandIntent(message);
      expect(result.intent).toBe("image-resize");
      expect(result.suggestedTool).toBe("Image Resizer");
      expect(result.needsClarification).toBe(false);
    }
  });

  it("understands Hindi QR generation request", () => {
    const result = understandIntent("QR code बना दो");
    expect(result.intent).toBe("qr-generate");
    expect(result.suggestedTool).toBe("QR Code Generator");
    expect(result.needsClarification).toBe(false);
  });

  it("keeps unrelated mixed-language phrases from false-routing", () => {
    for (const message of ["photo aur PDF ke baare mein batao", "size kam kaise hota hai"]) {
      const result = understandIntent(message);
      expect(result.suggestedTool).toBe(null);
      expect(result.needsClarification).toBe(true);
    }
  });

});


describe("VF-01.4 context-aware intent", () => {
  it("uses prior intent context for a clear follow-up", () => {
    const result = understandIntentWithContext("aur chhota karo", { previousIntent: "image-resize" });
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });

  it("uses prior context for a short compression follow-up", () => {
    const result = understandIntentWithContext("thoda aur compress karo", { previousIntent: "image-compress" });
    expect(result.intent).toBe("image-compress");
    expect(result.suggestedTool).toBe("Image Compressor");
    expect(result.needsClarification).toBe(false);
  });

  it("does not apply context to an explicit new unrelated request", () => {
    const result = understandIntentWithContext("QR code bana do", { previousIntent: "image-resize" });
    expect(result.intent).toBe("qr-generate");
    expect(result.suggestedTool).toBe("QR Code Generator");
  });

  it("does not route vague follow-ups without usable context", () => {
    const result = understandIntentWithContext("aur chhota karo");
    expect(result.intent).toBe("unknown");
    expect(result.suggestedTool).toBe(null);
    expect(result.needsClarification).toBe(true);
  });
});


describe("VF-01.5 follow-up regression guards", () => {
  it("does not route unrelated follow-ups through stale resize context", () => {
    for (const message of ["aur kar do", "ab kya karna hai", "thoda achha karo"]) {
      const result = understandIntentWithContext(message, { previousIntent: "image-resize" });
      expect(result.intent).toBe("unknown");
      expect(result.suggestedTool).toBe(null);
      expect(result.needsClarification).toBe(true);
    }
  });

  it("does not route unrelated follow-ups through stale compression context", () => {
    for (const message of ["aur kar do", "ab kya karna hai", "thoda achha karo"]) {
      const result = understandIntentWithContext(message, { previousIntent: "image-compress" });
      expect(result.intent).toBe("unknown");
      expect(result.suggestedTool).toBe(null);
      expect(result.needsClarification).toBe(true);
    }
  });

  it("does not cross-contaminate resize and compression follow-ups", () => {
    const resizeWithCompressPhrase = understandIntentWithContext("thoda aur compress karo", { previousIntent: "image-resize" });
    expect(resizeWithCompressPhrase.intent).toBe("unknown");
    expect(resizeWithCompressPhrase.suggestedTool).toBe(null);
    expect(resizeWithCompressPhrase.needsClarification).toBe(true);

    const compressWithResizePhrase = understandIntentWithContext("aur chhota karo", { previousIntent: "image-compress" });
    expect(compressWithResizePhrase.intent).toBe("unknown");
    expect(compressWithResizePhrase.suggestedTool).toBe(null);
    expect(compressWithResizePhrase.needsClarification).toBe(true);
  });

  it("keeps unsupported Hindi/Hinglish follow-ups ambiguous", () => {
    for (const message of ["और कर दो", "थोड़ा और", "kar do na"]) {
      const result = understandIntentWithContext(message, { previousIntent: "image-resize" });
      expect(result.intent).toBe("unknown");
      expect(result.suggestedTool).toBe(null);
      expect(result.needsClarification).toBe(true);
    }
  });

  it("allows explicit new requests to override old context", () => {
    const result = understandIntentWithContext("photo compress karna hai", { previousIntent: "image-resize" });
    expect(result.intent).toBe("image-compress");
    expect(result.suggestedTool).toBe("Image Compressor");
    expect(result.needsClarification).toBe(false);
  });
});


describe("VF-01.6 input normalization regression guards", () => {
  it("recognizes intent phrases despite repeated whitespace", () => {
    for (const message of ["Please   compress image size", "Photo   compress   karna hai", "Resize   this   photo"]) {
      const result = understandIntent(message);
      expect(result.needsClarification).toBe(false);
      expect(result.intent).not.toBe("unknown");
    }
  });

  it("recognizes Hindi and mixed-language requests with repeated whitespace", () => {
    for (const message of ["PDF   merge   कर   दो", "Image   ka   size   kam   karo"]) {
      const result = understandIntent(message);
      expect(result.needsClarification).toBe(false);
      expect(result.intent).not.toBe("unknown");
    }
  });

  it("keeps normalized multi-tool requests ambiguous", () => {
    const result = understandIntent("Compress   image   and   merge   PDF");
    expect(result.intent).toBe("unknown");
    expect(result.suggestedTool).toBe(null);
    expect(result.needsClarification).toBe(true);
  });
});

describe("VF-01.7 pure Hindi Image Resizer voice phrase regression", () => {
  it("routes the exact pure Hindi tool name spoken in mobile preview", () => {
    const result = understandIntent("इमेज रीसाइजर");
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });

  it("routes the pure Hindi Image Resizer open command spoken in mobile preview", () => {
    const result = understandIntent("इमेज रीसाइजर खोलो");
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });
});

describe("VF-01.7 spoken homepage tool-opening phrase regression", () => {
  it("routes the exact spoken Hinglish Image Resizer command shown in mobile preview", () => {
    const result = understandIntent("image resizer kholo");
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });

  it("routes the spoken mixed-script Image Resizer command shown in mobile preview", () => {
    const result = understandIntent("Image Resizer खोलो");
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });
});

describe("VF-01.8 Hinglish routing mobile failure regression", () => {
  it("routes photographed Hinglish image compression phrase", () => {
    const result = understandIntent("फोटो compress करो");
    expect(result.intent).toBe("image-compress");
    expect(result.suggestedTool).toBe("Image Compressor");
    expect(result.needsClarification).toBe(false);
  });
  it("routes photographed Hinglish image resize phrase", () => {
    const result = understandIntent("image ko resize kar do");
    expect(result.intent).toBe("image-resize");
    expect(result.suggestedTool).toBe("Image Resizer");
    expect(result.needsClarification).toBe(false);
  });
  it("routes photographed Hinglish PDF merge phrase", () => {
    const result = understandIntent("PDF जोड़ दो");
    expect(result.intent).toBe("pdf-merge");
    expect(result.suggestedTool).toBe("PDF Merger");
    expect(result.needsClarification).toBe(false);
  });
});


describe("VF-01.7 full spoken Hindi/Hinglish command acceptance matrix", () => {
  it("routes common Image Compressor voice transcription variants", () => {
    for (const phrase of [
      "इमेज कंप्रेसर खोलो",
      "इमेज कंप्रेसर खोल दो",
      "image compressor kholo",
      "image compressor khol do",
      "image compress kar do",
      "photo ko compress kar do",
      "फोटो को compress कर दो",
      "फोटो का size कम कर दो",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("image-compress");
      expect(result.suggestedTool, phrase).toBe("Image Compressor");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("routes common Image Resizer voice transcription variants", () => {
    for (const phrase of [
      "इमेज रीसाइजर खोलो",
      "इमेज रिसाइजर खोल दो",
      "इमेज रिजाइजर खोलो",
      "image resizer kholo",
      "image resizer khol do",
      "image ko resize kar do",
      "फोटो resize कर दो",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("image-resize");
      expect(result.suggestedTool, phrase).toBe("Image Resizer");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("routes common Hindi/Hinglish PDF Merger voice transcription variants", () => {
    for (const phrase of [
      "पीडीएफ मर्जर खोलो",
      "pdf merger kholo",
      "pdf merge kar do",
      "दो pdf जोड़ दो",
      "दो पीडीएफ मिला दो",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("pdf-merge");
      expect(result.suggestedTool, phrase).toBe("PDF Merger");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });
});


describe("VF-01.7 Hindi Unit Converter orthographic voice variants", () => {
  it("routes the exact Android kilometer-to-mile command through a deterministic alias", () => {
    for (const phrase of ["किलोमीटर को मील में बदलो", "किलोमीटर से मील में बदलो", "किलोमीटर को माइल में बदलो", "किमी को मील में बदलो"]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("unit-convert");
      expect(result.suggestedTool, phrase).toBe("Unit Converter");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("routes यूनिट and युनिट spelling variants without changing unrelated Hindi words", () => {
    for (const phrase of [
      "यूनिट कन्वर्टर खोलो",
      "युनिट कन्वर्टर खोलो",
      "यूनिट कनवर्टर खोलो",
      "युनिट कनवर्टर खोलो",
      "यूनिट कन्वर्टर खोल दो",
      "युनिट कन्वर्टर खोल दो",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("unit-convert");
      expect(result.suggestedTool, phrase).toBe("Unit Converter");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("does not route unrelated Hindi words merely because they contain युनिट-like text", () => {
    for (const phrase of ["युवती से बात करो", "यूनानी भाषा के बारे में बताओ"]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("unknown");
      expect(result.suggestedTool, phrase).toBe(null);
      expect(result.needsClarification, phrase).toBe(true);
    }
  });
});


describe("VF-01.7 English tool-opening action phrase test-first matrix", () => {
  it("routes common English action prefixes to the exact tool", () => {
    for (const phrase of [
      "open image compressor",
      "Open Image Compressor",
      "please open image compressor",
      "Please open Image Compressor",
      "launch image compressor",
      "start image compressor",
      "open the image compressor tool",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("image-compress");
      expect(result.suggestedTool, phrase).toBe("Image Compressor");
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("routes action prefixes for other exact tool names without changing the target", () => {
    const cases = [
      ["open image converter", "image-convert", "Image Converter"],
      ["start the Image Converter tool", "image-convert", "Image Converter"],
      ["please open image resizer", "image-resize", "Image Resizer"],
      ["launch pdf merger", "pdf-merge", "PDF Merger"],
      ["open pdf splitter", "pdf-split", "PDF Splitter"],
      ["please launch the PDF Merger", "pdf-merge", "PDF Merger"],
      ["start qr code generator", "qr-generate", "QR Code Generator"],
      ["open password generator", "password-generate", "Password Generator"],
      ["please open unit converter", "unit-convert", "Unit Converter"],
      ["launch text utilities", "text-utilities", "Text Utilities"],
      ["start file analysis", "file-analysis", "File Analysis"],
    ] as const;

    for (const [phrase, intent, tool] of cases) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe(intent);
      expect(result.suggestedTool, phrase).toBe(tool);
      expect(result.needsClarification, phrase).toBe(false);
    }
  });

  it("keeps unrelated or incomplete English action phrases from false-routing", () => {
    for (const phrase of [
      "please open",
      "launch the tool",
      "start compressor",
      "open image compression article",
      "please launch a photo discussion",
    ]) {
      const result = understandIntent(phrase);
      expect(result.intent, phrase).toBe("unknown");
      expect(result.suggestedTool, phrase).toBe(null);
      expect(result.needsClarification, phrase).toBe(true);
    }
  });

  it("asks for clarification when an action phrase names multiple tools", () => {
    const result = understandIntent("open image compressor and PDF merger");
    expect(result.intent).toBe("unknown");
    expect(result.suggestedTool).toBe(null);
    expect(result.needsClarification).toBe(true);
  });
});


describe("VF-01.7 Android copied raw kilometer-to-mile spelling", () => {
  it("recognizes the exact copied Android phrase using मिल", () => {
    const result = understandIntent("किलोमीटर को मिल में बदलो");
    expect(result.intent).toBe("unit-convert");
    expect(result.suggestedTool).toBe("Unit Converter");
    expect(result.needsClarification).toBe(false);
  });
});
