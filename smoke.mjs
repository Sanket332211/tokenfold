import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(12000);
  const url = "https://tokenfold-kappa.vercel.app/";
  await page.goto(url);
  assert.match(await page.locator(".big").innerText(), /4,320/);
  await page.locator("[name=requests]").fill("2000");
  await page.reload();
  assert.match(await page.locator(".big").innerText(), /86.40/);
  await page.locator(".add").click();
  await page.locator("[name=provider]").last().selectOption("Google");
  await page.locator("aside .primary").click();
  await page.locator(".totals").waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.match(page.url(), /[/]r[/][a-f0-9-]+$/);
  const shared = await browser.newPage();
  await shared.goto(page.url());
  await shared.locator(".totals").waitFor();
  assert.equal(
    await page.locator(".totals").innerText(),
    await shared.locator(".totals").innerText(),
  );
  assert.ok(
    (await shared.locator("main").innerText()).includes("Gemini Carbon"),
  );
  await shared.locator(".tools a").click();
  await shared.locator("#sample").click();
  await shared.getByRole("heading", { name: "Sample report" }).waitFor();
  console.log(
    "Public mobile edit, reload, share to clean session and sample passed.",
  );
} finally {
  await browser.close();
}
