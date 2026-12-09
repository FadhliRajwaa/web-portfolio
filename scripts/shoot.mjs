import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const outDir = process.argv[2] ?? ".preview";
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

async function shot(name, width, height, opts = {}) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: opts.scheme ?? "light",
  });
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForLoadState("load", { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(2600);
  if (opts.section) {
    await page.locator(opts.section).scrollIntoViewIfNeeded();
    await page.waitForTimeout(1400);
  }
  await page.screenshot({ path: `${outDir}/${name}.png` });
  await page.close();
}

const sections = [
  ["work", "#kerja"],
  ["exp", "#pengalaman"],
  ["cap", "#keahlian"],
  ["skill", "#skill-ai"],
  ["workflow", "#cara-kerja"],
  ["contact", "#kontak"],
];

await shot("hero", 1440, 940);
for (const [name, section] of sections) {
  await shot(name, 1440, 940, { section });
}
await shot("mobile-hero", 390, 844);
await shot("mobile-work", 390, 844, { section: "#kerja" });
await shot("dark-hero", 1440, 940, { scheme: "dark" });
await browser.close();
console.log("done");
