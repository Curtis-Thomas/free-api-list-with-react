import { getContrastRatio } from "@mui/material";
import { describe, expect, it } from "vitest";
import { getTheme, THEME_IDS } from "./themes.js";

// qa 2026-12-06 #9 (doc link and text contrast on every theme)
describe.each(THEME_IDS)("theme %s", (id) => {
  const { palette } = getTheme(id);

  it("has primary and secondary text at WCAG AA contrast (4.5:1) on the page background", () => {
    expect(
      getContrastRatio(palette.text.primary, palette.background.default),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(palette.text.secondary, palette.background.default),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the Recursive font", () => {
    expect(getTheme(id).typography.fontFamily).toMatch(/^"Recursive Variable"/);
  });
});
