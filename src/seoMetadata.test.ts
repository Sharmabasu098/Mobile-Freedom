import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexHtmlPath = fileURLToPath(new URL("../index.html", import.meta.url));
const indexHtml = readFileSync(indexHtmlPath, "utf8");

describe("homepage SEO metadata", () => {
  it("includes the exact Google Search Console verification token inside the document head", () => {
    const headMatch = indexHtml.match(/<head\\b[^>]*>([\\s\\S]*?)<\\/head>/i);

    expect(headMatch, "index.html must contain a document head").not.toBeNull();
    expect(headMatch?.[1]).toMatch(
      /<meta\\b(?=[^>]*\\bname=["']google-site-verification["'])(?=[^>]*\\bcontent=["']Lae4iLwLLdjKouc4lvr82H9uTerikahQPpOrc2Kp4o0["'])[^>]*\\/?\\s*>/i,
    );
  });
});
