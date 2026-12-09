import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SELECTOR = ".project-row, .flow-card, .cap-card";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(2500);

// Walk the page like a reader.
const height = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y <= height; y += 500) {
  await page.evaluate((value) => window.scrollTo(0, value), y);
  await page.waitForTimeout(180);
}
await page.waitForTimeout(1200);

const report = await page.evaluate((selector) => {
  const elements = [...document.querySelectorAll(selector)];
  const hidden = elements.filter(
    (element) => Number(getComputedStyle(element).opacity) < 0.95,
  );
  return {
    total: elements.length,
    hidden: hidden.length,
    labels: hidden.slice(0, 4).map((element) => element.textContent.slice(0, 30)),
  };
}, SELECTOR);
console.log("after walk:", JSON.stringify(report));

// Jump test: fresh page, jump straight to the bottom (deep-link / restore).
const page2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page2.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
await page2.waitForTimeout(2000);
await page2.evaluate(() => window.scrollTo(0, 5200));
await page2.waitForTimeout(1600);
const jump = await page2.evaluate((selector) => {
  const elements = [...document.querySelectorAll(selector)];
  return {
    total: elements.length,
    hidden: elements.filter(
      (element) => Number(getComputedStyle(element).opacity) < 0.95,
    ).length,
  };
}, SELECTOR);
console.log("after jump:", JSON.stringify(jump));

await browser.close();
if (report.hidden > 0 || jump.hidden > 0) {
  process.exitCode = 1;
}
