import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const canonicalOrigin = "https://mobile-freedom-rp02.pages.dev";
const robotsPath = resolve("dist/robots.txt");
const sitemapPath = resolve("dist/sitemap.xml");

for (const path of [robotsPath, sitemapPath]) {
  assert.equal(statSync(path).isFile(), true, `Missing build output: ${path}`);
}

const robots = readFileSync(robotsPath, "utf8");
const sitemap = readFileSync(sitemapPath, "utf8");

assert.match(robots, /^User-agent: \*\s*$/m);
assert.match(robots, /^Allow: \/\s*$/m);
assert.match(robots, new RegExp(`^Sitemap: ${canonicalOrigin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\/sitemap\\.xml$`, "m"));

assert.match(sitemap, /<urlset\b[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
assert.match(sitemap, new RegExp(`<loc>${canonicalOrigin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\/?<\\/loc>`));
assert.doesNotMatch(sitemap, /pages\.dev\/(?!<)/);
assert.doesNotMatch(sitemap, /github\.io/);

console.log("SEO build output verified: robots.txt and sitemap.xml are present and use the canonical production URL.");
