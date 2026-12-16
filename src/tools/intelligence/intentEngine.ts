export type IntelligenceIntent =
  | "image-compress" | "image-convert" | "image-resize"
  | "pdf-merge" | "pdf-split" | "image-pdf-convert" | "qr-generate" | "password-generate"
  | "unit-convert" | "text-utilities" | "file-analysis"
  | "general-help" | "unknown";

export type IntentMatch = {
  intent: IntelligenceIntent;
  confidence: "high" | "medium" | "low";
  matchedTerms: string[];
  needsClarification: boolean;
  suggestedTool: string | null;
};

type IntentRule = { intent: IntelligenceIntent; tool: string; terms: string[] };

// Match only relatively specific phrases. Generic words such as "storage", "merge",
// "size", or "slow" intentionally do not trigger a tool on their own.
const intentRules: IntentRule[] = [
  { intent: "image-compress", tool: "Image Compressor", terms: ["compress image", "image compression", "photo compress", "फोटो compress", "फोटो का size कम", "फोटो छोटी", "इमेज छोटी", "छवि छोटी", "image size कम", "image ka size kam", "इमेज कंप्रेसर खोलो", "इमेज कंप्रेसर खोल दो", "मुझे इमेज कंप्रेसर चाहिए", "image compress kar do", "photo ko compress kar do", "फोटो को compress कर दो"] },
  { intent: "image-convert", tool: "Image Converter", terms: ["convert image", "image format", "jpg to png", "png to jpg", "फोटो format", "इमेज convert", "फोटो का format बदल"] },
  { intent: "image-resize", tool: "Image Resizer", terms: ["resize image", "resize photo", "resize this photo", "image ko resize", "image ko resize kar", "image resize kar do", "image resize karo", "photo ko resize", "photo resize kar do", "image dimensions", "photo resize", "फोटो resize", "फोटो का आकार बदल", "इमेज resize", "फोटो का size बदल", "image ko chhota", "image ko chota", "photo ko chhota", "photo ko chota", "इस फोटो को छोटा करना है", "इमेज रीसाइजर", "मुझे इमेज रीसाइजर चाहिए", "इमेज रीसाइजर खोलो", "इमेज रिसाइजर", "मुझे इमेज रिसाइजर चाहिए", "इमेज रिसाइजर खोलो", "इमेज रिसाइज़र", "इमेज रिसाइज़र खोलो", "इमेज रिजाइजर खोलो", "इमेज रिजाइज़र खोलो", "मुझे इमेज रिजाइजर चाहिए", "image resizer kholo", "image resizer khol do", "image resizer खोलो", "image resizer खोल दो"] },
  { intent: "pdf-merge", tool: "PDF Merger", terms: ["merge pdf", "combine pdf", "join pdf", "pdf merge", "pdf merge कर", "pdf merge kar", "pdf ek saath", "pdf ek sath", "pdf एक साथ", "pdf जोड़", "pdf जोड़", "pdf मिलाकर", "pdf मिला दो", "पीडीएफ मिला दो", "दो pdf मिला दो", "दो पीडीएफ मिला दो", "दो pdf जोड़", "दो pdf मिला", "दो pdf files जोड़", "दो pdf file जोड़", "do pdf combine", "do pdf files jod"] },
  { intent: "image-pdf-convert", tool: "Image ↔ PDF Converter", terms: ["image to pdf", "images to pdf", "jpg to pdf", "png to pdf", "webp to pdf", "pdf to image", "pdf to jpg", "pdf to png", "screenshot to pdf", "इमेज से पीडीएफ", "फोटो से पीडीएफ", "फोटो को पीडीएफ में बदल", "इमेज को पीडीएफ में बदल", "पीडीएफ को इमेज में बदल", "पीडीएफ से फोटो", "स्क्रीनशॉट से पीडीएफ", "image ko pdf", "photo ko pdf", "pdf ko image", "pdf se photo"] },\n  { intent: "pdf-split", tool: "PDF Splitter", terms: ["split pdf", "separate pdf", "pdf अलग", "pdf के पेज अलग", "pdf पेज अलग", "pdf के पेज अलग करो", "pdf पेज अलग करो", "pdf बांट", "pdf बाँट", "pdf split", "pdf splitter खोलो", "pdf splitter खोल दो"] },
  { intent: "qr-generate", tool: "QR Code Generator", terms: ["qr code", "क्यूआर कोड", "qr बनाना", "qr generate", "qr code बना"] },
  { intent: "password-generate", tool: "Password Generator", terms: ["generate password", "strong password", "password बनाना", "पासवर्ड बनाना", "पासवर्ड बनाओ", "मजबूत पासवर्ड", "पासवर्ड मजबूत बनाओ", "पासवर्ड तैयार करो", "पासवर्ड बना दो", "पासवर्ड generate"] },
  { intent: "unit-convert", tool: "Unit Converter", terms: ["convert units", "unit converter", "unit converter kholo", "unit converter khol do", "unit converter open karo", "units convert", "convert units please", "measure convert", "maap badlo", "maap ko badlo", "kilometer se mile", "मीटर से फीट", "मीटर को फीट में बदल", "किलोमीटर से मील", "किलोमीटर को मील में बदल", "किमी को मील में बदल", "किलोमीटर को माइल में बदल", "kg to", "cm to", "inch to", "यूनिट कन्वर्टर", "यूनिट कन्वर्टर खोलो", "यूनिट कन्वर्टर खोल दो", "यूनिट कन्वर्टर खोलें", "यूनिट कनवर्टर", "यूनिट कनवर्टर खोलो", "यूनिट कनवर्टर खोल दो", "इकाई कन्वर्टर", "इकाई कन्वर्टर खोलो", "माप बदलने वाला टूल", "माप बदलने वाला टूल खोलो", "माप की इकाई बदलो"] },
  { intent: "text-utilities", tool: "Text Utilities", terms: ["word count", "character count", "uppercase", "lowercase", "text format", "शब्द गिनना", "अक्षर गिनना", "text बदलना"] },
  { intent: "file-analysis", tool: "File Analysis", terms: ["storage कम है", "storage कम हो गई", "space कम है", "disk space कम", "file analysis", "large files", "duplicate files", "duplicate photos", "फाइल बड़ी", "जगह खाली करना", "स्टोरेज कम", "फोन की storage", "फोन में जगह कम", "phone storage full", "storage full", "phone memory full", "phone me storage kam", "mere phone me storage kam", "phone mein storage kam", "mere phone mein storage kam", "storage kam hai", "storage kam ho gaya", "storage kam ho gayi"] },
];

