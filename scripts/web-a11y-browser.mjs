import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const labels = {
  en: ["Home", "Tools", "AI", "Settings"],
  hi: ["होम", "टूल्स", "AI", "सेटिंग्स"],
};
const destinations = ["home", "tools", "ai", "settings"];
const combinations = [
  { theme: "light", language: "en" },
  { theme: "light", language: "hi" },
  { theme: "dark", language: "en" },
  { theme: "dark", language: "hi" },
];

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
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await page.goto(baseURL, { waitUntil: "networkidle" });
  if (language === "hi") await page.locator("#language").click();
  if (theme === "dark") await page.locator("#theme").click();
  await page.waitForTimeout(30);
  assert.equal(await page.locator("html").getAttribute("lang"), language, "language control must update document language");
  const actualTheme = await page.locator("html").getAttribute("data-theme");
  assert.equal(actualTheme === "dark", theme === "dark", "theme control must activate requested theme");
  return page;
}

async function getNavigation(page) {
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  await navigation.waitFor({ state: "visible", timeout: 2500 });
  return navigation;
}

async function effectiveBackground(locator) {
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

async function measureContrast(locator) {
  const foreground = await locator.evaluate((el) => getComputedStyle(el).color);
  const background = await effectiveBackground(locator);
  return { foreground, background, ratio: contrastRatio(foreground, background) };
}

const browser = await chromium.launch({ headless: true });
const results = [];
let baselinePage;

function record(name, status, error) {
  results.push({ name, status, error });
  process.stdout.write(`${status} ${name}${error ? `: ${error}` : ""}\n`);
}

// Verify all four existing site control states independently of the new nav.
// This ensures the language/theme controls themselves are not assumed or broken.
try {
  for (const combo of combinations) {
    let page;
    const name = `PRECHECK ${combo.theme} + ${combo.language}: existing theme/language controls`;
    try {
      page = await openPage(browser, combo.theme, combo.language);
      const title = await page.locator("#hero-title").innerText();
      assert.ok(title.trim().length > 0, "homepage title should render in selected language");
      record(name, "PASS");
    } catch (error) {
      record(name, "FAIL", String(error?.message ?? error));
    } finally {
      if (page) await page.close();
    }
  }

  baselinePage = await openPage(browser);
  const nav = baselinePage.getByRole("navigation", { name: "Primary navigation" });
  const exists = (await nav.count()) === 1 && await nav.isVisible();

  if (!exists) {
    record(
      "WEB-A11Y RED baseline — required primary bottom navigation exists",
      "FAIL",
      "No visible Primary navigation landmark. The four existing theme/language prechecks ran; WEB-A11Y-01..10 were NOT evaluated because their shared navigation prerequisite is absent."
    );
  } else {
    await baselinePage.close();
    baselinePage = undefined;

    // WEB-A11Y-01..04: each selected/unselected text state in both languages
    // and both themes, i.e. all four locked combinations.
    for (const combo of combinations) {
      for (const selected of [true, false]) {
        const id = combo.theme === "light" ? (selected ? "01" : "02") : (selected ? "03" : "04");
        const state = selected ? 0 : 1;
        let page;
        const name = `WEB-A11Y-${id} ${combo.theme}/${combo.language} ${selected ? "selected" : "unselected"} text contrast`;
        try {
          page = await openPage(browser, combo.theme, combo.language);
          const navigation = await getNavigation(page);
          // Always select Home first. Measure Home for selected and Tools
          // while Home remains selected for the unselected case.
          const selectedLink = navigation.getByRole("link", { name: labels[combo.language][0], exact: true });
          await selectedLink.click();
          const measuredLink = selected
            ? selectedLink
            : navigation.getByRole("link", { name: labels[combo.language][1], exact: true });
          const measured = await measureContrast(measuredLink.locator("[data-nav-label]"));
          assert.ok(measured.ratio >= 4.5, `Contrast ${measured.ratio.toFixed(2)}:1 below 4.5:1 (fg ${measured.foreground}, bg ${measured.background})`);
          record(name, "PASS");
        } catch (error) {
          record(name, "FAIL", String(error?.message ?? error));
        } finally {
          if (page) await page.close();
        }
      }
    }

    // WEB-A11Y-05: measure all four icons in every theme/language combination.
    for (const combo of combinations) {
      let page;
      const name = `WEB-A11Y-05 ${combo.theme}/${combo.language} icon contrast`;
      try {
        page = await openPage(browser, combo.theme, combo.language);
        const navigation = await getNavigation(page);
        const icons = navigation.locator("[data-nav-icon]");
        assert.equal(await icons.count(), 4, "each destination must expose one measurable icon");
        for (let i = 0; i < 4; i++) {
          const measured = await measureContrast(icons.nth(i));
          assert.ok(measured.ratio >= 3, `Icon ${i + 1} contrast ${measured.ratio.toFixed(2)}:1 below 3:1`);
        }
        record(name, "PASS");
      } catch (error) {
        record(name, "FAIL", String(error?.message ?? error));
      } finally {
        if (page) await page.close();
      }
    }

    // WEB-A11Y-06/07: check labels in all combinations, not just one theme.
    for (const combo of combinations) {
      let page;
      const name = `WEB-A11Y-${combo.language === "hi" ? "06" : "07"} ${combo.theme}/${combo.language} labels visible and unclipped`;
      try {
        page = await openPage(browser, combo.theme, combo.language);
        const navigation = await getNavigation(page);
        for (const label of labels[combo.language]) {
          const link = navigation.getByRole("link", { name: label, exact: true });
          const text = link.locator("[data-nav-label]");
          assert.equal((await text.innerText()).trim(), label);
          const metrics = await text.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
          assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1 && metrics.scrollHeight <= metrics.clientHeight + 1, `Label "${label}" is clipped`);
        }
        record(name, "PASS");
      } catch (error) {
        record(name, "FAIL", String(error?.message ?? error));
      } finally {
        if (page) await page.close();
      }
    }

    // WEB-A11Y-08: all four destinations must update the selected state.
    {
      let page;
      try {
        page = await openPage(browser);
        const navigation = await getNavigation(page);
        for (const label of labels.en) {
          const link = navigation.getByRole("link", { name: label, exact: true });
          await link.click();
          assert.equal(await link.getAttribute("aria-current"), "page", `${label} must expose aria-current=page`);
          assert.equal(await navigation.locator('[aria-current="page"]').count(), 1, "exactly one destination must be selected");
        }
        record("WEB-A11Y-08 selected state follows user navigation", "PASS");
      } catch (error) {
        record("WEB-A11Y-08 selected state follows user navigation", "FAIL", String(error?.message ?? error));
      } finally {
        if (page) await page.close();
      }
    }

    // WEB-A11Y-09: use the product's actual Largest font-size setting.
    {
      let page;
      try {
        page = await openPage(browser, "light", "hi");
        const navigation = await getNavigation(page);
        const firstLabel = navigation.locator("[data-nav-label]").first();
        const baseFontSize = await firstLabel.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
        await page.locator("#font-size").selectOption("largest");
        await page.waitForTimeout(30);
        assert.equal(await page.locator("#font-size").inputValue(), "largest", "Largest must be the selected product setting");
        assert.equal(await page.locator("html").getAttribute("data-font-size"), "largest", "Largest setting must be applied to the document");
        const largestFontSize = await firstLabel.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
        assert.ok(largestFontSize >= baseFontSize * 1.24, `Product Largest setting did not enlarge nav text sufficiently (base ${baseFontSize}px, actual ${largestFontSize}px)`);
        const links = navigation.locator("a");
        const boxes = [];
        for (let i = 0; i < await links.count(); i++) {
          const label = links.nth(i).locator("[data-nav-label]");
          const metrics = await label.evaluate((el) => {
            const rect = el.getBoundingClientRect();
            return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
          });
          assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1, "label width is clipped at Largest");
          assert.ok(metrics.scrollHeight <= metrics.clientHeight + 1, "label height is clipped at Largest");
          boxes.push(metrics);
        }
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          assert.ok(!(overlapX > 0 && overlapY > 0), "navigation labels overlap at the product Largest setting");
        }
        record("WEB-A11Y-09 actual Largest setting has no clipping or overlap", "PASS");
      } catch (error) {
        record("WEB-A11Y-09 actual Largest setting has no clipping or overlap", "FAIL", String(error?.message ?? error));
      } finally {
        if (page) await page.close();
      }
    }

    // WEB-A11Y-10: real mobile taps must reach four distinct, visible destinations.
    {
      let page;
      try {
        page = await openPage(browser);
        const navigation = await getNavigation(page);
        const expectedTargets = ["home", "tools", "ai", "settings"];
        for (let i = 0; i < labels.en.length; i++) {
          const link = navigation.getByRole("link", { name: labels.en[i], exact: true });
          assert.equal(await link.getAttribute("href"), `#${expectedTargets[i]}`);
          await link.tap();
          const target = page.locator(`#${expectedTargets[i]}`);
          await target.waitFor({ state: "visible" });
          assert.equal(new URL(page.url()).hash, `#${expectedTargets[i]}`);
          assert.equal(await link.getAttribute("aria-current"), "page", `${labels.en[i]} must become selected after tap`);
          assert.equal(await navigation.locator('[aria-current="page"]').count(), 1, "exactly one navigation item must be selected");
          const geometry = await page.evaluate((id) => {
            const target = document.getElementById(id);
            const nav = document.querySelector(".primary-bottom-nav");
            if (!target || !nav) return null;
            const targetRect = target.getBoundingClientRect();
            const navRect = nav.getBoundingClientRect();
            return {
              targetTop: targetRect.top,
              targetBottom: targetRect.bottom,
              navTop: navRect.top,
              viewportHeight: window.innerHeight,
              scrollY: window.scrollY,
              targetVisible: targetRect.bottom > 0 && targetRect.top < navRect.top,
              targetHeadingVisible: (() => {
                const heading = target.querySelector("h1,h2,h3") ?? target;
                const rect = heading.getBoundingClientRect();
                return rect.top >= 0 && rect.bottom <= navRect.top;
              })(),
            };
          }, expectedTargets[i]);
          assert.ok(geometry, `${labels.en[i]} destination must exist`);
          assert.ok(geometry.targetVisible, `${labels.en[i]} destination must be in the visible mobile viewport`);
          assert.ok(geometry.targetHeadingVisible, `${labels.en[i]} destination heading must not be hidden behind bottom navigation`);
        }
        record("WEB-A11Y-10 mobile taps open four distinct visible destinations without bottom-nav obstruction", "PASS");
      } catch (error) {
        record("WEB-A11Y-10 mobile taps open four distinct visible destinations without bottom-nav obstruction", "FAIL", String(error?.message ?? error));
      } finally {
        if (page) await page.close();
      }
    }
  }
}

