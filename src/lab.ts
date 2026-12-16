import { contactShadows } from "./feet";
import { config, defaults, dt, Motion, clamp } from "./motion";
import { active, animals } from "./animals";
import { choose, sprite, model } from "./render";
document.body.innerHTML = `<style>main{max-width:640px;margin:auto;text-align:center}canvas{width:min(100%,48vh);image-rendering:pixelated;display:block;margin:auto}button,select,a{background:#693d2e;color:white;border:none;border-radius:12px;padding:8px;margin:2px}label{display:flex;align-items:center;justify-content:space-between}section{padding:12px}</style><main><b>Character Lab　</b><select aria-label="キャラクター"></select><a href="?game=1">Game Lab</a><canvas width="320" height="320"></canvas><output></output><div></div><section></section><textarea></textarea></main>`;
const ctx = document.querySelector("canvas")!.getContext("2d")!,
  sp = sprite(),
  m = new Motion();
const params: Record<string, number> = {
  yaw: 0,
  pitch: -4,
  roll: 0,
  speed: 10,
  ...defaults,
};
let mode = "",
  rate = 1,
  paused = false,
  boost = false,
  turn = false;
const species = document.querySelector("select")!;
animals.forEach((a, i) => species.add(new Option(a.name, String(i))));
species.onchange = () => {
  choose(+species.value);
  load(active.gait);
};
const area = document.querySelector("textarea")!;
function button(name: string, fn: () => void) {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = fn;
  document.querySelector("div")!.append(b);
}
const sync: ((data: typeof params) => void)[] = [];
function load(data: Record<string, number>) {
  for (const f of sync) f(data);
}
for (const [key, v] of Object.entries(params)) {
  const l = document.createElement("label"),
    r = document.createElement("input");
  r.type = "range";
  r.min = String(
    key === "speed"
      ? 3
      : key in defaults
        ? key.includes("Damping")
          ? 0.3
          : key.includes("Frequency")
            ? 1
            : 0
        : -180,
  );
  r.max = String(key === "speed" ? 24 : key in defaults ? v * 2 : 180);
  r.step = ".01";
  const update = () => {
    params[key] = +r.value;
    l.firstChild!.textContent = key + " " + r.value;
    if (key in config) Object.assign(config, { [key]: +r.value });
  };
  l.append(key, r);
  document.querySelector("section")!.append(l);
  r.oninput = update;
  sync.push((o: typeof params) => {
    if (Number.isFinite(o[key])) {
      r.value = String(o[key]);
      update();
    }
  });
  r.value = String(v);
  update();
}
for (const [i, n] of ["後方", "斜め", "側面", "正面"].entries())
  button(n, () => load({ yaw: [0, 40, 90, 180][i], pitch: -4, roll: 0 }));
for (const n of ["積層", "断面", "面", "軸"]) button(n, () => (mode = n));
button("走る", () => {
  turn = boost = false;
  m.state = "run";
});
button("ジャンプ", () => m.jump());
button("着地", () => {
  m.state = "air";
  m.time = 0.52;
});
button("スライド", () => m.slide());
button("ブースト", () => (boost = !boost));
button("左右", () => (turn = !turn));
button("二次運動", () => (m.secondary = !m.secondary));
button("停止/再開", () => (paused = !paused));
let time = 0;
function tick() {
  time += dt;
  m.step(
    params.speed * (boost ? 1.6 : 1),
    turn ? Math.sin(time * 4) : 0,
    +boost,
  );
}
button("コマ送り", () => {
  paused = true;
  tick();
  tick();
});
for (const v of [0.25, 0.5, 1, 2])
  button(v + "×", () => {
    rate = v;
    paused = false;
  });
button("コピー", () => {
  area.value = JSON.stringify(params);
  navigator.clipboard?.writeText(area.value).catch(() => area.select());
});
button("保存", () => {
  try {
    localStorage.lab = area.value = JSON.stringify(params);
  } catch {
    area.value = "保存不可";
  }
});
button("読込", () => {
  try {
    load(JSON.parse(area.value || localStorage.lab));
  } catch {
    area.value = "JSON エラー";
  }
});
button("初期化", () =>
  load({ ...active.gait, yaw: 0, pitch: -4, roll: 0, speed: 10 }),
);
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  if (!paused) acc += clamp((now - last) / 1000, 0, 0.05) * rate;
  last = now;
  while (acc >= dt) {
    tick();
    acc -= dt;
  }
  const a = m.sample(paused ? 1 : acc / dt);
  ctx.clearRect(0, 0, 320, 320);
  if (mode === "断面") {
    model.layers.forEach((c, i) => {
      if (c < 0) return;
      const n = Math.floor(i / (model.w * model.d)),
        step = 320 / Math.ceil(model.h / 5);
      ctx.fillStyle = "#" + c.toString(16).padStart(6, "0");
      ctx.fillRect(
        (n % 5) * 64 + (i % 48),
        Math.floor(n / 5) * step +
          ((Math.floor(i / model.w) % model.d) * (step - 1)) / model.d,
        1,
        1,
      );
    });
  } else {
    sp.draw(a, params.yaw, params.pitch, params.roll, mode);
    ctx.fillStyle = "#9e632b38";
    ctx.beginPath();
    ctx.ellipse(160, 267, 91 - a[15] * 22, 19, 0, 0, 7);
    ctx.fill();
    if (!params.roll)
      contactShadows(ctx, a, 160, 267, 320, params.yaw, params.pitch);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sp.c, 0, 27 - a[15] * (model.h > 45 ? 40 : 78), 320, 320);
  }
  document.querySelector("output")!.value =
    m.phaseName +
    " " +
    rate +
    "× " +
    (m.secondary ? "弾性 ON" : "OFF") +
    " " +
    m.time.toFixed(2) +
    (turn ? " 左右" : "") +
    (boost ? " 加速" : "");
  requestAnimationFrame(frame);
}
document.onvisibilitychange = () => {
  if (document.hidden) paused = true;
};
requestAnimationFrame(frame);
