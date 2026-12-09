import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280, 1440, 1920];
const ONCE_REVEALS = ".project-row, .flow-card, .cap-card";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const logs = [];
page.on("console", (message) => {
  if (["error", "warning"].includes(message.type())) {
    logs.push(`[${message.type()}] ${message.text().slice(0, 180)}`);
  }
});
page.on("pageerror", (error) => logs.push(`[pageerror] ${error.message.slice(0, 180)}`));

await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(2600);

const overflow = [];
for (const width of WIDTHS) {
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(320);
  const delta = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  overflow.push({ width, delta });
  console.log(`overflow@${width} = ${delta}`);
}

// Walk the page like a reader so every once-only reveal has fired.
const height = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y <= height; y += 500) {
  await page.evaluate((value) => window.scrollTo(0, value), y);
  await page.waitForTimeout(140);
}
await page.waitForTimeout(900);

const stuck = await page.evaluate((selector) => {
  const elements = [...document.querySelectorAll(selector)];
  return elements
    .filter((element) => Number(getComputedStyle(element).opacity) < 0.95)
    .map((element) => element.className.toString().slice(0, 60));
}, ONCE_REVEALS);
console.log("stuck-invisible once-reveals:", stuck.length, stuck);

// At 1024 the six nav links plus the search button are tightest; verify no collision.
await page.setViewportSize({ width: 1024, height: 900 });
await page.waitForTimeout(250);
const navGap = await page.evaluate(() => {
  const lastLink = document.querySelector("header nav li:last-child a");
  const search = document.querySelector("[data-command-palette-trigger]");
  if (!lastLink || !search) return null;
  return Math.round(
    search.getBoundingClientRect().left - lastLink.getBoundingClientRect().right,
  );
});
console.log(`nav gap @1024 = ${navGap}px`);

const overflowFailures = overflow.filter((row) => row.delta !== 0);
await browser.close();

if (overflowFailures.length || stuck.length || logs.length || (navGap !== null && navGap < 0)) {
  console.error("\nFAIL: layout audit found a problem.");
  if (logs.length) console.error(logs.join("\n"));
  process.exitCode = 1;
} else {
  console.log("\nPASS: 0 overflow, 0 stuck once-reveals, 0 console issues, nav has room.");
}
