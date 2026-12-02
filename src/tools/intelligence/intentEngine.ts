export type IntelligenceIntent =
  | "image-compress" | "image-convert" | "image-resize"
  | "pdf-merge" | "pdf-split" | "qr-generate" | "password-generate"
  | "unit-convert" | "text-utilities" | "file-analysis"
  | "category-image" | "category-document" | "category-utility" | "general-help" | "unknown";

export type IntentMatch = {
  intent: IntelligenceIntent;
  confidence: "high" | "medium" | "low";
  matchedTerms: string[];
  needsClarification: boolean;
  suggestedTool: string | null;
};

type IntentRule = { intent: IntelligenceIntent; tool: string; terms: string[] };

const categoryRules: Array<{ intent: IntelligenceIntent; terms: string[] }> = [
  { intent: "category-image", terms: ["image tools", "image tool", "image wale tools", "images category", "इमेज टूल्स", "इमेज वाले टूल", "तस्वीर वाले टूल", "फोटो टूल्स"] },
  { intent: "category-document", terms: ["pdf & documents", "pdf and documents", "pdf documents", "document tools", "documents category", "pdf wale tools", "pdf और दस्तावेज़", "pdf और दस्तावेज", "पीडीएफ और दस्तावेज़", "पीडीएफ और दस्तावेज", "पीडीएफ वाले टूल्स", "दस्तावेज़ वाले टूल", "दस्तावेज वाले टूल"] },
  { intent: "category-utility", terms: ["everyday utilities", "everyday utility", "everyday utility tools", "daily use tools", "utility tools", "utilities category", "रोज़मर्रा के टूल्स", "रोजमर्रा के टूल्स", "दैनिक उपयोग के टूल", "रोज़ के उपयोग के टूल"] },
];

// Match only relatively specific phrases. Generic words such as "storage", "merge",
// "size", or "slow" intentionally do not trigger a tool on their own.
const intentRules: IntentRule[] = [
  { intent: "image-compress", tool: "Image Compressor", terms: ["compress image", "image compression", "photo compress", "फोटो compress", "फोटो का size कम", "फोटो छोटी", "इमेज छोटी", "छवि छोटी", "image size कम", "image ka size kam"] },
  { intent: "image-convert", tool: "Image Converter", terms: ["convert image", "image format", "jpg to png", "png to jpg", "फोटो format", "इमेज convert", "फोटो का format बदल"] },
  { intent: "image-resize", tool: "Image Resizer", terms: ["resize image", "resize photo", "resize this photo", "image ko resize", "image ko resize kar", "image resize kar do", "image resize karo", "photo ko resize", "photo resize kar do", "image dimensions", "photo resize", "फोटो resize", "फोटो का आकार बदल", "इमेज resize", "फोटो का size बदल", "image ko chhota", "image ko chota", "photo ko chhota", "photo ko chota"] },
  { intent: "pdf-merge", tool: "PDF Merger", terms: ["merge pdf", "combine pdf", "join pdf", "pdf merge", "pdf merge कर", "pdf merge kar", "pdf ek saath", "pdf ek sath", "pdf एक साथ", "pdf जोड़", "pdf जोड़", "pdf मिलाकर", "दो pdf जोड़", "दो pdf मिला", "दो pdf files जोड़", "दो pdf file जोड़", "do pdf combine", "do pdf files jod"] },
  { intent: "pdf-split", tool: "PDF Splitter", terms: ["split pdf", "separate pdf", "pdf अलग", "pdf के पेज अलग", "pdf बांट", "pdf बाँट", "pdf split"] },
  { intent: "qr-generate", tool: "QR Code Generator", terms: ["qr code", "क्यूआर कोड", "qr बनाना", "qr generate", "qr code बना"] },
  { intent: "password-generate", tool: "Password Generator", terms: ["generate password", "strong password", "password बनाना", "पासवर्ड बनाना", "पासवर्ड generate"] },
  { intent: "unit-convert", tool: "Unit Converter", terms: ["convert units", "unit converter", "किलोमीटर से मील", "मीटर से फीट", "kg to", "cm to", "inch to", "units convert"] },
  { intent: "text-utilities", tool: "Text Utilities", terms: ["word count", "character count", "uppercase", "lowercase", "text format", "शब्द गिनना", "अक्षर गिनना", "text बदलना"] },
  { intent: "file-analysis", tool: "File Analysis", terms: ["storage कम है", "storage कम हो गई", "space कम है", "disk space कम", "file analysis", "large files", "duplicate files", "duplicate photos", "फाइल बड़ी", "जगह खाली करना", "स्टोरेज कम", "फोन की storage", "फोन में जगह कम", "phone storage full", "storage full", "phone memory full", "phone me storage kam", "mere phone me storage kam", "phone mein storage kam", "mere phone mein storage kam", "storage kam hai", "storage kam ho gaya", "storage kam ho gayi"] },
];

function normalizeIntentInput(input: string): string {
  return input.normalize("NFC").trim().toLocaleLowerCase().replace(/[।.!?]+$/u, "").replace(/\s+/g, " ");
}

