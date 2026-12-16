import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("http://localhost:5173");
  const click = (name) => p.tap('[data-act="' + name + '"]');
  const shot = (name) => p.screenshot({ path: "docs/" + name + ".png" });
  await p.waitForSelector(".menu");
  await shot("title");
  await click("watch");
  await click("focus");
  await p.locator("[name=distance]").evaluate((e) => {
    e.value = 0;
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await p.waitForTimeout(900);
  await shot("watch");
  await click("freeze");
  await click("advance");
  await click("freeze");
  await click("rate-2");
  await click("view-run");
  await click("hide");
  assert.equal(await p.locator("article button").count(), 0);
  await p.waitForTimeout(3800);
  await shot("tunnel");
  await p.touchscreen.tap(150, 500);
  await click("view-slide");
  await click("rate-0.25");
  await click("pause");
  await click("title");
  await click("timed");
  await p.waitForTimeout(1100);
  await shot("timed");
  console.log(await p.locator(".hud").innerText());
  await click("pause");
  await p.waitForTimeout(1200);
  await click("run");
  await p.waitForTimeout(260);
  assert.match(await p.locator(".hud").innerText(), /59 秒/);
  await p.waitForSelector("[data-act=retry]", { timeout: 70000 });
  console.log(await p.locator(".panel").innerText());
  assert(await p.evaluate(() => JSON.parse(localStorage.fluffy).timedBest > 0));
  await click("retry");
  await p.waitForTimeout(300);
  assert.match(await p.locator(".hud").innerText(), /60 秒/);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
