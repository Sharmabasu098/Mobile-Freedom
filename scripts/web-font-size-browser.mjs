import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const expectedValues = ["normal", "large", "largest"];
const browser = await chromium.launch({ headless: true });
const results = [];

function record(name, status, error = "") {
  results.push({ name, status, error });
  console.log(`${status} ${name}${error ? `: ${error}` : ""}`);
}

async function withFreshPage(test) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await test(page);
  } finally {
    await page.close();
  }
}

async function requireFontControl(page) {
  const toggle = page.locator("#settings-toggle");
  assert.equal(await toggle.count(), 1, "Header Settings toggle must exist exactly once");
  if (!(await toggle.getAttribute("aria-expanded") === "true")) await toggle.click();
  const settings = page.locator("#settings-controls");
  const control = page.locator("#font-size");
  assert.equal(await settings.count(), 1, "Header Settings panel #settings-controls must exist exactly once");
  assert.equal(await settings.evaluate(el => el.closest(".site-header") !== null), true, "Settings panel must be inside the header");
  assert.equal(await control.count(), 1, "Font Size control #font-size must exist exactly once");
  return control;
}

try {
  // Each check gets its own page and executes regardless of the outcome of other checks.
  await (async () => {
    const name = "FONT-SIZE-01 Settings exposes Normal/Large/Largest";
    try {
      await withFreshPage(async page => {
        const control = await requireFontControl(page);
        assert.deepEqual(
          await control.locator("option").evaluateAll(options => options.map(option => option.value)),
          expectedValues,
          "Font Size options must be Normal, Large and Largest in that order",
        );
      });
      record(name, "PASS");
    } catch (error) { record(name, "FAIL", error.message); }
  })();

  await (async () => {
    const name = "FONT-SIZE-02 selection changes actual rendered text size";
    try {
      await withFreshPage(async page => {
        const control = await requireFontControl(page);
        const sizes = [];
        for (const value of expectedValues) {
          await control.selectOption(value);
          await page.waitForTimeout(50);
          sizes.push(await page.locator("#hero-title").evaluate(el => parseFloat(getComputedStyle(el).fontSize)));
        }
        assert.ok(
          sizes.every(Number.isFinite) && sizes[0] < sizes[1] && sizes[1] < sizes[2],
          `computed #hero-title sizes must increase Normal < Large < Largest; received ${sizes.join(" -> ")}px`,
        );
      });
      record(name, "PASS");
    } catch (error) { record(name, "FAIL", error.message); }
  })();

  await (async () => {
    const name = "FONT-SIZE-03 selected size persists after reload";
    try {
      await withFreshPage(async page => {
        const control = await requireFontControl(page);
        await control.selectOption("largest");
        await page.reload({ waitUntil: "networkidle" });
        const reloadedControl = await requireFontControl(page);
        assert.equal(await reloadedControl.inputValue(), "largest", "Largest selection must remain selected after reload");
        assert.equal(await page.locator("html").getAttribute("data-font-size"), "largest", "Largest must be applied after reload");
      });
      record(name, "PASS");
    } catch (error) { record(name, "FAIL", error.message); }
  })();

  await (async () => {
    const name = "FONT-SIZE-04 invalid saved value safely falls back to Normal";
    try {
      await withFreshPage(async page => {
        await page.evaluate(() => localStorage.setItem("mobile-freedom-font-size", "invalid-value"));
        await page.reload({ waitUntil: "networkidle" });
        const control = await requireFontControl(page);
        assert.equal(await control.inputValue(), "normal", "Invalid saved preference must select Normal");
        assert.equal(await page.locator("html").getAttribute("data-font-size"), "normal", "Invalid saved preference must apply Normal");
      });
      record(name, "PASS");
    } catch (error) { record(name, "FAIL", error.message); }
  })();
} finally {
  await browser.close();
}

const passed = results.filter(result => result.status === "PASS").length;
const failed = results.filter(result => result.status === "FAIL").length;
console.log(`\nFont-size live checks: ${passed} PASS, ${failed} FAIL, ${results.length} total.`);
if (results.length !== 4 || failed > 0) process.exitCode = 1;
