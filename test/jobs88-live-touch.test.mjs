import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

test("production touch navigation from a Saudi source to a vacancy", { timeout: 275_000 }, async () => {
  const origin = "https://jobs.wasfai.com";
  let release;
  for (let attempt = 0; attempt < 36; attempt++) {
    const version = await fetch(origin + "/api/version", { signal: AbortSignal.timeout(7000), cache: "no-store" })
      .then(response => response.json()).catch(() => null);
    release = version?.release;
    if (release === "jobs88") break;
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
  assert.equal(release, "jobs88");
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  try {
    const device = { viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true, serviceWorkers: "block" };
    const page = await browser.newPage(device);
    await page.goto(origin + "/jobs?view=browse&source_id=saudi-zatca", { waitUntil: "domcontentloaded" });
    const chip = page.locator(".applied-filter").first();
    await chip.waitFor();
    const hitArea = await chip.boundingBox();
    assert.ok(hitArea.height >= 44 && hitArea.width >= 44);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const vacancy = page.locator(".job-search-card").first().getByRole("link", { name: "تفاصيل الإعلان" });
    const url = new URL(await vacancy.getAttribute("href"), origin);
    await Promise.all([page.waitForURL(url.href), vacancy.tap()]);
    const primary = page.getByRole("link", { name: "جهّز السيرة وخطاب التقديم" });
    const rect = await primary.boundingBox();
    assert.ok(rect.height >= 44 && rect.y >= 0 && rect.y + rect.height <= 720);
    assert.equal(await primary.evaluate(control => getComputedStyle(control).position), "fixed");
    await Promise.all([page.waitForURL(u => u.pathname === "/jobs" && u.searchParams.has("vacancy")), primary.tap()]);
    await page.getByRole("heading", { name: "الإعلان المحدد" }).waitFor();
    console.log("LIVE-PASS 320px touch: source filter, vacancy details and prepare-action handoff");
    const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    await desktop.goto(url.href, { waitUntil: "domcontentloaded" });
    const desktopAction = desktop.getByRole("link", { name: "جهّز السيرة وخطاب التقديم" });
    assert.equal(await desktopAction.evaluate(control => getComputedStyle(control).position), "static");
    console.log("LIVE-PASS 1280px desktop: vacancy action remains in its content layout");
  } finally {
    await browser.close();
  }
});
