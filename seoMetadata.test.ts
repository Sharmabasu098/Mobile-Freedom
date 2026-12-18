import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexHtml = readFileSync(
  fileURLToPath(new URL("../index.html", import.meta.url)),
  "utf8",
);

describe("homepage SEO metadata", () => {
  it("includes the Google Search Console verification tag in the document head", () => {
    const headMatch = indexHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);

    expect(headMatch).not.toBeNull();
    expect(headMatch?.[1]).toMatch(
      /<meta\s+name="google-site-verification"\s+content="Lae4iLwLLdjKouc4lvr82H9uTerikahQPpOrc2Kp4o0"\s*\/?\s*>/i,
    );
  });
});
