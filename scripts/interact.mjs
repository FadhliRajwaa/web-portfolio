import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
const results = [];

function check(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

// 1. Initial focus must not be stolen by the palette's search trigger.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1600);
  const focus = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    isSearch: document.activeElement?.hasAttribute("data-command-palette-trigger"),
  }));
  check("initial focus is not the palette trigger", !focus.isSearch, JSON.stringify(focus));
  await context.close();
}

// 2. Palette opens from the nav button and restores focus to it.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1400);
  const trigger = page.locator("[data-command-palette-trigger]").first();
  await trigger.click();
  await page.waitForTimeout(350);
  const dialogOpen = (await page.locator('[role="dialog"]').count()) === 1;
  const inputFocused = await page.evaluate(
    () => document.activeElement?.getAttribute("role") === "combobox",
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const dialogClosed = (await page.locator('[role="dialog"]').count()) === 0;
  const focusRestored = await page.evaluate(
    () => document.activeElement?.hasAttribute("data-command-palette-trigger"),
  );
  check(
    "palette opens, traps focus, closes and restores",
    dialogOpen && inputFocused && dialogClosed && focusRestored,
    JSON.stringify({ dialogOpen, inputFocused, dialogClosed, focusRestored }),
  );
  await context.close();
}

// 3. Palette keyboard filter and execution.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.keyboard.press("Control+K");
  await page.waitForTimeout(350);
  await page.locator('[role="combobox"]').fill("sastro");
  await page.waitForTimeout(250);
  const options = await page.locator('[role="option"]').count();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  const dialogClosed = (await page.locator('[role="dialog"]').count()) === 0;
  const expanded = await page
    .locator("#proyek-panel-sastro-pacs")
    .getAttribute("data-open");
  check(
    "palette filters and opens the project",
    options >= 1 && dialogClosed && expanded === "true",
    JSON.stringify({ options, dialogClosed, expanded }),
  );
  await context.close();
}

// 4. Mobile drawer focus trap and Escape.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.waitForTimeout(350);
  const menu = page.locator("#menu-seluler");
  const menuOpen = await menu.isVisible();
  const focusInside = await page.evaluate(
    () => !!document.querySelector("#menu-seluler")?.contains(document.activeElement),
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  const menuClosed = (await page.locator("#menu-seluler").count()) === 0;
  const triggerFocused = await page.evaluate(
    () => document.activeElement?.getAttribute("aria-label") === "Buka menu",
  );
  check(
    "mobile drawer opens, traps focus, closes and restores",
    menuOpen && focusInside && menuClosed && triggerFocused,
    JSON.stringify({ menuOpen, focusInside, menuClosed, triggerFocused }),
  );
  await context.close();
}

// 5. Theme persists across reload.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.getByRole("button", { name: "Aktifkan mode gelap" }).click();
  await page.waitForTimeout(300);
  const dark = await page.evaluate(
    () => document.documentElement.getAttribute("data-theme") === "dark",
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const persisted = await page.evaluate(
    () => document.documentElement.getAttribute("data-theme") === "dark",
  );
  check("theme toggles and persists", dark && persisted, JSON.stringify({ dark, persisted }));
  await context.close();
}

// 6. English mode translates visible copy and aria labels.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    nav: document.querySelector("header nav")?.getAttribute("aria-label"),
    ticker: document.querySelector(".ticker")?.getAttribute("aria-label"),
    editor: document.querySelector("pre")?.getAttribute("aria-label"),
    backToTop: [...document.querySelectorAll("a")].some(
      (element) => element.textContent?.trim() === "Back to top",
    ),
  }));
  check(
    "English mode is complete on the homepage",
    state.lang === "en" &&
      state.nav === "Main navigation" &&
      state.ticker === "Technologies I use" &&
      state.editor === "Source code being typed" &&
      state.backToTop,
    JSON.stringify(state),
  );
  await context.close();
}

await browser.close();
const failed = results.filter((result) => !result.pass);
if (failed.length) {
  console.error(`\nFAIL: ${failed.length} interaction check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("\nPASS: all interaction checks passed.");
}
