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
    const metaStart = headHtml.indexOf("<meta");
    expect(metaStart, "document head must contain a meta tag").toBeGreaterThanOrEqual(0);

    const metaEnd = headHtml.indexOf(">", metaStart);
    expect(metaEnd, "verification meta tag must be closed").toBeGreaterThan(metaStart);

    const metaTag = headHtml.slice(metaStart, metaEnd + 1);
    expect(metaTag).toContain('name="google-site-verification"');
    expect(metaTag).toContain('content="Lae4iLwLLdjKouc4lvr82H9uTerikahQPpOrc2Kp4o0"');
  });
});
