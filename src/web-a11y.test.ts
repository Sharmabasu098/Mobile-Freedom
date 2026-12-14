import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const mainSource = readFileSync(resolve(process.cwd(), "src/main.ts"), "utf8");
const cssSource = readFileSync(resolve(process.cwd(), "src/style.css"), "utf8");

function cssBlock(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = cssSource.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "m"));
  return match?.[1] ?? "";
}

function cssVariable(block: string, name: string): string | null {
  return block.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`))?.[1]?.trim() ?? null;
}

function parseHex(value: string | null): [number, number, number] | null {
  if (!value) return null;
  const normalized = value.trim();
  const short = normalized.match(/^#([0-9a-f]{3})$/i);
  const full = normalized.match(/^#([0-9a-f]{6})$/i);
  if (short) {
    const digits = short[1].split("").map((digit) => Number.parseInt(digit + digit, 16));
    return digits as [number, number, number];
  }
  if (full) {
    const digits = full[1].match(/.{2}/g)?.map((digit) => Number.parseInt(digit, 16));
    return digits as [number, number, number];
  }
  return null;
}

function luminance(rgb: [number, number, number]): number {
  const channels = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string | null, background: string | null): number {
  const fg = parseHex(foreground);
  const bg = parseHex(background);
  expect(fg, `Expected a concrete hex foreground color; received ${foreground}`).not.toBeNull();
  expect(bg, `Expected a concrete hex background color; received ${background}`).not.toBeNull();
  const first = luminance(fg as [number, number, number]);
  const second = luminance(bg as [number, number, number]);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const light = cssBlock(":root");
const dark = cssBlock(':root[data-theme="dark"]');

describe("WEB-A11Y v1.0 — Website Bottom Navigation acceptance tests", () => {
  it("WEB-A11Y-01: light selected label contrast is at least 4.5:1", () => {
    expect(contrast(cssVariable(light, "nav-selected-fg"), cssVariable(light, "nav-selected-bg"))).toBeGreaterThanOrEqual(4.5);
  });

  it("WEB-A11Y-02: light unselected label contrast is at least 4.5:1", () => {
    expect(contrast(cssVariable(light, "nav-unselected-fg"), cssVariable(light, "nav-unselected-bg"))).toBeGreaterThanOrEqual(4.5);
  });

  it("WEB-A11Y-03: dark selected label contrast is at least 4.5:1", () => {
    expect(contrast(cssVariable(dark, "nav-selected-fg"), cssVariable(dark, "nav-selected-bg"))).toBeGreaterThanOrEqual(4.5);
  });

  it("WEB-A11Y-04: dark unselected label contrast is at least 4.5:1", () => {
    expect(contrast(cssVariable(dark, "nav-unselected-fg"), cssVariable(dark, "nav-unselected-bg"))).toBeGreaterThanOrEqual(4.5);
  });

  it("WEB-A11Y-05: necessary navigation icons have at least 3:1 contrast", () => {
    expect(contrast(cssVariable(light, "nav-icon-fg"), cssVariable(light, "nav-icon-bg"))).toBeGreaterThanOrEqual(3);
    expect(contrast(cssVariable(dark, "nav-icon-fg"), cssVariable(dark, "nav-icon-bg"))).toBeGreaterThanOrEqual(3);
  });

  it("WEB-A11Y-06: all four Hindi navigation labels are defined", () => {
    for (const label of ["होम", "टूल्स", "AI", "सेटिंग्स"]) {
      expect(mainSource).toContain(label);
    }
    expect(mainSource).toContain('data-nav-label-hi');
  });

  it("WEB-A11Y-07: all four English navigation labels are defined", () => {
    for (const label of ["Home", "Tools", "AI", "Settings"]) {
      expect(mainSource).toContain(label);
    }
    expect(mainSource).toContain('data-nav-label-en');
  });

  it("WEB-A11Y-08: navigation exposes a programmatic selected state", () => {
    expect(mainSource).toMatch(/aria-current=["']page["']/);
    expect(mainSource).toMatch(/class=["'][^"']*is-active/);
  });

  it("WEB-A11Y-09: large-font navigation labels can wrap without clipping", () => {
    expect(cssSource).toMatch(/data-font-scale=["']large["']/);
    expect(cssSource).toMatch(/\.bottom-navigation[^}]*min-height\s*:/s);
    expect(cssSource).toMatch(/\.bottom-navigation[^}]*overflow-wrap\s*:\s*(anywhere|break-word)/s);
    expect(cssSource).not.toMatch(/\.bottom-navigation[^}]*height\s*:\s*\d+px/s);
  });

  it("WEB-A11Y-10: all four navigation destinations exist and match their links", () => {
    for (const destination of ["home", "tools", "ai", "settings"]) {
      expect(mainSource).toContain(`href="#${destination}"`);
      expect(mainSource).toContain(`id="${destination}"`);
    }
    expect(mainSource).toMatch(/aria-label=["']Primary navigation["']/);
  });
});
