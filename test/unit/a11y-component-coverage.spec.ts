import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

/**
 * Meta-test: every Vue island component under src/cms/ must have an
 * accessibility test (an axe audit in test/component/), or be explicitly
 * skipped with a justification below.
 *
 * When this fails, a component was added without an a11y test. To fix:
 *   1. Add `expectNoA11yViolations(...)` for it in a test/component/*.spec.ts
 *   2. ...or add it to SKIPPED_COMPONENTS with a reason.
 *
 * Ported from npmx.dev's a11y-component-coverage test.
 */
const SKIPPED_COMPONENTS: Record<string, string> = {
  // Top-level orchestrator: owns fetch/streaming state and a full-page chat
  // layout. Its leaf blocks are audited individually; an isolated mount here
  // would assert little. Covered instead by the e2e a11y pass on /cms.
  "AuthoringPanel.vue": "Page-level orchestrator — audited via e2e on /cms",
};

const cmsDir = path.join(import.meta.dirname, "../../src/cms");
const componentTestDir = path.join(import.meta.dirname, "../component");

function listVueFiles(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listVueFiles(full, base));
    else if (entry.name.endsWith(".vue")) out.push(path.relative(base, full).replaceAll("\\", "/"));
  }
  return out;
}

/** Collect every `@/cms/...vue` imported by a test file that also runs axe. */
function auditedComponents(testDir: string): Set<string> {
  const audited = new Set<string>();
  const importRe = /from\s+['"]@\/cms\/([^'"]+\.vue)['"]/g;

  for (const file of fs.readdirSync(testDir)) {
    if (!file.endsWith(".spec.ts") && !file.endsWith(".test.ts")) continue;
    const content = fs.readFileSync(path.join(testDir, file), "utf8");
    if (!content.includes("expectNoA11yViolations")) continue;
    for (const match of content.matchAll(importRe)) audited.add(match[1]!);
  }
  return audited;
}

describe("a11y component coverage", () => {
  const components = listVueFiles(cmsDir);
  const audited = auditedComponents(componentTestDir);

  it("audits every cms component (or explicitly skips it)", () => {
    const missing = components.filter(c => !audited.has(c) && !(c in SKIPPED_COMPONENTS));
    expect(
      missing,
      `Missing a11y tests for:\n${missing.map(c => `  - ${c}`).join("\n")}\n\n` +
        "Add expectNoA11yViolations(...) in test/component/, or add to " +
        "SKIPPED_COMPONENTS with a reason.",
    ).toEqual([]);
  });

  it("has no obsolete SKIPPED_COMPONENTS entries", () => {
    const obsolete = Object.keys(SKIPPED_COMPONENTS).filter(c => !components.includes(c));
    expect(obsolete, `Remove obsolete skips: ${obsolete.join(", ")}`).toEqual([]);
  });

  it("does not skip components that are actually audited", () => {
    const redundant = Object.keys(SKIPPED_COMPONENTS).filter(c => audited.has(c));
    expect(
      redundant,
      `These are tested — remove from SKIPPED_COMPONENTS: ${redundant.join(", ")}`,
    ).toEqual([]);
  });
});
