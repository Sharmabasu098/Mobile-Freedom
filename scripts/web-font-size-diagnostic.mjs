import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const storageKey = "mobile-freedom-font-size";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const eventTrace = [];

  // Install observers before application scripts. Original storage behavior is preserved.
  await page.addInitScript(({ storageKey }) => {
    const trace = [];
    Object.defineProperty(window, "__fontSizeDiagnosticTrace", {
      value: trace,
      configurable: false,
      writable: false,
    });

    for (const eventName of ["input", "change"]) {
      window.addEventListener(eventName, event => {
        if (event.target instanceof HTMLSelectElement && event.target.id === "font-size") {
          trace.push({
            kind: "event",
            event: eventName,
            value: event.target.value,
            time: performance.now(),
          });
        }
      }, true);
    }

    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === storageKey) {
        trace.push({
          kind: "setItem:before",
          key,
          value: String(value),
          time: performance.now(),
        });
      }
      try {
        const result = originalSetItem.call(this, key, value);
        if (key === storageKey) {
          trace.push({
            kind: "setItem:success",
            key,
            value: String(value),
            time: performance.now(),
          });
        }
        return result;
      } catch (error) {
        if (key === storageKey) {
          trace.push({
            kind: "setItem:error",
            key,
            value: String(value),
            error: String(error),
            time: performance.now(),
          });
        }
        throw error;
      }
    };
  }, { storageKey });

  await page.goto(baseURL, { waitUntil: "networkidle" });
  const control = page.locator("#font-size");
  assert.equal(await control.count(), 1, "Font Size control must exist exactly once");

  await control.selectOption("largest");

  const immediatelyAfterSelection = await page.evaluate(key => ({
    selectValue: document.querySelector("#font-size")?.value ?? null,
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    events: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC immediately after selectOption:", JSON.stringify(immediatelyAfterSelection));

  const beforeReload = await page.evaluate(key => ({
    selectValue: document.querySelector("#font-size")?.value ?? null,
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    events: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC immediately before reload:", JSON.stringify(beforeReload));

  await page.reload({ waitUntil: "networkidle" });

  const afterReload = await page.evaluate(key => ({
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    selectValue: document.querySelector("#font-size")?.value ?? null,
    events: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC after reload:", JSON.stringify(afterReload));

  if (beforeReload.localStorageValue !== "largest") {
    console.log("DIAGNOSTIC RESULT: storage was not 'largest' before reload; inspect event trace and setItem outcome.");
  } else if (afterReload.localStorageValue === "largest" && afterReload.dataFontSize === "normal") {
    console.log("DIAGNOSTIC RESULT: storage persisted, but app initialization did not apply the saved value.");
  } else if (afterReload.localStorageValue !== "largest") {
    console.log("DIAGNOSTIC RESULT: storage value was lost or changed during reload.");
  } else {
    console.log("DIAGNOSTIC RESULT: storage and applied font size both persisted.");
  }
  await page.close();
} finally {
  await browser.close();
}
