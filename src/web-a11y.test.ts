import { describe, expect, it } from "vitest";

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
    throw new Error(`Unsupported color: ${hex}`);
  }
  const expanded = value.length === 3 ? [...value].map((part) => part + part).join("") : value;
  const channels = expanded.match(/.{2}/g)!.map((part) => Number.parseInt(part, 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe("WEB-A11Y contrast calculation utility", () => {
  it("returns 21:1 for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  });

  it("returns the same ratio when foreground and background are reversed", () => {
    expect(contrastRatio("#172033", "#ffffff")).toBeCloseTo(
      contrastRatio("#ffffff", "#172033"),
      10
    );
  });

  it("rejects non-hex colors instead of silently measuring invalid input", () => {
    expect(() => contrastRatio("var(--text)", "#ffffff")).toThrow("Unsupported color");
  });
});