const toolCommandAliases: Record<string, IntelligenceIntent> = {
  "image-compress": "image-compress", "image compressor": "image-compress", "इमेज कंप्रेसर": "image-compress", "इमेज कम्प्रेसर": "image-compress", "इमेज कंप्रेसर खोलो": "image-compress", "इमेज कंप्रेसर खोलें": "image-compress",
  "image-convert": "image-convert", "image converter": "image-convert",
  "image-resize": "image-resize", "image resizer": "image-resize",
  "pdf-merge": "pdf-merge", "pdf merger": "pdf-merge", "pdf merge": "pdf-merge",
  "pdf-split": "pdf-split", "pdf splitter": "pdf-split",
  "qr-generate": "qr-generate", "qr code generator": "qr-generate",
  "password-generate": "password-generate", "password generator": "password-generate",
  "unit-convert": "unit-convert", "unit converter": "unit-convert",
  "text-utilities": "text-utilities", "text utilities": "text-utilities",
  "file-analysis": "file-analysis", "file analysis": "file-analysis",
};

export function understandIntent(input: string): IntentMatch {
  const text = normalizeIntentInput(input);
  if (!text) return { intent: "unknown", confidence: "low", matchedTerms: [], needsClarification: true, suggestedTool: null };

  const aliasIntent = toolCommandAliases[text];
  if (aliasIntent) {
    const rule = intentRules.find(item => item.intent === aliasIntent)!;
    return { intent: aliasIntent, confidence: "high", matchedTerms: [text], needsClarification: false, suggestedTool: rule.tool };
  }

  const categoryMatches = categoryRules
    .map(rule => ({ rule, terms: rule.terms.filter(term => text.includes(term.toLocaleLowerCase())) }))
    .filter(item => item.terms.length > 0);
  const matches = intentRules
    .map(rule => ({ rule, terms: rule.terms.filter(term => text.includes(term.toLocaleLowerCase())) }))
    .filter(item => item.terms.length > 0);

  // Category requests must be unambiguous and must not be mixed with tool requests.
  if (categoryMatches.length > 1 || (categoryMatches.length > 0 && matches.length > 0)) {
    return {
      intent: "unknown", confidence: "low",
      matchedTerms: [...categoryMatches.flatMap(item => item.terms), ...matches.flatMap(item => item.terms)],
      needsClarification: true, suggestedTool: null,
    };
  }
  if (categoryMatches.length === 1) {
    const best = categoryMatches[0];
    return { intent: best.rule.intent, confidence: "high", matchedTerms: best.terms, needsClarification: false, suggestedTool: null };
  }

  // Multiple distinct tool matches are ambiguous: do not choose one automatically.
  if (matches.length > 1) {
    return {
      intent: "unknown",
      confidence: "low",
      matchedTerms: matches.flatMap(item => item.terms),
      needsClarification: true,
      suggestedTool: null,
    };
  }

  if (matches.length === 0) {
    const helpTerms = ["help", "मदद", "समस्या", "problem", "क्या कर", "कैसे कर"];
    const matched = helpTerms.filter(term => text.includes(term));
    return {
      intent: matched.length ? "general-help" : "unknown",
      confidence: "low",
      matchedTerms: matched,
      needsClarification: true,
      suggestedTool: null,
    };
  }

  const best = matches[0];
  return {
    intent: best.rule.intent,
    confidence: best.terms.some(term => term.length >= 10) ? "high" : "medium",
    matchedTerms: best.terms,
    needsClarification: false,
    suggestedTool: best.rule.tool,
  };
}


export type IntentContext = { previousIntent?: IntelligenceIntent };

/** Resolve short follow-ups only when a compatible previous intent is available. */
export function understandIntentWithContext(input: string, context?: IntentContext): IntentMatch {
  const direct = understandIntent(input);
  // Explicit new requests always override conversational context.
  if (direct.intent !== "unknown") return direct;

  const text = normalizeIntentInput(input);
  const previous = context?.previousIntent;
  const followUpPhrases = ["aur chhota karo", "aur chota karo", "thoda aur chhota", "thoda aur chota", "make it smaller", "smaller please"];
  const resizeFollowUp = followUpPhrases.some(phrase => text.includes(phrase))
    || /\b(?:aur|thoda)\s+(?:chhota|chota|smaller)\s+(?:kar|karo|kar do|please)\b/i.test(text)
    || /\b(?:make|do)\s+(?:it|this)\s+smaller\b/i.test(text);
  if (previous === "image-resize" && resizeFollowUp) {
    return { intent: "image-resize", confidence: "medium", matchedTerms: followUpPhrases.filter(phrase => text.includes(phrase)), needsClarification: false, suggestedTool: "Image Resizer" };
  }

  const compressFollowUpPhrases = ["thoda aur compress karo", "aur compress karo", "compress it more", "make it smaller file", "aur compress"];
  const compressFollowUp = compressFollowUpPhrases.some(phrase => text.includes(phrase));
  if (previous === "image-compress" && compressFollowUp) {
    return { intent: "image-compress", confidence: "medium", matchedTerms: compressFollowUpPhrases.filter(phrase => text.includes(phrase)), needsClarification: false, suggestedTool: "Image Compressor" };
  }

  return direct;
}
