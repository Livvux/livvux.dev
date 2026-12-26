const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("response", response => {
      if (response.status() >= 400) errors.push([response.status(), response.url().split("?")[0]]);
    });
    await page.goto((process.env.TEST_BASE_URL || "http://localhost:3000") + "/#projects");
    const titles = page.locator("#projects h3");
    const pause = page.getByRole("button", { name: "Pause projects" });
    const x = async (item) => (await item.boundingBox()).x;
    await pause.waitFor();
    await page.waitForTimeout(1400);
    const start = await x(titles.first());
    await page.waitForTimeout(600);
    assert.ok(start - await x(titles.first()) > 5);
    await page.mouse.move(720, 400);
    const held = await x(titles.first());
    await page.waitForTimeout(350);
    assert.equal(await x(titles.first()), held);
    await pause.click();
    await page.getByRole("button", { name: "Previous project" }).click();
    assert.ok(await x(titles.last()) < await x(titles.first()));
    await page.getByRole("button", { name: "Next project" }).click();
    assert.ok(await x(titles.first()) < await x(titles.nth(1)) && await x(titles.first()) < 300);
    await page.getByRole("button", { name: "Play projects" }).click();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    const focused = page.locator("#projects a:focus");
    await focused.waitFor();
    const left = await x(focused);
    assert.ok(left > 0 && left < 1440);
    await page.waitForTimeout(350);
    assert.equal(await x(focused), left);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await pause.waitFor({ state: "hidden" });
    assert.equal((await titles.first().boundingBox()).y, (await titles.nth(1).boundingBox()).y);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(await x(titles.first()), await x(titles.nth(1)));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log("Projects desktop, wrap, focus, reduced motion and mobile passed");
  } finally {
    await browser.close();
  }
})();
