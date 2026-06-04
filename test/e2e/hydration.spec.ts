import { test, expect } from "./fixtures";

/**
 * Hydration regression guard. For each page, load it and assert Vue emitted no
 * hydration-mismatch warnings — the most common silent islands regression.
 */
const PAGES = ["/", "/cms", "/about", "/tags"] as const;

test.describe("Hydration", () => {
  for (const path of PAGES) {
    test(`${path} hydrates without mismatches`, async ({ page, hydrationErrors }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(hydrationErrors, hydrationErrors.join("\n")).toEqual([]);
    });
  }
});
