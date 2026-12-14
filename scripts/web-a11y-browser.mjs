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

function ratio(foreground, background) {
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
  if (theme === "dark") {
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark", "theme control must activate dark theme");
  } else {
    assert.notEqual(await page.locator("html").getAttribute("data-theme"), "dark", "light theme must be active");
  }
  return page;
}

async function nav(page) {
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  await navigation.waitFor({ state: "visible", timeout: 1500 });
  return navigation;
}

async function linkFor(page, label) {
  const navigation = await nav(page);
  const link = navigation.getByRole("link", { name: label, exact: true });
  await link.waitFor({ state: "visible", timeout: 1500 });
  return link;
}

async function backgroundColor(locator) {
  return locator.evaluate((element) => {
    let current = element;
    while (current) {
      const color = getComputedStyle(current).backgroundColor;
      if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") return color;
      current = current.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  });
}

async function checkLabelContrast(page, theme, selected) {
  const names = labels.en;
  const target = await linkFor(page, names[0]);
  if (selected) await target.click();
  else {
    const tools = await linkFor(page, names[1]);
    await tools.click();
  }
  const selectedLink = selected ? target : await linkFor(page, names[0]);
  const color = await selectedLink.evaluate((el) => getComputedStyle(el).color);
  const background = await backgroundColor(selectedLink);
  const measured = ratio(color, background);
  assert.ok(measured >= 4.5, `${theme} ${selected ? "selected" : "unselected"} label contrast ${measured.toFixed(2)}:1; fg=${color}; bg=${background}`);
}

const browser = await chromium.launch({ headless: true });
const results = [];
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
  for (const theme of ["light", "dark"]) {
    await run(`WEB-A11Y-${theme === "light" ? "01" : "03"} selected label contrast (${theme})`, async () => {
      const page = await openPage(browser, theme, "en");
      await checkLabelContrast(page, theme, true);
      return page;
    });
    await run(`WEB-A11Y-${theme === "light" ? "02" : "04"} unselected label contrast (${theme})`, async () => {
      const page = await openPage(browser, theme, "en");
      await checkLabelContrast(page, theme, false);
      return page;
    });
  }

  await run("WEB-A11Y-05 navigation icon contrast", async () => {
    const page = await openPage(browser);
    const navigation = await nav(page);
    const icons = navigation.locator("[data-nav-icon]");
    assert.equal(await icons.count(), 4, "each destination must expose one measurable icon");
    for (let i = 0; i < 4; i++) {
      const icon = icons.nth(i);
      const foreground = await icon.evaluate((el) => getComputedStyle(el).color);
      const background = await backgroundColor(icon);
      assert.ok(ratio(foreground, background) >= 3, `icon ${i + 1} contrast below 3:1`);
    }
    return page;
  });

  await run("WEB-A11Y-06 Hindi labels render completely", async () => {
    const page = await openPage(browser, "light", "hi");
    const navigation = await nav(page);
    for (const label of labels.hi) {
      const link = navigation.getByRole("link", { name: label, exact: true });
      await link.waitFor({ state: "visible" });
      const text = link.locator("[data-nav-label]");
      assert.equal((await text.innerText()).trim(), label);
    }
    return page;
  });

  await run("WEB-A11Y-07 English labels render completely", async () => {
    const page = await openPage(browser, "light", "en");
    const navigation = await nav(page);
    for (const label of labels.en) {
      const link = navigation.getByRole("link", { name: label, exact: true });
      await link.waitFor({ state: "visible" });
      const text = link.locator("[data-nav-label]");
      assert.equal((await text.innerText()).trim(), label);
    }
    return page;
  });

  await run("WEB-A11Y-08 selected state follows user navigation", async () => {
    const page = await openPage(browser);
    const navigation = await nav(page);
    for (const label of labels.en) {
      const link = navigation.getByRole("link", { name: label, exact: true });
      await link.click();
      assert.equal(await link.getAttribute("aria-current"), "page", `${label} must expose aria-current=page after selection`);
      assert.equal(await navigation.locator('[aria-current="page"]').count(), 1, "exactly one item must be selected");
    }
    return page;
  });

  await run("WEB-A11Y-09 large text has no clipping or overlap", async () => {
    const page = await openPage(browser, "light", "hi");
    const navigation = await nav(page);
    await page.addStyleTag({ content: '[data-nav-label] { font-size: 200% !important; line-height: 1.25 !important; }' });
    const links = navigation.locator("a");
    const boxes = [];
    for (let i = 0; i < await links.count(); i++) {
      const link = links.nth(i);
      const label = link.locator("[data-nav-label]");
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
        assert.ok(!(overlapX > 0 && overlapY > 0), "navigation labels overlap at 200% text size");
      }
    }
    return page;
  });

  await run("WEB-A11Y-10 each item opens its mapped website target", async () => {
    const page = await openPage(browser);
    const navigation = await nav(page);
    for (let i = 0; i < labels.en.length; i++) {
      const link = navigation.getByRole("link", { name: labels.en[i], exact: true });
      assert.equal(await link.getAttribute("href"), `#${destinations[i]}`);
      await link.click();
      await page.locator(`#${destinations[i]}`).waitFor({ state: "attached" });
      assert.equal(new URL(page.url()).hash, `#${destinations[i]}`);
    }
    return page;
  });
} finally {
  await browser.close();
}

const failed = results.filter((item) => item.status === "FAIL");
process.stdout.write(`\nWEB-A11Y browser results: ${results.length - failed.length} passed, ${failed.length} failed.\n`);
if (failed.length) process.exitCode = 1;
