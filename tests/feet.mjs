import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto("http://localhost:5173");
  await p.waitForSelector(".picker");
  const click = (name) => p.click('[data-act="' + name + '"]');
  await click("roster");
  const ids = await p
    .locator(".cards button")
    .evaluateAll((cards) => cards.map((card) => card.dataset.animal));
  await p.keyboard.press("Escape");
  for (const id of ids) {
    await p.click(".openRoster");
    await p.click('[data-animal="' + id + '"]');
    await click("watch");
    await p.locator("[name=distance]").evaluate((e) => {
      e.value = 0;
      e.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click("freeze");
    await p.evaluate(async (id) => {
      document.body.dataset.animal = id;
      const strip = document.createElement("canvas");
      strip.id = "feet";
      strip.width = 1080;
      strip.height = 448;
      strip.style.cssText =
        "position:fixed;top:0;left:0;z-index:10;width:1080px!important;height:448px!important";
      const ctx = strip.getContext("2d"),
        src = document.querySelector("#app canvas");
      for (let i = 0; i < 24; i++) {
        document.querySelector("[data-act=advance]").click();
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
        const sx = src.width / 390,
          sy = src.height / 844;
        if (i % 2 === 0)
          ctx.drawImage(
            src,
            15 * sx,
            570 * sy,
            360 * sx,
            150 * sy,
            (i % 6) * 180,
            Math.floor(i / 6) * 112,
            360,
            112,
          );
        const data = src
          .getContext("2d")
          .getImageData(70 * sx, 693 * sy, 250 * sx, 8 * sy).data;
        let feet = 0;
        for (let j = 0; j < data.length; j += 4)
          if (
            data[j + 2] > (document.body.dataset.animal === "3" ? 60 : 99) &&
            data[j + 1] < 160 &&
            data[j] - data[j + 1] > 35 &&
            data[j + 1] - data[j + 2] < 30
          )
            feet++;
        if (feet < 20)
          throw Error(
            "Animal " +
              id +
              " no supporting paw on frame " +
              i +
              " pixels " +
              feet,
          );
      }
      document.body.append(strip);
    }, id);
    await p.setViewportSize({ width: 1080, height: 844 });
    await p.locator("#feet").screenshot({ path: "/tmp/feet" + id + ".png" });
    await p.locator("#feet").evaluate((e) => e.remove());
    await p.setViewportSize({ width: 390, height: 844 });
    await click("pause");
    await click("title");
  }
} finally {
  await b.close();
}
