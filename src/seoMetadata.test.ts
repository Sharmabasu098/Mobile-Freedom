import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexHtmlPath = fileURLToPath(new URL("../index.html", import.meta.url));
const indexHtml = readFileSync(indexHtmlPath, "utf8");

describe("homepage SEO metadata", () => {
  it("includes the exact Google Search Console verification token inside the document head", () => {
    const headStart = indexHtml.indexOf("<head");
    const headEnd = indexHtml.indexOf("</head>");
    expect(headStart, "index.html must contain a document head").toBeGreaterThanOrEqual(0);
    expect(headEnd, "document head must have a closing tag").toBeGreaterThan(headStart);

    const headHtml = indexHtml.slice(headStart, headEnd);
    const metaTags = headHtml.split("<meta").slice(1);

    const verificationMeta = metaTags.find((tag) => {
      const tagEnd = tag.indexOf(">");
      if (tagEnd < 0) return false;

      const metaTag = tag.slice(0, tagEnd + 1);
      return (
        metaTag.includes('name="google-site-verification"') &&
        metaTag.includes('content="Lae4iLwLLdjKouc4lvr82H9uTerikahQPpOrc2Kp4o0"')
      );
    });

    expect(
      verificationMeta,
      "Google verification meta tag with the exact name and content must exist inside document head",
    ).toBeDefined();
  });
});
