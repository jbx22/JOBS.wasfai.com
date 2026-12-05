import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

test("production Settings opens real ZATCA and EXPRO vacancies on mobile", { timeout: 220_000 }, async () => {
  const url = "https://jobs.wasfai.com";
  let release;
  for (let n = 0; n < 28; n++) {
    const version = await fetch(url + "/api/version", { signal: AbortSignal.timeout(7000), cache: "no-store" }).then(res => res.json()).catch(() => null);
    release = version?.release;
    if (release === "jobs87") break;
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
  assert.equal(release, "jobs87");
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    for (const [board, name] of [["saudi-zatca", "ZATCA"], ["saudi-expro", "EXPRO"]]) {
      await page.goto(url + "/settings", { waitUntil: "domcontentloaded", timeout: 18000 });
      const row = page.locator(".central-source").filter({ hasText: name });
      const vacancies = row.getByRole("link", { name: "عرض الشواغر المنشورة" });
      await vacancies.waitFor({ timeout: 15000 });
      assert.equal(await vacancies.getAttribute("href"), "/vacancies?source_id=" + board);
      await Promise.all([page.waitForURL(route => route.pathname === "/vacancies" && route.searchParams.get("source_id") === board), vacancies.click()]);
      const posting = page.locator(".recruitment-list article h2 a").first();
      await posting.waitFor();
      const title = await posting.textContent();
      const detail = new URL(await posting.getAttribute("href"), url);
      assert.equal(detail.searchParams.get("source_id"), board);
      await Promise.all([page.waitForURL(detail.href), posting.click()]);
      const prepare = page.getByRole("link", { name: "جهّز السيرة وخطاب التقديم" });
      await prepare.waitFor();
      assert.ok((await prepare.getAttribute("href")).includes("vacancy=i-"));
      console.log("LIVE-PASS", name, title, "opened from Settings with tailoring action");
    }
    await page.goto(url + "/settings", { waitUntil: "domcontentloaded", timeout: 18000 });
    const sources = await fetch(url + "/api/sources", { signal: AbortSignal.timeout(10000) }).then(res => res.json());
    for (const [id, name] of [["saudi-sama", "SAMA"], ["saudi-misa", "MISA"]]) {
      const row = page.locator(".central-source").filter({ hasText: name });
      await row.waitFor();
      const source = sources.sources.find(item => item.id === id);
      const links = row.getByRole("link", { name: "عرض الشواغر المنشورة" });
      assert.equal(await links.count(), source?.job_count > 0 ? 1 : 0);
      assert.equal(await row.getByRole("link", { name: "موقع التوظيف الرسمي" }).count(), 1);
      console.log("LIVE-PASS", name, "count", source?.job_count, "and official site link");
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  } finally {
    await browser.close();
  }
});
