import { webkit, devices } from "playwright";
import assert from "node:assert/strict";
const b = await webkit.launch();
try {
  const context = await b.newContext(devices["iPhone 13"]),
    p = await context.newPage();
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("http://localhost:5173/?game=1");
  await p.tap("summary");
  await p.tap("[data-act=relax]");
  await p.waitForTimeout(2100);
  console.log(b.version(), await p.locator("pre").textContent());
  await p.screenshot({ path: "/tmp/webkit.png", scale: "css" });
  const other = await p.context().newPage();
  await other.bringToFront();
  await p.waitForTimeout(200);
  console.log("background", await p.evaluate(() => document.visibilityState));
  await p.bringToFront();
  console.log("paused", await p.locator("[data-act=run]").count());
  if (!(await p.locator("[data-act=run]").count()))
    await p.tap("[data-act=pause]");
  await p.tap("[data-act=run]");
  await p.keyboard.press("Space");
  await p.waitForSelector("pre[data-state=air]", { state: "attached" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
