import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.goto("http://localhost:5173/?debug=1");
  await p.waitForSelector("select");
  const data = await p.evaluate(async () => {
    const render = await import("/src/render.ts");
    const { Motion } = await import("/src/motion.ts");
    const { sprite, choose } = render;
    const sp = sprite(),
      out = document.createElement("canvas");
    const ids = [8, 10, 13, 2, 3, 5, 6, 7, 1, 0, 4, 9, 11, 12, 14];
    out.width = 112 * 9;
    out.height = 112 * ids.length;
    const c = out.getContext("2d");
    c.fillStyle = "#95d5bb";
    c.fillRect(0, 0, out.width, out.height);
    ids.forEach((id, row) => {
      choose(id);
      const m = new Motion();
      for (let n = 0; n < 84; n++) m.step();
      for (let i = 0; i < 9; i++) {
        sp.draw(m.pose, 0, -4);
        c.drawImage(sp.c, i * 112, row * 112, 112, 112);
        for (let k = 0; k < 8; k++) m.step();
      }
    });
    // Track visible tail pixels relative to the torso, after all shader transforms.
    // Recolour only this test page's geometry, retaining normal depth and occlusion.
    const probe = sprite();
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.canvas.width = ctx.canvas.height = 192;
    const sweeps = [];
    for (const id of ids.slice(0, 7)) {
      choose(id);
      const v = render.model.vertices;
      for (let i = 0; i < v.length; i += 10) {
        v[i + 7] = Number(v[i + 3] === 1);
        v[i + 8] = Number(v[i + 3] === 0);
        v[i + 9] = 0;
      }
      const m = new Motion();
      const dx = [];
      for (let n = 0; n < 180; n++) {
        m.step();
        if (n < 60 || n % 4) continue;
        probe.draw(m.pose, 0, -4);
        ctx.clearRect(0, 0, 192, 192);
        ctx.drawImage(probe.c, 0, 0);
        const pixels = ctx.getImageData(0, 0, 192, 192).data;
        let tail = 0,
          body = 0,
          nt = 0,
          nb = 0;
        for (let k = 0; k < pixels.length; k += 4) {
          const x = (k / 4) % 192;
          if (pixels[k]) {
            tail += x;
            nt++;
          }
          if (pixels[k + 1]) {
            body += x;
            nb++;
          }
        }
        if (nt && nb) dx.push(tail / nt - body / nb);
      }
      sweeps.push([id, dx.length, Math.min(...dx), Math.max(...dx)]);
    }
    return { sheet: out.toDataURL().split(",")[1], sweeps };
  });
  assert(data.sheet.length > 10000);
  writeFileSync("/tmp/tails.png", Buffer.from(data.sheet, "base64"));
  console.table(data.sweeps);
  for (const [id, count, min, max] of data.sweeps) {
    assert(
      count >= 27 && min < -6 && max > 6,
      "Visible left and right tail swing for animal " + id,
    );
  }
} finally {
  await b.close();
}
