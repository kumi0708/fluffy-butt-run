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
    if (m.type() === "error" || m.text().includes("GL_INVALID"))
      errors.push(m.text());
  });
  await p.goto("http://localhost:5173");
  const click = (k) => p.tap('[data-act="' + k + '"]');
  await p.waitForSelector(".picker");
  await p.screenshot({ path: "/tmp/title.png" });
  for (let i = 1; i < 15; i++) {
    await click("next");
    await p.waitForTimeout(250);
    await p.screenshot({ path: "/tmp/animal" + i + ".png" });
  }
  await p.reload();
  assert.equal(await p.locator(".openRoster").innerText(), "こじか");
  await click("watch");
  await click("pause");
  await p.tap(".openRoster");
  await p.tap('[data-animal="1"]');
  await click("run");
  await click("focus");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "/tmp/rabbit.png" });
  await p.goto("http://localhost:5173/?debug=1");
  await p.getByText("停止/再開", { exact: true }).click();
  await p.evaluate(async () => {
    const src = document.querySelector("canvas"),
      out = document.createElement("canvas");
    out.width = 720;
    out.height = 3600;
    out.id = "gallery";
    out.style.cssText = "width:720px;position:fixed;inset:0;margin:0";
    const c = out.getContext("2d");
    c.fillStyle = "#fff2cd";
    c.fillRect(0, 0, out.width, out.height);
    c.imageSmoothingEnabled = false;
    for (let i = 0; i < 15; i++) {
      const el = document.querySelector("select");
      el.value = i;
      el.dispatchEvent(new Event("change"));
      for (const [j, view] of ["後方", "斜め", "正面"].entries()) {
        Array.from(document.querySelectorAll("button"))
          .find((b) => b.textContent === view)
          .click();
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        c.drawImage(
          src,
          (i % 3) * 240,
          (Math.floor(i / 3) * 3 + j) * 240,
          240,
          240,
        );
      }
    }
    document.body.append(out);
  });
  await p.setViewportSize({ width: 720, height: 3600 });
  await p.locator("#gallery").screenshot({ path: "docs/animals.png" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
