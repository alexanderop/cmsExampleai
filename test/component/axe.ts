import axe from "axe-core";
import type { RunOptions } from "axe-core";
import { expect } from "vitest";
import type { Mounted } from "./mount";

const axeRunOptions: RunOptions = {
  resultTypes: ["violations"],
  rules: {
    // Page-level concerns that don't apply when auditing one isolated block.
    "landmark-one-main": { enabled: false },
    region: { enabled: false },
    "page-has-heading-one": { enabled: false },
  },
};

/**
 * Run an axe-core accessibility audit against a mounted component, in the real
 * browser, and assert there are zero violations.
 *
 * Modelled on npmx.dev's `runAxe` helper.
 */
export async function expectNoA11yViolations(mounted: Mounted) {
  const results = await axe.run(mounted.el, axeRunOptions);
  const messages = results.violations.map(v => `${v.id}: ${v.help} (${v.nodes.length} node(s))`);
  expect(results.violations, messages.join("\n")).toHaveLength(0);
}
