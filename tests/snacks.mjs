import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("http://localhost:5173/");
  const click = (k) => p.tap('[data-act="' + k + '"]');
  await p.waitForSelector(".picker");
  const foods = new Set();
  for (let i = 0; i < 15; i++) {
    await p.tap(".openRoster");
    await p.tap('[data-animal="' + String(i) + '"]');
    foods.add(await p.locator(".snackIcon").getAttribute("aria-label"));
  }
  assert.equal(foods.size, 15);
  await p.screenshot({ path: "/tmp/title-new.png" });
  await click("endless");
  await p.waitForTimeout(1050);
  await p.screenshot({ path: "/tmp/run-new.png" });
  await click("pause");
  await p.tap(".openRoster");
  await p.tap('[data-animal="1"]');
  await click("run");
  await p.waitForTimeout(300);
  assert.match(await p.locator(".progress").innerText(), /にんじん/);
  await p.screenshot({ path: "/tmp/run-rabbit.png" });
  await click("pause");

  await p.goto("http://localhost:5173/?game=1");
  await p.check("[name=safe]");
  await p.tap("summary");
  await p.tap(".openRoster");
  await p.tap('[data-animal="8"]');
  await click("endless");
  const at = async (d) =>
    p.waitForFunction(
      (d) => +document.querySelector("pre").dataset.distance >= d,
      d,
      { timeout: 18000 },
    );
  const shot = (n) =>
    p.locator("#app").screenshot({ path: "/tmp/" + n + ".png" });
  await at(12);
  await p.keyboard.down("ArrowRight");
  await p.waitForFunction(
    () => +document.querySelector("pre").dataset.x > 0.28,
  );
  await p.keyboard.up("ArrowRight");
  await at(33.8);
  await p.keyboard.press("Space");
  await at(51);
  await p.waitForFunction(
    () => +document.querySelector("pre").dataset.fever > 0,
    null,
    { timeout: 3000 },
  );
  await shot("fever");
  await at(74);
  await p.keyboard.press("ArrowDown");
  await at(100);
  await shot("fork");
  await at(110);
  await p.keyboard.press("Space");
  await at(116);
  assert.match(await p.locator(".cue").innerText(), /分かれ道クリア/);
  await at(137);
  await shot("sakura");
  await p.keyboard.down("Shift");
  await at(260);
  await shot("autumn");
  await at(389);
  await shot("night");
  assert.match(await p.locator(".task").innerText(), /月あかりの森/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
