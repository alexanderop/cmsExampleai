import { test as base, expect, type ConsoleMessage } from "@playwright/test";

/**
 * Shared E2E fixtures, modelled on npmx.dev's test-utils:
 *
 *  - hydrationErrors  — collects Vue hydration-mismatch warnings from the
 *    console. SSR/CSR drift is the most common silent regression with islands.
 *  - cspViolations    — collects Content-Security-Policy violations. A no-op
 *    until a CSP is set, then every run becomes a CSP regression test.
 *  - blockExternalApis — fails the test if the browser tries to reach a real
 *    external API (e.g. api.anthropic.com). The generate flow must stay on the
 *    deterministic in-app example path.
 *
 * All three are `auto`, so every test gets them without opting in.
 */

const HYDRATION_PATTERNS = [
  "Hydration completed but contains mismatches",
  "Hydration text content mismatch",
  "Hydration node mismatch",
  "Hydration children mismatch",
  "Hydration attribute mismatch",
  "Hydration class mismatch",
  "Hydration style mismatch",
];

function isHydrationMismatch(message: ConsoleMessage): boolean {
  const text = message.text();
  return HYDRATION_PATTERNS.some(p => text.includes(p));
}

function isCspViolation(message: ConsoleMessage): boolean {
  if (message.type() !== "error") return false;
  const text = message.text().toLowerCase();
  return text.includes("content security policy");
}

const BLOCKED_EXTERNAL_HOSTS = [/(^|\.)anthropic\.com$/];

export const test = base.extend<{
  hydrationErrors: string[];
  cspViolations: string[];
  blockExternalApis: void;
}>({
  hydrationErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", m => {
      if (isHydrationMismatch(m)) errors.push(m.text());
    });
    await use(errors);
  },

  cspViolations: async ({ page }, use) => {
    const violations: string[] = [];
    page.on("console", m => {
      if (isCspViolation(m)) violations.push(m.text());
    });
    await use(violations);
  },

  blockExternalApis: [
    async ({ page }, use) => {
      await page.route("**/*", route => {
        const host = new URL(route.request().url()).hostname;
        if (BLOCKED_EXTERNAL_HOSTS.some(re => re.test(host))) {
          return route.abort("blockedbyclient");
        }
        return route.continue();
      });
      await use();
    },
    { auto: true },
  ],
});

export { expect };
