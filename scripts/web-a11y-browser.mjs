import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const labels = {
  en: ["Home", "Tools", "AI", "Settings"],
  hi: ["होम", "टूल्स", "AI", "सेटिंग्स"],
};
const destinations = ["home", "tools", "command-form", "settings-controls"];

function luminance(color) {
  const match = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(match, `Expected computed RGB color, received "${color}"`);
  const channels = match.slice(1, 4).map((part) => {
    const value = Number(part) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function openPage(browser, theme = "light", language = "en") {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(baseURL, { waitUntil: "networkidle" });
  if (language === "hi") await page.locator("#language").click();
  if (theme === "dark") await page.locator("#theme").click();
  await page.waitForTimeout(50);
  assert.equal(await page.locator("html").getAttribute("lang"), language, "language control must update the document language");
  const actualTheme = await page.locator("html").getAttribute("data-theme");
  assert.equal(actualTheme === "dark", theme === "dark", "theme control must activate the requested theme");
  return page;
}

async function getNavigation(page) {
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  await navigation.waitFor({ state: "visible", timeout: 2500 });
  return navigation;
}

async function getLink(page, label) {
  const navigation = await getNavigation(page);
  const link = navigation.getByRole("link", { name: label, exact: true });
  await link.waitFor({ state: "visible" });
  return link;
}

async function effectiveBackground(locator) {
  return locator.evaluate((element) => {
    let current = element;
    while (current) {
      const style = getComputedStyle(current);
      const color = style.backgroundColor;
      if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") return color;
      current = current.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  });
}

async function measureLabel(locator) {
  const foreground = await locator.evaluate((el) => getComputedStyle(el).color);
  const background = await effectiveBackground(locator);
  return { foreground, background, ratio: contrastRatio(foreground, background) };
}

const browser = await chromium.launch({ headless: true });
const results = [];
let baselinePage;

async function run(name, callback) {
  let page;
  try {
    page = await callback();
    results.push({ name, status: "PASS" });
    process.stdout.write(`PASS ${name}\n`);
  } catch (error) {
    results.push({ name, status: "FAIL", error: String(error?.message ?? error) });
    process.stderr.write(`FAIL ${name}: ${String(error?.message ?? error)}\n`);
  } finally {
    if (page && typeof page.close === "function") await page.close();
  }
}

try {
  // RED baseline gate: absent navigation is one explicit product failure.
  // Do not misreport ten downstream criteria as ten independent failures.
  baselinePage = await openPage(browser);
  const navigationCount = await baselinePage.getByRole("navigation", { name: "Primary navigation" }).count();
  if (navigationCount !== 1 || !(await baselinePage.getByRole("navigation", { name: "Primary navigation" }).isVisible())) {
    results.push({
      name: "WEB-A11Y RED baseline — required primary bottom navigation exists",
      status: "FAIL",
      error: "No visible Primary navigation landmark exists. WEB-A11Y-01..10 were NOT evaluated because their shared navigation prerequisite is absent.",
    });
    process.stderr.write("FAIL WEB-A11Y RED baseline: no visible Primary navigation landmark. The ten acceptance criteria were not evaluated.\n");
  } else {
    await baselinePage.close();
    baselinePage = undefined;

    for (const theme of ["light", "dark"]) {
      for (const selected of [true, false]) {
        const id = theme === "light" ? (selected ? "01" : "02") : (selected ? "03" : "04");
        await run(`WEB-A11Y-${id} ${theme} ${selected ? "selected" : "unselected"} text contrast`, async () => {
          const page = await openPage(browser, theme, "en");
          const active = await getLink(page, selected ? "Home" : "Tools");
          await active.click();
          const text = active.locator("[data-nav-label]");
          const measured = await measureLabel(text);
          assert.ok(measured.ratio >= 4.5, `Contrast ${measured.ratio.toFixed(2)}:1 below 4.5:1 (fg ${measured.foreground}, bg ${measured.background})`);
          return page;
        });
      }
    }

    await run("WEB-A11Y-05 navigation icon contrast", async () => {
      const page = await openPage(browser);
      const navigation = await getNavigation(page);
      const icons = navigation.locator("[data-nav-icon]");
      assert.equal(await icons.count(), 4, "each of the four destinations must expose one measurable icon");
      for (let i = 0; i < 4; i++) {
        const measured = await measureLabel(icons.nth(i));
        assert.ok(measured.ratio >= 3, `Icon ${i + 1} contrast ${measured.ratio.toFixed(2)}:1 below 3:1`);
      }
      return page;
    });

    await run("WEB-A11Y-06 Hindi labels are visible and unclipped", async () => {
      const page = await openPage(browser, "light", "hi");
      const navigation = await getNavigation(page);
      for (const label of labels.hi) {
        const link = navigation.getByRole("link", { name: label, exact: true });
        const text = link.locator("[data-nav-label]");
        assert.equal((await text.innerText()).trim(), label);
        const metrics = await text.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
        assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1 && metrics.scrollHeight <= metrics.clientHeight + 1, `Hindi label "${label}" is clipped`);
      }
      return page;
    });

    await run("WEB-A11Y-07 English labels are visible and unclipped", async () => {
      const page = await openPage(browser, "light", "en");
      const navigation = await getNavigation(page);
      for (const label of labels.en) {
        const link = navigation.getByRole("link", { name: label, exact: true });
        const text = link.locator("[data-nav-label]");
        assert.equal((await text.innerText()).trim(), label);
        const metrics = await text.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
        assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1 && metrics.scrollHeight <= metrics.clientHeight + 1, `English label "${label}" is clipped`);
      }
      return page;
    });

    await run("WEB-A11Y-08 selected state follows user navigation", async () => {
      const page = await openPage(browser);
      const navigation = await getNavigation(page);
      for (const label of labels.en) {
        const link = navigation.getByRole("link", { name: label, exact: true });
        await link.click();
        assert.equal(await link.getAttribute("aria-current"), "page", `${label} must expose aria-current=page`);
        assert.equal(await navigation.locator('[aria-current="page"]').count(), 1, "exactly one destination must be selected");
      }
      return page;
    });

    await run("WEB-A11Y-09 largest supported text scale has no clipping or overlap", async () => {
      const page = await openPage(browser, "light", "hi");
      const navigation = await getNavigation(page);
      const firstLabel = navigation.locator("[data-nav-label]").first();
      const baseFontSize = await firstLabel.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
      // Browser-level text preference simulation: scale the document root,
      // then assert computed text really scales before checking rendered geometry.
      await page.evaluate(() => {
        const root = document.documentElement;
        const current = Number.parseFloat(getComputedStyle(root).fontSize);
        root.style.fontSize = `${current * 2}px`;
      });
      const scaledFontSize = await firstLabel.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
      assert.ok(scaledFontSize >= baseFontSize * 1.9, `Text did not reach 200% scale (base ${baseFontSize}px, actual ${scaledFontSize}px)`);
      const links = navigation.locator("a");
      const boxes = [];
      for (let i = 0; i < await links.count(); i++) {
        const label = links.nth(i).locator("[data-nav-label]");
        const metrics = await label.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
        });
        assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1, "label width is clipped");
        assert.ok(metrics.scrollHeight <= metrics.clientHeight + 1, "label height is clipped");
        boxes.push(metrics);
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          assert.ok(!(overlapX > 0 && overlapY > 0), "navigation labels overlap at 200% text scale");
        }
      }
      return page;
    });

    await run("WEB-A11Y-10 each item opens its mapped website target", async () => {
      const page = await openPage(browser);
      const navigation = await getNavigation(page);
      for (let i = 0; i < labels.en.length; i++) {
        const link = navigation.getByRole("link", { name: labels.en[i], exact: true });
        assert.equal(await link.getAttribute("href"), `#${destinations[i]}`);
        await link.click();
        const target = page.locator(`#${destinations[i]}`);
        await target.waitFor({ state: "attached" });
        assert.equal(new URL(page.url()).hash, `#${destinations[i]}`);
      }
      return page;
    });
  }
} finally {
  if (baselinePage) await baselinePage.close();
  await browser.close();
}

const failed = results.filter((item) => item.status === "FAIL");
const passed = results.filter((item) => item.status === "PASS");
process.stdout.write(`\nWEB-A11Y browser results: ${passed.length} passed, ${failed.length} failed, ${10 - passed.length - failed.length} not evaluated.\n`);
if (failed.length) process.exitCode = 1;
