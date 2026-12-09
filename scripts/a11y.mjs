import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const browser = await chromium.launch();
let failures = 0;

async function audit(label, page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  console.log(`${label}: ${results.violations.length} violation(s)`);
  for (const violation of results.violations) {
    failures += 1;
    console.log(`- [${violation.impact}] ${violation.id}: ${violation.help}`);
    for (const node of violation.nodes.slice(0, 3)) {
      console.log(`    target: ${node.target.join(" ")}`);
    }
  }
}

for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: scheme,
    // Entrance fades can leave text at partial opacity mid-audit; audit the
    // settled reduced-motion state instead of racing the GSAP timeline.
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForLoadState("load", { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(1600);
  await audit(`homepage ${scheme}`, page);

  // The palette is a dialog with its own focus trap: audit it open too.
  await page.keyboard.press("Control+K");
  await page.waitForTimeout(400);
  await audit(`palette open ${scheme}`, page);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  await context.close();
}

// Mobile is the layout most likely to regress; audit the default light view.
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1200);
  await audit("homepage mobile 390", page);
  await context.close();
}

await browser.close();
if (failures > 0) {
  console.error(`\nFAIL: ${failures} accessibility violation(s).`);
  process.exitCode = 1;
} else {
  console.log("\nPASS: 0 accessibility violations.");
}
