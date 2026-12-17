// Rasterize the game's own SVG at native resolution. No network assets.
import sharp from "sharp";
import { readFile, readdir } from "node:fs/promises";
const svg = await readFile("public/icon.svg", "utf8");
const ios = "ios/App/App/Assets.xcassets";
const res = "android/app/src/main/res";
async function render(path, size, ratio = 1) {
  const edge = Math.round(size * ratio);
  const logo = await sharp(Buffer.from(svg), { density: 1000 })
    .resize(edge, edge)
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 3, background: "#508857" },
  })
    .composite([{ input: logo }])
    .removeAlpha()
    .png({ palette: true })
    .toFile(path);
}
await render(ios + "/AppIcon.appiconset/AppIcon-512@2x.png", 1024, 0.9);
for (const name of await readdir(ios + "/Splash.imageset")) {
  if (name.endsWith(".png"))
    await render(ios + "/Splash.imageset/" + name, 1536, 0.22);
}
for (const [dpi, scale] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  const dir = res + "/mipmap-" + dpi + "/ic_launcher";
  await render(dir + ".png", 48 * scale);
  await render(dir + "_round.png", 48 * scale);
  await render(dir + "_foreground.png", 108 * scale, 0.62);
}
for (const dir of await readdir(res)) {
  if (
    dir.startsWith("drawable") &&
    (await readdir(res + "/" + dir)).includes("splash.png")
  )
    await render(res + "/" + dir + "/splash.png", 768, 0.22);
}
