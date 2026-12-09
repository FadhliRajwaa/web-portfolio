import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

let total = 0;
let js = 0;
let img = 0;
let font = 0;
page.on("response", (response) => {
  const length = Number(response.headers()["content-length"] || 0);
  const type = response.headers()["content-type"] || "";
  total += length;
  if (type.includes("javascript")) js += length;
  else if (type.includes("image")) img += length;
  else if (type.includes("font") || response.url().endsWith(".woff2")) font += length;
});

await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
await page.waitForTimeout(3200);

const vitals = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const out = {};
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            out.lcp = Math.round(entry.startTime);
            out.lcpTag = entry.element?.tagName;
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) out.cls = Number(((out.cls ?? 0) + entry.value).toFixed(4));
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch {}
      const nav = performance.getEntriesByType("navigation")[0];
      out.dcl = Math.round(nav.domContentLoadedEventEnd);
      out.load = Math.round(nav.loadEventEnd);
      out.ttfb = Math.round(nav.responseStart);
      setTimeout(() => resolve(out), 1200);
    }),
);

console.log(
  `total=${(total / 1024).toFixed(0)}KB js=${(js / 1024).toFixed(0)}KB img=${(img / 1024).toFixed(0)}KB font=${(font / 1024).toFixed(0)}KB`,
);
console.log(JSON.stringify(vitals));
await browser.close();

if (typeof vitals.lcp === "number" && vitals.lcp > 1000) {
  console.error("FAIL: LCP above 1000ms.");
  process.exitCode = 1;
}
