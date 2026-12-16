import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...rest) {
      const ctx = get.call(this, name, ...rest);
      if (name === "webgl2") window.gl = ctx;
      return ctx;
    };
  });
  await p.goto("http://localhost:5173/?game=1");
  await p.selectOption("details select", { index: 2 });
  await p.click("[data-act=endless]");
  await p.click("[data-act=branch]");
  await p.click("summary");
  await p.waitForTimeout(1400);
  await p.screenshot({ path: "/tmp/low.png" });
  assert.equal(await p.evaluate(() => gl.getError()), 0);
  await p.evaluate(() => {
    window.ext = gl.getExtension("WEBGL_lose_context");
    ext.loseContext();
  });
  await p.waitForSelector("[data-act=run]");
  await p.evaluate(() => ext.restoreContext());
  await p.waitForFunction(() => !gl.isContextLost());
  await p.click("[data-act=run]");
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => gl.getError()), 0);
  await p.screenshot({ path: "/tmp/restored.png" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
