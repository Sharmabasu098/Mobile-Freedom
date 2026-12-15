import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const storageKey = "mobile-freedom-font-size";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => console.log("DIAGNOSTIC PAGEERROR:", error.stack ?? String(error)));
  page.on("console", message => {
    if (message.type() === "error") console.log("DIAGNOSTIC CONSOLE ERROR:", message.text());
  });

  // Install observers before application scripts. Original DOM/storage behavior is preserved.
  await page.addInitScript(({ storageKey }) => {
    const trace = [];
    const nodeIds = new WeakMap();
    let nextNodeId = 1;
    const identify = node => {
      if (!node) return null;
      if (!nodeIds.has(node)) nodeIds.set(node, nextNodeId++);
      return nodeIds.get(node);
    };
    const describeSelect = select => select ? ({
      nodeId: identify(select),
      connected: select.isConnected,
      value: select.value,
      selectedIndex: select.selectedIndex,
      options: Array.from(select.options, option => ({
        value: option.value,
        selected: option.selected,
        defaultSelected: option.defaultSelected,
      })),
      parentId: select.parentElement?.id ?? null,
      outerHTML: select.outerHTML,
    }) : null;

    Object.defineProperty(window, "__fontSizeDiagnosticTrace", {
      value: trace,
      configurable: false,
      writable: false,
    });
    Object.defineProperty(window, "__fontSizeDiagnosticDescribeSelect", {
      value: () => describeSelect(document.querySelector("#font-size")),
      configurable: false,
      writable: false,
    });
    window.addEventListener("error", event => {
      trace.push({ kind: "window:error", message: event.message, filename: event.filename, line: event.lineno, time: performance.now() });
    });
    window.addEventListener("unhandledrejection", event => {
      trace.push({ kind: "window:unhandledrejection", reason: String(event.reason), time: performance.now() });
    });
    document.addEventListener("DOMContentLoaded", () => {
      trace.push({ kind: "document:DOMContentLoaded", readyState: document.readyState, time: performance.now() });
    });
    window.addEventListener("load", () => {
      trace.push({ kind: "window:load", readyState: document.readyState, time: performance.now() });
    });

    const initialDocumentElement = document.documentElement;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "childList") {
          const changedNodes = [...record.addedNodes, ...record.removedNodes];
          const relevant = changedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches?.("#font-size") || node.querySelector?.("#font-size") ||
             node.id === "settings-controls" || node.querySelector?.("#settings-controls"))
          ) || record.target?.id === "settings-controls";
          if (relevant) {
            trace.push({
              kind: "dom:childList",
              target: record.target?.nodeName + (record.target?.id ? "#" + record.target.id : ""),
              added: Array.from(record.addedNodes, node => ({
                node: node.nodeName,
                id: node.id || null,
                containsFontSize: node.nodeType === Node.ELEMENT_NODE &&
                  (node.matches?.("#font-size") || Boolean(node.querySelector?.("#font-size"))),
              })),
              removed: Array.from(record.removedNodes, node => ({
                node: node.nodeName,
                id: node.id || null,
                containsFontSize: node.nodeType === Node.ELEMENT_NODE &&
                  (node.matches?.("#font-size") || Boolean(node.querySelector?.("#font-size"))),
              })),
              currentSelect: describeSelect(document.querySelector("#font-size")),
              time: performance.now(),
            });
          }
        } else if (record.type === "attributes" &&
                   (record.target.id === "font-size" || record.target.id === "settings-controls")) {
          trace.push({
            kind: "dom:attribute",
            target: record.target.nodeName + "#" + record.target.id,
            attribute: record.attributeName,
            value: record.target.getAttribute(record.attributeName),
            currentSelect: describeSelect(document.querySelector("#font-size")),
            time: performance.now(),
          });
        }
      }
    });
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["id", "value", "selected"],
    });

    for (const eventName of ["input", "change"]) {
      window.addEventListener(eventName, event => {
        if (event.target instanceof HTMLSelectElement && event.target.id === "font-size") {
          trace.push({
            kind: "event",
            event: eventName,
            value: event.target.value,
            select: describeSelect(event.target),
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
              nodeId: identify(this),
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
        trace.push({ kind: "setItem:before", key, value: String(value), time: performance.now() });
      }
      try {
        const result = originalSetItem.call(this, key, value);
        if (key === storageKey) {
          trace.push({ kind: "setItem:success", key, value: String(value), time: performance.now() });
        }
        return result;
      } catch (error) {
        if (key === storageKey) {
          trace.push({ kind: "setItem:error", key, value: String(value), error: String(error), time: performance.now() });
        }
        throw error;
      }
    };

    trace.push({
      kind: "document:observer-installed",
      documentElementNodeId: identify(initialDocumentElement),
      initialSelect: describeSelect(document.querySelector("#font-size")),
      time: performance.now(),
    });
  }, { storageKey });

  await page.goto(baseURL, { waitUntil: "networkidle" });
  const control = page.locator("#font-size");
  assert.equal(await control.count(), 1, "Font Size control must exist exactly once");

  const afterInitialLoad = await page.evaluate(key => ({
    select: window.__fontSizeDiagnosticDescribeSelect(),
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC after initial load:", JSON.stringify(afterInitialLoad));

  await control.selectOption("largest");
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const beforeReload = await page.evaluate(key => ({
    select: (() => {
      const node = document.querySelector("#font-size");
      return node ? {
        value: node.value,
        selectedIndex: node.selectedIndex,
        options: Array.from(node.options, option => ({
          value: option.value, selected: option.selected, defaultSelected: option.defaultSelected,
        })),
        outerHTML: node.outerHTML,
        parentId: node.parentElement?.id ?? null,
      } : null;
    })(),
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC immediately before reload:", JSON.stringify(beforeReload));

  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const afterReload = await page.evaluate(key => ({
    select: (() => {
      const node = document.querySelector("#font-size");
      return node ? {
        value: node.value,
        selectedIndex: node.selectedIndex,
        options: Array.from(node.options, option => ({
          value: option.value, selected: option.selected, defaultSelected: option.defaultSelected,
        })),
        outerHTML: node.outerHTML,
        parentId: node.parentElement?.id ?? null,
      } : null;
    })(),
    localStorageValue: localStorage.getItem(key),
    dataFontSize: document.documentElement.getAttribute("data-font-size"),
    trace: window.__fontSizeDiagnosticTrace,
  }), storageKey);
  console.log("DIAGNOSTIC after reload:", JSON.stringify(afterReload));

  if (afterReload.localStorageValue === "largest" &&
      afterReload.dataFontSize === "largest" &&
      afterReload.select?.value !== "largest") {
    console.log("DIAGNOSTIC RESULT: saved preference and html attribute are correct, but dropdown selection is not. Use DOM mutation and node identity trace to determine whether the select was replaced or its options/selection changed.");
  } else if (afterReload.select?.value === "largest") {
    console.log("DIAGNOSTIC RESULT: storage, html font size, and dropdown value all persisted.");
  } else {
    console.log("DIAGNOSTIC RESULT: inspect the recorded storage, HTML attribute, and select state.");
  }

  await page.close();
} finally {
  await browser.close();
}
