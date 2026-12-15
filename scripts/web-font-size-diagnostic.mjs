import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const storageKey = "mobile-freedom-font-size";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

  // Install observers before application scripts. Original DOM/storage behavior is preserved.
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

    // Trace JavaScript writes to the select's value, including the call stack.
    const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    if (valueDescriptor?.get && valueDescriptor?.set) {
      Object.defineProperty(HTMLSelectElement.prototype, "value", {
        configurable: valueDescriptor.configurable,
        enumerable: valueDescriptor.enumerable,
        get: valueDescriptor.get,
        set(value) {
          if (this.id === "font-size") {
            trace.push({
              kind: "select.value:set",
              requestedValue: String(value),
              previousValue: valueDescriptor.get.call(this),
              stack: new Error("font-size value assignment").stack,
              time: performance.now(),
            });
          }
          valueDescriptor.set.call(this, value);
        },
      });
    } else {
      trace.push({ kind: "instrumentation-warning", message: "HTMLSelectElement.value descriptor unavailable" });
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

  const afterInitialLoad = await page.evaluate(key => ({
    selectValue: document.querySelector("#font-size")?.value ?? null,
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC after initial load:", JSON.stringify(afterInitialLoad));

  await control.selectOption("largest");

  const immediatelyAfterSelection = await page.evaluate(key => ({
    selectValue: document.querySelector("#font-size")?.value ?? null,
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC immediately after selectOption:", JSON.stringify(immediatelyAfterSelection));

  const beforeReload = await page.evaluate(key => ({
    selectValue: document.querySelector("#font-size")?.value ?? null,
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC immediately before reload:", JSON.stringify(beforeReload));

  await page.reload({ waitUntil: "networkidle" });

  const afterReload = await page.evaluate(key => ({
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    selectValue: document.querySelector("#font-size")?.value ?? null,
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC after reload:", JSON.stringify(afterReload));

  if (beforeReload.localStorageValue !== "largest") {
    console.log("DIAGNOSTIC RESULT: storage was not 'largest' before reload; inspect event trace and setItem outcome.");
  } else if (afterReload.localStorageValue !== "largest") {
    console.log("DIAGNOSTIC RESULT: storage value was lost or changed during reload.");
  } else if (afterReload.dataFontSize !== "largest") {
    console.log("DIAGNOSTIC RESULT: saved storage was not applied to html[data-font-size].");
  } else if (afterReload.selectValue !== "largest") {
    console.log("DIAGNOSTIC RESULT: storage and html font size persisted, BUT the dropdown value mismatched. Inspect select.value:set stack in the after-reload trace.");
  } else {
    console.log("DIAGNOSTIC RESULT: storage, html font size, and dropdown value all persisted.");
  }

  await page.close();
} finally {
  await browser.close();
}