function normalizeIntentInput(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLocaleLowerCase()
    .replace(/[.!?।॥,，。！？]+$/u, "")
    .replace(/\s+/g, " ");
}

function normalizeToolVocabulary(text: string): string {
  return text
    // Hindi speech engines may segment or shorten the spoken PDF acronym.
    // Normalize only complete acronym spellings, not arbitrary Hindi words.
    .replace(/पी\s*डी\s*एफ/gu, "pdf")
    .replace(/पी\s*एफ/gu, "pdf")
    .replace(/(?:कंप्रेशर|कम्प्रेशर|कम्प्रेसर)/gu, "कंप्रेसर")
    .replace(/(?:जेनरेटर|जेनेरेटर)/gu, "जनरेटर")
    .replace(/कनवर्टर/gu, "कन्वर्टर")
    // Speech transcription variants for common unit names.
    .replace(/युनिट(?=\s+कन्वर्टर)/gu, "यूनिट")
    .replace(/\bकिमी\b/gu, "किलोमीटर")
    // Android Hindi transcription may write "मिल" for the distance unit "मील".
    // Restrict correction to the explicit kilometer-to-mil conversion phrase.
    .replace(/किलोमीटर\s+को\s+मिल(?=\s+में\s+बदल)/gu, "किलोमीटर को मील")
    .replace(/माइल/gu, "मील");
}
function resolveToolCommandAlias(text: string): IntelligenceIntent | undefined {
  const candidates = new Set([text]);
  const withoutPolitePrefix = text.replace(/^(?:कृपया\s+|मुझे\s+|जरा\s+|ज़रा\s+|please\s+|can you\s+)/u, "").trim();
  candidates.add(withoutPolitePrefix);

  for (const candidate of [...candidates]) {
    const withoutOpenRequest = candidate
      .replace(/\s+(?:खोलो|खोलें|खोलिए|खोलना है|खोल दो|खोल दीजिए|open|open it|please open)$/u, "")
      .trim();
    candidates.add(withoutOpenRequest);
  }

  for (const candidate of candidates) {
    const match = toolCommandAliases[candidate];
    if (match) return match;
  }
  return undefined;
}

