import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexHtml = readFileSync(
  fileURLToPath(new URL("../index.html", import.meta.url)),
  "utf8",
);

describe("homepage SEO metadata", () => {
  it("includes the Google Search Console verification tag in the document head", () => {
    expect(indexHtml).toContain(
      '<meta name="google-site-verification" content="Lae4iLwLLdjKouc4lvr82H9uTerikahQPpOrc2Kp4o0" />',
    );
    expect(indexHtml.indexOf('name="google-site-verification"')).toBeLessThan(
      indexHtml.indexOf("</head>"),
    );
  });
});
