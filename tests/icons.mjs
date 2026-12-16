import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
for (const n of [192, 512]) {
  const p = await browser.newPage({ viewport: { width: n, height: n } });
  await p.goto(new URL("../public/icon.svg", import.meta.url).href);
  await p.screenshot({ path: "public/" + n + ".png" });
}
await browser.close();
