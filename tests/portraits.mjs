// Generate one small transparent sheet from the game's own sprite stacks.
// Run with npm run dev on port 5173 after changing the roster.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  await p.goto("http://localhost:5173/?debug=1");
  await p.waitForSelector("select");
  const data = await p.evaluate(async () => {
    const { animals } = await import("/src/animals.ts");
    const { choose, sprite } = await import("/src/render.ts");
    const { Motion } = await import("/src/motion.ts");
    const sheet = document.createElement("canvas");
    sheet.width = 160 * animals.length;
    sheet.height = 144;
    const c = sheet.getContext("2d");
    const sp = sprite();
    for (let i = 0; i < animals.length; i++) {
      choose(i);
      const m = new Motion();
      for (let n = 0; n < 28; n++) m.step(9);
      sp.draw(m.pose, 0, -5);
      c.drawImage(sp.c, 16, 5, 160, 144, i * 160, 0, 160, 144);
    }
    return sheet.toDataURL().split(",")[1];
  });
  writeFileSync("public/roster.png", Buffer.from(data, "base64"));
} finally {
  await browser.close();
}
