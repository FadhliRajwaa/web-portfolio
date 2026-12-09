import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const URL = process.env.LIVE_URL ?? "https://www.fadhliportfolio.my.id";
const out = ".preview";
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text().slice(0, 160));
});
page.on("pageerror", (error) => errors.push(`ERR ${error.message.slice(0, 160)}`));

const started = Date.now();
await page.goto(URL, { waitUntil: "networkidle", timeout: 120000 });
await page.waitForTimeout(1500);

const state = await page.evaluate(() => ({
  title: document.title,
  h1: document.querySelector("h1")?.innerText.replace(/\n/g, " "),
  projects: document.querySelectorAll(".project-row").length,
  aiCards: document.querySelectorAll(".ai-skill-card").length,
  workflowSteps: document.querySelectorAll(".workflow-step").length,
  overflow: document.documentElement.scrollWidth - window.innerWidth,
  order: [...document.querySelectorAll("main section, footer")].map(
    (section) => section.id || section.tagName,
  ),
}));

await page.locator("#cara-kerja").scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
const rail = await page.evaluate(() => {
  const fills = [...document.querySelectorAll("#cara-kerja .workflow-rail-fill")];
  const visibleRail = fills
    .map((fill) => fill.parentElement)
    .find((parent) => parent && getComputedStyle(parent).display !== "none");
  const circle = document.querySelector(
    "#cara-kerja .workflow-step > span[aria-hidden]",
  );
  if (!visibleRail || !circle) return null;
  const railBox = visibleRail.getBoundingClientRect();
  const circleBox = circle.getBoundingClientRect();
  return {
    railCenter: Math.round(railBox.top + railBox.height / 2),
    circleCenter: Math.round(circleBox.top + circleBox.height / 2),
    gap: Math.abs(
      Math.round(
        railBox.top +
          railBox.height / 2 -
          (circleBox.top + circleBox.height / 2),
      ),
    ),
  };
});

await page.screenshot({ path: `${out}/live-home.png` });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
const mobileOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - window.innerWidth,
);
await page.screenshot({ path: `${out}/live-mobile.png` });

const expectedOrder = [
  "atas",
  "SECTION",
  "kerja",
  "pengalaman",
  "keahlian",
  "skill-ai",
  "cara-kerja",
  "kontak",
];
const orderMatches = state.order.join(",") === expectedOrder.join(",");

console.log(
  JSON.stringify(
    {
      ...state,
      loadMs: Date.now() - started,
      orderMatches,
      rail,
      mobileOverflow,
      consoleErrors: errors,
    },
    null,
    2,
  ),
);

await browser.close();

const failed =
  state.projects !== 8 ||
  state.aiCards !== 4 ||
  state.workflowSteps !== 4 ||
  state.overflow !== 0 ||
  mobileOverflow !== 0 ||
  errors.length > 0 ||
  !rail ||
  rail.gap > 2 ||
  !orderMatches;
if (failed) {
  console.error("FAIL: live smoke test found a problem.");
  process.exitCode = 1;
} else {
  console.log("PASS: live homepage matches the expected structure and rail alignment.");
}