const toolCommandAliases: Record<string, IntelligenceIntent> = {
  "image-compress": "image-compress", "image compressor": "image-compress", "image compressor kholo": "image-compress", "image compressor khol do": "image-compress", "इमेज कंप्रेसर": "image-compress", "इमेज कंप्रेसर खोलो": "image-compress", "इमेज कंप्रेसर खोल दो": "image-compress",
  "image-convert": "image-convert", "image converter": "image-convert", "इमेज कन्वर्टर": "image-convert",
  "image-resize": "image-resize", "image resizer": "image-resize", "इमेज रिसाइजर": "image-resize", "इमेज रीसाइजर": "image-resize", "इमेज रिसाइज़र": "image-resize", "इमेज रिजाइजर": "image-resize", "इमेज रिजाइज़र": "image-resize",
  "pdf-merge": "pdf-merge", "pdf merger": "pdf-merge", "pdf merger kholo": "pdf-merge", "पीडीएफ मर्जर खोलो": "pdf-merge", "pdf merge": "pdf-merge", "pdf मर्जर": "pdf-merge", "पीडीएफ मर्जर": "pdf-merge",
  "pdf-split": "pdf-split", "pdf splitter": "pdf-split",\n  "image-pdf-convert": "image-pdf-convert", "image pdf converter": "image-pdf-convert", "image to pdf": "image-pdf-convert", "pdf to image": "image-pdf-convert", "इमेज पीडीएफ कन्वर्टर": "image-pdf-convert", "फोटो से पीडीएफ": "image-pdf-convert", "पीडीएफ से इमेज": "image-pdf-convert", "स्क्रीनशॉट से पीडीएफ": "image-pdf-convert", "pdf स्प्लिटर": "pdf-split", "pdf splitter खोलो": "pdf-split",
  "qr-generate": "qr-generate", "qr code generator": "qr-generate", "qr कोड जनरेटर": "qr-generate",
  "password-generate": "password-generate", "password generator": "password-generate", "पासवर्ड जनरेटर": "password-generate",
  "unit-convert": "unit-convert", "unit converter": "unit-convert", "किलोमीटर को मील में बदलो": "unit-convert", "किलोमीटर से मील में बदलो": "unit-convert", "किलोमीटर को माइल में बदलो": "unit-convert", "किमी को मील में बदलो": "unit-convert", "unit converter kholo": "unit-convert", "unit converter khol do": "unit-convert", "unit converter open karo": "unit-convert", "यूनिट कन्वर्टर": "unit-convert", "यूनिट कन्वर्टर चाहिए": "unit-convert", "यूनिट कन्वर्टर खोलो": "unit-convert", "यूनिट कन्वर्टर खोल दो": "unit-convert", "यूनिट कन्वर्टर खोलें": "unit-convert", "यूनिट कनवर्टर": "unit-convert", "यूनिट कनवर्टर खोलो": "unit-convert", "यूनिट कनवर्टर खोल दो": "unit-convert", "माप बदलने वाला टूल": "unit-convert", "माप बदलने वाला टूल खोलो": "unit-convert", "इकाई कन्वर्टर": "unit-convert", "इकाई कन्वर्टर खोलो": "unit-convert",
  "text-utilities": "text-utilities", "text utilities": "text-utilities", "टेक्स्ट टूल्स": "text-utilities",
  "file-analysis": "file-analysis", "file analysis": "file-analysis", "फाइल विश्लेषण": "file-analysis",
};

function resolveEnglishActionPhrase(text: string): IntelligenceIntent[] | undefined {
  const prefix = /^(?:(?:please\s+)?(?:open|launch|start)\s+(?:the\s+)?)/u;
  const match = text.match(prefix);
  if (!match) return undefined;

  const remainder = text.slice(match[0].length).trim().replace(/\s+tool$/u, "").trim();
  const tokens = remainder.split(/[^a-z0-9]+/u).filter(Boolean);
  const matchedIntents = new Set<IntelligenceIntent>();
  const coveredTokenIndexes = new Set<number>();

  for (const [alias, intent] of Object.entries(toolCommandAliases)) {
    if (!/^[a-z0-9][a-z0-9 -]*$/u.test(alias)) continue;
    const aliasTokens = alias.split(/[^a-z0-9]+/u).filter(Boolean);
    if (aliasTokens.length === 0) continue;
    for (let start = 0; start <= tokens.length - aliasTokens.length; start += 1) {
      const matchesAlias = aliasTokens.every((token, offset) => tokens[start + offset] === token);
      if (!matchesAlias) continue;
      matchedIntents.add(intent);
      for (let offset = 0; offset < aliasTokens.length; offset += 1) {
        coveredTokenIndexes.add(start + offset);
      }
    }
  }

  // Do not let a tool-name substring route arbitrary requests such as
  // "open image compression article". Only recognized tool names and
  // conjunctions between multiple named tools are accepted.
  const hasUnexpectedToken = tokens.some((token, index) => !coveredTokenIndexes.has(index) && token !== "and");
  if (hasUnexpectedToken) return [];
  return [...matchedIntents];
}
export function understandIntent(input: string): IntentMatch {
  const text = normalizeToolVocabulary(normalizeIntentInput(input));
  if (!text) return { intent: "unknown", confidence: "low", matchedTerms: [], needsClarification: true, suggestedTool: null };

  const englishActionIntents = resolveEnglishActionPhrase(text);
  if (englishActionIntents) {
    if (englishActionIntents.length !== 1) {
      return {
        intent: "unknown",
        confidence: "low",
        matchedTerms: englishActionIntents,
        needsClarification: true,
        suggestedTool: null,
      };
    }
    const actionIntent = englishActionIntents[0];
    const actionRule = intentRules.find(item => item.intent === actionIntent)!;
    return {
      intent: actionIntent,
      confidence: "high",
      matchedTerms: [text],
      needsClarification: false,
      suggestedTool: actionRule.tool,
    };
  }

  const aliasIntent = resolveToolCommandAlias(text);
  if (aliasIntent) {
    const rule = intentRules.find(item => item.intent === aliasIntent)!;
    return { intent: aliasIntent, confidence: "high", matchedTerms: [text], needsClarification: false, suggestedTool: rule.tool };
  }

  const matches = intentRules
    .map(rule => ({ rule, terms: rule.terms.filter(term => text.includes(term.toLocaleLowerCase())) }))
    .filter(item => item.terms.length > 0);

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
