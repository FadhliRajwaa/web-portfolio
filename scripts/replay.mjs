import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(2200);

async function opacity(selector) {
  return page.evaluate((value) => {
    const element = document.querySelector(value);
    return element ? Number(getComputedStyle(element).opacity) : null;
  }, selector);
}

async function test(selector, label) {
  await page.evaluate((value) => {
    document.querySelector(value)?.scrollIntoView({ block: "center" });
  }, selector);
  // CSS `scroll-behavior: smooth` applies to scrollIntoView, so give the
  // scroll and the 0.7s GSAP tween enough time to settle before sampling.
  await page.waitForTimeout(1800);
  const entered = await opacity(selector);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1300);
  const left = await opacity(selector);

  await page.evaluate((value) => {
    document.querySelector(value)?.scrollIntoView({ block: "center" });
  }, selector);
  await page.waitForTimeout(1800);
  const returned = await opacity(selector);

  const pass = entered > 0.99 && left < 0.05 && returned > 0.99;
  console.log(
    `${label}: enter=${entered} leave=${left} return=${returned} ${pass ? "PASS" : "FAIL"}`,
  );
  return pass;
}

const checks = [
  await test(".ai-skill-card", "ai-skill-card"),
  await test(".workflow-step", "workflow-step"),
];

await browser.close();
if (checks.some((pass) => !pass)) {
  process.exitCode = 1;
}
