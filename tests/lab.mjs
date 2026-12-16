import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error" || m.text().includes("GL_INVALID"))
    errors.push(m.text());
});
try {
  await p.goto("http://localhost:5173/?debug=1");
  await p.waitForSelector("button", { timeout: 5000 });
  const click = (name) => p.getByText(name, { exact: true }).click();
  await click("停止/再開");
  for (const name of ["後方", "斜め", "側面", "正面", "後方"]) {
    await click(name);
    await p.waitForTimeout(80);
    await p.locator("canvas").screenshot({ path: "/tmp/" + name + ".png" });
  }
  await p.evaluate(async () => {
    const src = document.querySelector("canvas"),
      dst = document.createElement("canvas");
    dst.style.width = "960px";
    dst.id = "strip";
    dst.width = 960;
    dst.height = 480;
    const ctx = dst.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#fff2cd";
    ctx.fillRect(0, 0, 960, 480);
    const click = (n) =>
      Array.from(document.querySelectorAll("button"))
        .find((b) => b.textContent === n)
        .click();
    for (const [i, frames] of [0, 5, 6, 5, 5, 17, 21, 5].entries()) {
      if (i === 4) click("ジャンプ");
      for (let j = 0; j < frames; j++) click("コマ送り");
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
      ctx.drawImage(src, (i % 4) * 240, Math.floor(i / 4) * 240, 240, 240);
    }
    document.body.prepend(dst);
  });
  await p.locator("#strip").screenshot({ path: "docs/motion.png" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
