import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const out = ".preview";
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(2400);
await page.locator("#kerja").scrollIntoViewIfNeeded();
await page.waitForTimeout(700);

const pacs = page.getByRole("button", { name: /SASTRO PACS/ });
await pacs.click();
await page.waitForTimeout(800);

const pacsExpanded = await pacs.getAttribute("aria-expanded");
const pacsPanel = page.locator("#proyek-panel-sastro-pacs");
const pacsOpen = await pacsPanel.getAttribute("data-open");
const pacsHeight = await pacsPanel
  .locator(".expand-inner")
  .evaluate((element) => Math.round(element.getBoundingClientRect().height));
await page.screenshot({ path: `${out}/inline-pacs.png` });

const samco = page.getByRole("button", { name: /SAMCO SLC/ });
await samco.click();
await page.waitForTimeout(800);
const samcoExpanded = await samco.getAttribute("aria-expanded");
const samcoPanel = page.locator("#proyek-panel-samco-slc");
const samcoOpen = await samcoPanel.getAttribute("data-open");
const ndaVisible = await samcoPanel
  .getByText(/perjanjian kerahasiaan/i)
  .isVisible()
  .catch(() => false);
const pacsClosed = await pacsPanel.getAttribute("data-open");
await page.screenshot({ path: `${out}/inline-nda.png` });

const checks = {
  pacsExpanded: pacsExpanded === "true",
  pacsOpen: pacsOpen === "true",
  pacsHeight: pacsHeight > 100,
  samcoExpanded: samcoExpanded === "true",
  samcoOpen: samcoOpen === "true",
  ndaVisible,
  previousPanelClosed: pacsClosed === "false",
};
console.log(checks);
console.log(`pacs panel height: ${pacsHeight}px`);

await browser.close();
if (Object.values(checks).some((pass) => !pass)) {
  console.error("FAIL: inline project expansion is not behaving as expected.");
  process.exitCode = 1;
} else {
  console.log("PASS: inline project expansion works, NDA placeholder is visible.");
}
