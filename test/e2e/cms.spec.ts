import { test, expect } from "./fixtures";

/**
 * The one critical user journey: open the CMS playground, ask for a post, and
 * watch the streamed blocks render. Runs against the deterministic hardcoded
 * example (no API key), so the rendered output is stable.
 */
test.describe("AI CMS playground", () => {
  test("generates and renders a post from an example prompt", async ({
    page,
    hydrationErrors,
    cspViolations,
  }) => {
    await page.goto("/cms");

    // The empty state is server-rendered, so its presence does NOT mean the
    // island has hydrated yet.
    await expect(page.getByText("Your generated post appears here")).toBeVisible();

    // Kick off generation via an example prompt. The button is SSR'd before the
    // @click handler is attached, so a click can be lost pre-hydration — retry
    // the click (only while it's still showing) until generation actually
    // starts and the streamed title appears.
    const exampleButton = page.getByRole("button", {
      name: /CDN cache works/i,
    });
    await expect(async () => {
      if (await exampleButton.isVisible()) await exampleButton.click();
      await expect(page.locator("article h1")).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 30_000 });
    // table block
    await expect(page.locator("table")).toBeVisible({ timeout: 30_000 });
    // mermaid block resolves to an inline SVG (id set by mermaid.render)
    await expect(page.locator('svg[id^="mermaid"]')).toBeVisible({
      timeout: 30_000,
    });
    // alert block
    await expect(page.getByText(/Add a key to go live/i)).toBeVisible();

    expect(hydrationErrors, hydrationErrors.join("\n")).toEqual([]);
    expect(cspViolations, cspViolations.join("\n")).toEqual([]);
  });
});