/*
 * Supplemental mobile positioning regressions from Android Preview review.
 * These are intentionally separate from the locked WEB-A11Y-01..10 matrix.
 * Keep this block test-only until all three RED results are recorded.
 */
{
  const cases = [
    {
      name: "MOBILE-POS-01 Tools heading clears sticky header",
      destination: "tools",
      heading: "#tools-heading",
      check: ({ heading, header }) => heading.top >= header.bottom,
      failure: "Tools heading is overlapped by the sticky site header",
    },
    {
      name: "MOBILE-POS-02 AI heading clears sticky header",
      destination: "ai",
      heading: "#ai-heading",
      check: ({ heading, header }) => heading.top >= header.bottom,
      failure: "AI heading is overlapped by the sticky site header",
    },
    {
      name: "MOBILE-POS-03 Settings heading and controls are positioned together",
      destination: "settings",
      heading: "#settings-heading",
      check: ({ heading, header, controls, bottomNav, viewportHeight }) =>
        heading.top >= header.bottom &&
        heading.top <= header.bottom + 80 &&
        controls.bottom <= bottomNav.top &&
        controls.top >= heading.bottom &&
        bottomNav.top <= viewportHeight,
      failure: "Settings heading is not near the top of the content viewport or its controls are not fully visible above bottom navigation",
    },
  ];

  for (const testCase of cases) {
    let page;
    try {
      page = await openPage(browser);
      const navigation = await getNavigation(page);
      await navigation.getByRole("link", { name: testCase.destination === "ai" ? "AI" : testCase.destination[0].toUpperCase() + testCase.destination.slice(1), exact: true }).tap();
      const geometry = await page.evaluate(({ headingSelector }) => {
        const heading = document.querySelector(headingSelector);
        const header = document.querySelector(".site-header");
        const bottomNav = document.querySelector(".primary-bottom-nav");
        const controls = document.querySelector("#settings-controls");
        if (!heading || !header || !bottomNav) return null;
        const rect = (element) => {
          const value = element.getBoundingClientRect();
          return { top: value.top, bottom: value.bottom };
        };
        return {
          heading: rect(heading),
          header: rect(header),
          bottomNav: rect(bottomNav),
          controls: controls ? rect(controls) : null,
          viewportHeight: window.innerHeight,
        };
      }, { headingSelector: testCase.heading });
      assert.ok(geometry, "positioning landmarks must exist");
      assert.ok(testCase.check(geometry), testCase.failure + ": " + JSON.stringify(geometry));
      record(testCase.name, "PASS");
    } catch (error) {
      record(testCase.name, "FAIL", String(error?.message ?? error));
    } finally {
      if (page) await page.close();
    }
  }
}

finally {
  if (baselinePage) await baselinePage.close();
  await browser.close();
}


const failures = results.filter((item) => item.status === "FAIL");
const passes = results.filter((item) => item.status === "PASS");
process.stdout.write(`\nWEB-A11Y browser results: ${passes.length} passed, ${failures.length} failed.\n`);
if (failures.length) process.exitCode = 1;
