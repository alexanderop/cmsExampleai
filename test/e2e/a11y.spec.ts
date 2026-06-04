import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

/**
 * Full-page accessibility audits (layer 8) on the real composed page, where
 * violations that don't show up in isolated component tests appear once
 * everything is wired together.
 *
 * Run in BOTH color schemes — contrast regressions typically show up in only
 * one. AstroPaper stores the scheme in localStorage["theme"] and applies it as
 * a [data-theme] attribute via an inline script on load.
 *
 * Scope: the pages this branch owns (home + the new /cms feature). The
 * post-list and tag pages currently have pre-existing theme-level findings
 * (axe `link-in-text-block` — list links not distinguishable without colour);
 * those are tracked separately rather than gating this branch on prior debt.
 */
const PAGES = ["/", "/cms"] as const;
const SCHEMES = ["light", "dark"] as const;

async function audit(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = results.violations
    .map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} node(s)`)
    .join("\n");
  expect(results.violations, summary).toEqual([]);
}

for (const scheme of SCHEMES) {
  test.describe(`a11y — ${scheme} scheme`, () => {
    test.use({
      storageState: {
        cookies: [],
        origins: [
          {
            origin: "http://localhost:4329",
            localStorage: [{ name: "theme", value: scheme }],
          },
        ],
      },
    });

    for (const path of PAGES) {
      test(`${path}`, async ({ page }) => {
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
        await audit(page);
      });
    }
  });
}
