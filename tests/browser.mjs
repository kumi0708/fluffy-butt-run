import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = createServer((req, res) => {
  if (req.url === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }
  const file =
    new URL(req.url, "http://localhost").pathname.slice(5) || "index.html";
  if (file.includes("..")) return res.end();
  try {
    const body = readFileSync("dist/" + file);
    res.setHeader(
      "Content-Type",
      {
        js: "text/javascript",
        css: "text/css",
        html: "text/html",
        svg: "image/svg+xml",
        webmanifest: "application/manifest+json",
        png: "image/png",
      }[file.split(".").pop()],
    );
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port + "/run/";
const b = await chromium.launch({ channel: "chrome" }),
  errors = [];
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("GL_INVALID"))
      errors.push(m.text());
  });
  console.log(b.version());
  const click = (k) => p.click('[data-act="' + k + '"]');
  await p.goto(url + "icon.svg");
  await p.evaluate(async () => {
    await caches.open("fluffy-" + new URL("./", location.href).href + "-old");
  });
  await p.goto(url);
  await p.waitForSelector(".menu");
  console.log(
    await p.evaluate(async () => (await navigator.serviceWorker.ready).scope),
  );
  for (const [width, height] of [
    [360, 800],
    [430, 932],
    [844, 390],
    [1280, 800],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(140);
    const rect = await p.locator("#app > canvas").boundingBox();
    console.log(width, height, rect);
    assert(
      rect.width > 150 &&
        rect.y >= -1 &&
        rect.x >= -1 &&
        rect.height <= height + 1,
    );
  }
  await p.screenshot({ path: "docs/title.png" });
  await click("roster");
  assert.equal(await p.locator(".cards button").count(), 15);
  assert.equal(
    await p.locator(".cards [aria-pressed=true] b").innerText(),
    "ハムスター",
  );
  await p.screenshot({ path: "docs/roster.png" });
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog", { state: "detached" });
  await p.goto(url + "?animal=コツメカワウソ");
  await p.waitForSelector(".picker");
  assert.equal(await p.locator(".openRoster").innerText(), "コツメカワウソ");
  assert.equal(await p.locator(".snackIcon").getAttribute("title"), "カニ");
  await click("next");
  assert.equal(await p.locator(".openRoster").innerText(), "パンダ");
  await p.tap(".openRoster");
  await p.tap('[data-animal="14"]');
  await click("next");
  assert.equal(await p.locator(".openRoster").innerText(), "ハムスター");
  await p.waitForFunction(
    async () => !(await caches.keys()).some((x) => x.endsWith("-old")),
  );
  await click("settings");
  await p.locator("[name=auto]").uncheck();
  await click("back");
  await click("endless");
  await p.waitForTimeout(1780);
  await p.screenshot({ path: "docs/play.png" });
  await p.keyboard.press("Escape");
  await click("retry");
  await p.waitForSelector(".cue.damage", { timeout: 15000 });
  assert.match(await p.locator(".cue").textContent(), /ライフ/);
  await p.screenshot({ path: "docs/damage.png" });
  await p.waitForSelector("[data-act=retry]", { timeout: 35000 });
  console.log(await p.locator(".panel").innerText());
  await click("retry");
  await click("pause");
  await click("title");
  await p.goto(url + "?game=1");
  assert.equal(await p.locator("[name=auto]").count(), 0);
  await p.locator("[name=safe]").check();
  await p.locator("summary").click();
  await click("relax");
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: type === "End" ? [] : [{ x, y }],
    });
  async function swipe(x, y) {
    await touch("Start", 165, 510);
    await touch("Move", x, y);
    await touch("End");
  }
  const state = (s) =>
    p.waitForSelector("pre[data-state=" + s + "]", { state: "attached" });
  await swipe(260, 515);
  await p.waitForFunction(() => +document.querySelector("pre").dataset.x > 0.3);
  await swipe(165, 380);
  await state("air");
  await p.waitForTimeout(200);
  await p.locator("#app").screenshot({ path: "docs/jump.png" });
  await state("run");
  await touch("Start", 350, 48);
  await touch("Move", 345, 115);
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await touch("End");
  assert.equal(await p.locator(".panel").count(), 0);
  await state("slide");
  await touch("Start", 120, 540);
  await p.waitForFunction(
    () => +document.querySelector("pre").dataset.boost > 0.5,
  );
  await touch("End");
  assert(await p.evaluate(() => scrollY === 0 && visualViewport.scale === 1));
  await p.waitForTimeout(1250);
  console.log(await p.locator("pre").textContent());
  await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
  await cdp.send("Page.setWebLifecycleState", { state: "active" });
  console.log("visibility", await p.evaluate(() => document.visibilityState));
  if (!(await p.locator("[data-act=run]").count())) {
    console.log("simulate visibility event");
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
  }
  await click("run");
  await p.keyboard.press("Space");
  await state("air");
  await state("run");
  await p.keyboard.press("ArrowDown");
  await state("slide");
  await p.keyboard.down("Shift");
  await p.waitForFunction(
    () => +document.querySelector("pre").dataset.boost > 0.5,
  );
  await p.keyboard.up("Shift");
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector(".menu");
  console.log("offline OK", await p.evaluate(() => localStorage.fluffy));
  await p.goto(url + "?debug=1");
  await p.waitForSelector("button");
  for (const name of ["後方", "斜め", "側面", "正面"])
    await p.getByText(name, { exact: true }).click();
  for (const n of [1, 2])
    await p
      .locator("input")
      .nth(n)
      .evaluate((el) => {
        el.value = "90";
        el.dispatchEvent(new Event("input"));
      });
  await p.waitForTimeout(180);
  await p.locator("canvas").screenshot({ path: "/tmp/axis.png" });
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
  server.close();
}
