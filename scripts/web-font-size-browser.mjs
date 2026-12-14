import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const values = ["normal", "large", "largest"];
const browser = await chromium.launch({ headless: true });
const results = [];

function record(name, status, error) {
  results.push({ name, status, error });
  console.log(`${status} ${name}${error ? `: ${error}` : ""}`);
}

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(baseURL, { waitUntil: "networkidle" });

  const settings = page.locator("#settings-controls");
  const control = page.locator("#font-size");
  try {
    assert.equal(await settings.count(), 1, "Settings container #settings-controls must exist");
    assert.equal(await control.count(), 1, "Real font-size control #font-size must exist");
    assert.deepEqual(await control.locator("option").evaluateAll(options => options.map(option => option.value)), values);
    record("FONT-SIZE-01 Settings exposes Normal/Large/Largest", "PASS");
  } catch (error) {
    record("FONT-SIZE-01 Settings exposes Normal/Large/Largest", "FAIL", error.message);
  }

  if (await control.count() === 1) {
    try {
      const sizes = [];
      for (const value of values) {
        await control.selectOption(value);
        sizes.push(await page.locator("html").evaluate(el => parseFloat(getComputedStyle(el).fontSize)));
      }
      assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2], `computed sizes must increase: ${sizes.join(" -> ")}`);
      record("FONT-SIZE-02 selection changes actual rendered font size", "PASS");
    } catch (error) {
      record("FONT-SIZE-02 selection changes actual rendered font size", "FAIL", error.message);
    }
    try {
      await control.selectOption("largest");
      await page.reload({ waitUntil: "networkidle" });
      assert.equal(await page.locator("#font-size").inputValue(), "largest");
      assert.equal(await page.locator("html").getAttribute("data-font-size"), "largest");
      record("FONT-SIZE-03 selected size persists after reload", "PASS");
    } catch (error) {
      record("FONT-SIZE-03 selected size persists after reload", "FAIL", error.message);
    }
    try {
      await page.evaluate(() => localStorage.setItem("mobile-freedom-font-size", "invalid-value"));
      await page.reload({ waitUntil: "networkidle" });
      assert.equal(await page.locator("#font-size").inputValue(), "normal");
      assert.equal(await page.locator("html").getAttribute("data-font-size"), "normal");
      record("FONT-SIZE-04 invalid saved value safely falls back to Normal", "PASS");
    } catch (error) {
      record("FONT-SIZE-04 invalid saved value safely falls back to Normal", "FAIL", error.message);
    }
  } else {
    for (const id of ["02", "03", "04"]) record(`FONT-SIZE-${id} dependent behavior`, "NOT EVALUATED", "Required font-size control is absent.");
  }
  await page.close();
} finally {
  await browser.close();
}
const failures = results.filter(result => result.status === "FAIL");
console.log(`\nFont-size live checks: ${results.filter(x => x.status === "PASS").length} passed, ${failures.length} failed.`);
if (failures.length) process.exitCode = 1;
