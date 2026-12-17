import { openRoster } from "./roster";
import { favorite } from "./snacks";
import { icon } from "./icons";
import { zone, zones } from "./roadMath";
import "./style.css";
import { canvas, road, play } from "./scene";
import { settings, save, Game, Gesture, balance, Kind, Mode } from "./game";
import { dt, clamp } from "./motion";
import { unlock, quiet, sound } from "./audio";
import { animals, active } from "./animals";
import { choose, model } from "./render";
const prefs = settings(() => localStorage.fluffy),
  touch = new Gesture(),
  keys = new Set<string>();
const launchURL = new URL(location.href);
const requested = animals.findIndex(
  (a) => a.name === launchURL.searchParams.get("animal"),
);
if (requested >= 0) {
  prefs.animal = requested;
  save(prefs);
  launchURL.searchParams.delete("animal");
  history.replaceState(history.state, "", launchURL);
}
choose(prefs.animal);
function snackBadge() {
  const badge = ui.querySelector<HTMLCanvasElement>(".snackIcon");
  if (!badge) return;
  const food = favorite();
  const ctx = badge.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.drawImage(icon(food), 0, 0);
  badge.title = food;
  badge.setAttribute("aria-label", food);
}
const badgeHTML =
  '<canvas class="snackIcon" width="128" height="128"></canvas>';
function picker() {
  return (
    '<div class="picker">' +
    btn("prev", "‹") +
    badgeHTML +
    '<button class="openRoster" data-act="roster" aria-haspopup="dialog" aria-label="キャラ一覧を開く">' +
    active.name +
    '</button><span class="rosterCount">' +
    (animals.indexOf(active) + 1) +
    "/" +
    animals.length +
    " ▾</span>" +
    btn("next", "›") +
    "</div>"
  );
}
function changeAnimal(i: number) {
  prefs.animal = (i + animals.length) % animals.length;
  choose(prefs.animal);
  snackBadge();
  save(prefs);
  const label = ui.querySelector(".openRoster");
  const count = ui.querySelector(".rosterCount");
  if (count) count.textContent = prefs.animal + 1 + "/" + animals.length + " ▾";
  if (label) label.textContent = active.name;
}
const app = document.createElement("main"),
  ui = document.createElement("article");
app.id = "app";
app.append(canvas, ui);
document.body.append(app);
let game = new Game(true),
  screen = "title",
  back = "title",
  seed = 12,
  fixed = 0,
  safe = false,
  quality = prefs.quality,
  newBest = false;
function resize() {
  const ratio = Math.min(devicePixelRatio, [0.8, 1.25, 2][quality] || 1);
  canvas.width = Math.round(390 * ratio);
  canvas.height = Math.round(844 * ratio);
  road.low = quality === 0;
}
resize();
function reset() {
  touch.cancel();
  keys.clear();
}
function bestKey() {
  return game.mode === "timed" ? "timedBest" : "best";
}
let hidden = false;
function watchPanel() {
  if (hidden) return "";
  return (
    btn("pause", "Ⅱ", "top") +
    `<section class="watch">
 <div>${["run", "jump", "slide", "boost"].map((id, i) => btn("view-" + id, ["フリフリ", "ジャンプ", "スライド", "加速"][i], game.motion === id ? "primary" : "")).join("")}</div>
 <div>${[0.25, 0.5, 1, 2].map((n) => btn("rate-" + n, n + "×", game.rate === n ? "primary" : "")).join("")}</div>
 </section><section class="watch lower">
 <label>カメラ　近<input aria-label="カメラ距離" name="distance" type="range" min="0" max="60" value="${Math.round(150 - game.zoom * 100)}">遠</label>
 <div>${btn("focus", "着地スロー " + (game.focus ? "ON" : "OFF"), game.focus ? "primary" : "")}${btn("freeze", game.frozen ? "再生" : "静止")}${btn("advance", "コマ送り")}${btn("hide", "隠す")}</div>
 <small>画面をタップで操作パネルを表示・非表示</small>
 </section>`
  );
}
function start(mode: Mode) {
  unlock();
  if (!debug) seed = Math.floor(Math.random() * 1000000);
  game = new Game(mode === "relax" || mode === "watch", seed);
  game.mode = mode;
  hidden = false;
  acc = 0;
  last = performance.now();
  game.sound = (n) => sound(prefs, n);
  game.fixed = fixed;
  game.safe = safe;
  road.camera = road.boost = 0;
  road.seed = seed;
  show("run");
}
function btn(action: string, name: string, style = "") {
  return (
    '<button class="' +
    style +
    '" data-act="' +
    action +
    '">' +
    name +
    "</button>"
  );
}
let guided = false;
const guide =
  '<div class="hint">↔ 移動　 ↑ ジャンプ　 ↓ スライド　 長押し 加速</div>';
function show(next: string) {
  reset();
  if (next === "run" && screen === "pause") last = performance.now();
  screen = next;
  game.paused = !["run", "title"].includes(screen);
  document.body.classList.toggle(
    "playing",
    screen === "run" && game.mode !== "watch",
  );
  canvas.style.touchAction = screen === "run" ? "none" : "auto";
  if (screen === "title") {
    game = new Game(true);
    road.camera = road.boost = 0;
  }
  const home = btn("title", "タイトルへ"),
    retry = btn("retry", "もう一度", "primary");
  if (next === "title")
    ui.innerHTML =
      btn("settings", "⚙︎", "top") +
      picker() +
      '<div class="logo"><b>もふケツ</b><strong>RUN!</strong><small>走る。揺れる。癒やされる。</small></div><div class="menu">' +
      btn("endless", "▶　エンドレス", "primary") +
      btn("relax", "☀　癒やしラン") +
      '<div class="extras">' +
      btn("watch", "鑑賞モード") +
      btn("timed", "60秒アタック") +
      "</div>" +
      "</div>" +
      guide;
  if (next === "run")
    ui.innerHTML =
      game.mode === "watch"
        ? watchPanel()
        : btn("pause", "Ⅱ", "top") +
          (prefs.hud || game.mode === "timed"
            ? '<div class="hud"></div><div class="goal">' +
              badgeHTML +
              '<div class="progress"></div></div><div class="cue"></div>' +
              (guided ? "" : guide)
            : "");
  if (next === "pause")
    ui.innerHTML =
      '<div class="panel"><h2>ひとやすみ</h2>' +
      picker() +
      btn("run", "再開", "primary") +
      btn("retry", "最初から") +
      btn("settings", "設定") +
      home +
      "</div>";
  if (next === "result")
    ui.innerHTML =
      '<div class="panel"><h2>' +
      (newBest ? "ベスト更新！" : "おつかれさま！") +
      "</h2>" +
      (game.mode === "timed" ? "60秒タイムアタック<br>" : "") +
      game.score +
      " 点　" +
      Math.floor(game.d) +
      " m<br>BEST " +
      prefs[bestKey()] +
      "<small>おやつ " +
      game.collected +
      "個（うち金 " +
      game.goldCount +
      "個）<br>フィーバー " +
      game.fevers +
      "回　目標達成 " +
      game.cleared +
      "回" +
      (game.pairs ? "<br>2連続クリア　" + game.pairs + "回" : "") +
      "</small>" +
      retry +
      home +
      "</div>";
  if (next === "settings") {
    ui.innerHTML =
      '<div class="panel"><h2>設定</h2>' +
      Object.entries({
        volume: "音量",
        quality: "画質 低〜高",
        auto: "自動画質",
        reduced: "効果を減らす",
        sensitivity: "操作感度",
        hud: "HUD",
      })
        .map(([k, label]) => {
          const v = prefs[k as keyof typeof prefs];
          return (
            "<label>" +
            label +
            '<input name="' +
            k +
            '" ' +
            (typeof v === "boolean"
              ? "type=checkbox " + (v ? "checked" : "")
              : "type=range min=" +
                (k === "sensitivity" ? 40 : 0) +
                " max=" +
                (k === "quality" ? 2 : k === "volume" ? 100 : 180) +
                " value=" +
                v) +
            "></label>"
          );
        })
        .join("") +
      (import.meta.env.MODE === "native"
        ? btn("privacy", "プライバシーポリシー")
        : "") +
      btn("back", "戻る", "primary") +
      "</div>";
  }
  snackBadge();
}
ui.oninput = (e) => {
  const el = e.target as HTMLInputElement;
  if (el.name === "distance") {
    game.zoom = 1.5 - Number(el.value) / 100;
    return;
  }
  Object.assign(prefs, {
    [el.name]: el.type === "checkbox" ? el.checked : +el.value,
  });
  save(prefs);
  quality = prefs.quality;
  resize();
};
ui.onclick = (e) => {
  const action = (e.target as HTMLElement).dataset.act;
  if (!action) return;
  unlock();
  if (action === "privacy") {
    const dialog = document.createElement("dialog");
    dialog.className = "privacy";
    dialog.innerHTML =
      '<iframe title="プライバシーポリシー" src="./privacy.html"></iframe><button>閉じる</button>';
    dialog.querySelector("button")!.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    return;
  }
  if (action === "roster") return openRoster(changeAnimal);
  if (action === "prev" || action === "next") {
    changeAnimal(animals.indexOf(active) + (action === "next" ? 1 : -1));
    return;
  }
  if (action === "retry") start(game.mode);
  else if (
    action === "endless" ||
    action === "relax" ||
    action === "watch" ||
    action === "timed"
  )
    start(action);
  else if (
    action.startsWith("view-") ||
    action.startsWith("rate-") ||
    action === "focus" ||
    action === "hide" ||
    action === "freeze" ||
    action === "advance"
  ) {
    if (action === "freeze") game.frozen = !game.frozen;
    if (action === "advance") {
      game.frozen = true;
      game.step();
      game.step();
      acc = 0;
    }
    if (action.startsWith("view-")) game.select(action.slice(5));
    if (action.startsWith("rate-")) game.rate = Number(action.slice(5));
    if (action === "focus") {
      game.focus = !game.focus;
      if (game.focus) game.select("jump");
    }
    if (action === "hide") hidden = true;
    ui.innerHTML = watchPanel();
  } else {
    if (action === "settings") back = screen;
    if (action === "run") last = performance.now();
    show(action === "back" ? back : action);
  }
};
show("title");
// Include the gutters on wide phones. A swipe starting on pause is still a gesture.
let pauseTap = false;
document.body.onpointerdown = (e) => {
  if (screen !== "run" || touch.id !== -1) return;
  if (game.mode === "watch") {
    if (e.target !== canvas) return;
    hidden = !hidden;
    ui.innerHTML = watchPanel();
    return;
  }
  if ((e.target as Element).closest("details")) return;
  pauseTap = !!(e.target as Element).closest('[data-act="pause"]');
  if (!pauseTap) canvas.setPointerCapture(e.pointerId);
  touch.begin(
    e.pointerId,
    e.clientX,
    e.clientY,
    performance.now(),
    game.target,
  );
};
document.body.onpointermove = (e) => {
  if (e.pointerId !== touch.id) return;
  if (pauseTap && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 10) {
    pauseTap = false;
    if (e.buttons) canvas.setPointerCapture(e.pointerId);
  }
  const action = touch.move(e.pointerId, e.clientX, e.clientY);
  if (action === "jump") game.m.jump();
  if (action === "slide") game.m.slide();
  if (touch.mode === "drag")
    game.target = clamp(
      touch.start +
        ((e.clientX - touch.x) * prefs.sensitivity * 0.026) /
          canvas.clientWidth,
      -0.68,
      0.68,
    );
};
document.body.onpointerup = (e) => {
  document.body.onpointermove?.call(document.body, e);
  touch.cancel(e.pointerId);
};
document.body.onpointercancel = document.body.onlostpointercapture = (e) =>
  touch.cancel(e.pointerId);
canvas.oncontextmenu = (e) => e.preventDefault();
window.onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.repeat) return;
  if (e.code === "Escape" && ["pause", "run"].includes(screen)) {
    unlock();
    show(screen === "run" ? "pause" : "run");
    return;
  }
  if (screen !== "run") return;
  if (game.mode === "watch") {
    if (e.code === "Space") {
      e.preventDefault();
      hidden = !hidden;
      ui.innerHTML = watchPanel();
    }
    return;
  }
  e.preventDefault();
  keys.add(e.code);
  if (["Space", "ArrowUp"].includes(e.code)) game.m.jump();
  if (e.code === "ArrowDown") game.m.slide();
};
window.onkeyup = (e) => keys.delete(e.code);
function suspend() {
  reset();
  if (screen === "run") show("pause");
  quiet();
}
if (import.meta.env.MODE === "native") {
  void import("@capacitor/app").then(({ App }) => {
    void App.addListener("appStateChange", ({ isActive }) => {
      if (!isActive) suspend();
      else {
        last = performance.now();
        acc = 0;
      }
    });
    void App.addListener("backButton", () => {
      const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (dialog) dialog.close();
      else if (screen === "title") void App.minimizeApp();
      else if (screen === "run") show("pause");
      else if (screen === "pause") {
        unlock();
        show("run");
      } else show(screen === "settings" ? back : "title");
    });
  });
}
// Mobile browser chrome may briefly take focus during a vertical swipe.
window.onblur = () => {
  if (document.hidden || !matchMedia("(pointer: coarse)").matches) suspend();
};
document.addEventListener("freeze", suspend);
window.addEventListener("pagehide", suspend);
document.onvisibilitychange = () => {
  if (document.hidden) suspend();
  last = performance.now();
  acc = 0;
};
let debug: HTMLElement | undefined;
if (import.meta.env.MODE !== "native" && location.search.includes("game=1")) {
  const box = document.createElement("details");
  box.open = true;
  box.innerHTML =
    '<summary>Game Lab</summary><a href="?debug=1">Character Lab</a><pre></pre>seed <input name=seed type=number value=12>速度 <input name=fixed type=number value=0>無敵<input type=checkbox name=safe><select><option>高</option><option>中</option><option>低</option></select><br>' +
    ["root", "branch", "stone", "fork", "snack"]
      .map((k) => btn(k, k))
      .join("") +
    "<br>" +
    Object.entries(balance)
      .map(
        ([k, v]) =>
          k + "<input name=" + k + " type=number step=.1 value=" + v + ">",
      )
      .join("");
  document.body.append(box);
  debug = box.querySelector("pre")!;
  box.onchange = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === "seed") seed = Math.trunc(+el.value);
    else if (el.name === "fixed") game.fixed = fixed = clamp(+el.value, 0, 16);
    else if (el.name === "safe") game.safe = safe = el.checked;
    else if (el.name in balance)
      Object.assign(balance, {
        [el.name]:
          el.name === "life"
            ? clamp(Math.round(+el.value), 1, 9)
            : el.name === "interval"
              ? clamp(+el.value, 1.5, 6)
              : el.name === "maxSpeed"
                ? clamp(+el.value, 8, 16)
                : el.name === "boost"
                  ? clamp(+el.value, 1, 1.5)
                  : clamp(+el.value, 0.1, 500),
      });
    else {
      quality = 2 - (el as unknown as HTMLSelectElement).selectedIndex;
      resize();
    }
  };
  box.onclick = (e) => {
    const k = (e.target as HTMLElement).dataset.act;
    if (k) game.add(Math.floor(game.d + 26), k as Kind, k === "fork" ? 1 : 0);
  };
}
let last = performance.now(),
  acc = 0,
  frames = 0,
  since = last,
  slow = 0,
  fast = 0,
  update = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const delta = Math.max(0, (now - last) / 1000);
  const elapsed = Math.min(delta, 0.067);
  last = now;
  const begin = performance.now();
  if (!game.paused) {
    acc +=
      Math.min(elapsed, game.mode === "timed" ? game.remaining : Infinity) *
      game.playback;
    const dir =
      +(keys.has("KeyD") || keys.has("ArrowRight")) -
      +(keys.has("KeyA") || keys.has("ArrowLeft"));
    const hold =
      touch.hold(now) || keys.has("ShiftLeft") || keys.has("ShiftRight");
    while (acc >= dt) {
      if (screen === "title") {
        game.d += dt * 8;
        game.m.step(8);
      } else game.step(dir, hold);
      road.camera += (game.x * 0.66 - road.camera) * dt * 8;
      road.camera = game.x - clamp(game.x - road.camera, -0.27, 0.27);
      road.boost = prefs.reduced ? 0 : game.boost;
      acc -= dt;
    }
    game.countdown(delta);
    if (game.finished && !game.settling) {
      newBest = game.score > prefs[bestKey()];
      if (newBest) {
        prefs[bestKey()] = game.score;
        save(prefs);
      }
      show("result");
    }
  }
  update += performance.now() - begin;
  play(
    game,
    game.frozen ? 1 : acc / dt,
    screen === "title" || (screen === "settings" && back === "title"),
    prefs.reduced,
  );
  if (debug) {
    debug.dataset.distance = String(game.d);
    debug.dataset.fever = String(game.fever);
    debug.dataset.state = game.m.state;
    debug.dataset.x = String(game.x);
    debug.dataset.boost = String(game.boost);
  }
  const hud = ui.querySelector(".hud");
  if (hud && frames % 5 === 0) {
    hud.innerHTML =
      "<b>" +
      game.score +
      "</b>　BEST " +
      prefs[bestKey()] +
      "<br><span>" +
      (game.mode === "timed"
        ? Math.ceil(game.remaining) + " 秒"
        : "♥".repeat(game.lives) + "♡".repeat(game.maxLives - game.lives)) +
      "</span>　" +
      game.combo +
      ' COMBO<i style="width:' +
      game.energy * 50 +
      '%"></i>' +
      (game.relax
        ? ""
        : '<small class="task">' +
          zones[zone(game.d)] +
          "　" +
          game.task +
          "</small>");
    const progress = ui.querySelector<HTMLElement>(".progress")!;
    const gate = game.nextGate;
    const hot = game.fever > 0;
    progress.parentElement!.classList.toggle("hot", hot);
    progress.innerHTML = game.relax
      ? game.food + "　" + game.collected + "個"
      : (hot
          ? "フィーバー ×2　" + game.fever.toFixed(1) + "秒"
          : game.food + "　" + game.charge + "/8") +
        '<i style="width:' +
        (hot ? game.fever * 20 : game.charge * 12.5) +
        '%"></i>';
    const cue = ui.querySelector<HTMLElement>(".cue")!;
    const ahead = gate ? (gate.z - game.d) / game.speed : Infinity;
    const phase = zone(game.d);
    let hint =
      game.noticeTime > 0
        ? game.notice
        : game.relax
          ? zones[phase]
          : game.d < 20
            ? "8個でフィーバー！"
            : game.d % 120 < 15
              ? zones[phase]
              : "";
    if (gate && ahead < 1.8) {
      const jump =
        gate.kind === "root" || (gate.kind === "fork" && game.x * gate.x >= 0);
      if (gate.kind === "fork" && ahead > 0.63)
        hint =
          gate.x > 0
            ? "左 ↓ スライド　右 ↑ ジャンプ"
            : "左 ↑ ジャンプ　右 ↓ スライド";
      else if (gate.kind === "stone") hint = "↔ よける　または ↑";
      else
        hint =
          (ahead < 0.59 ? "今！ " : "") + (jump ? "↑ ジャンプ" : "↓ スライド");
    }
    const pairing = gate?.pair && ahead < 2.45;
    if (pairing) {
      const jump = gate.kind === "root";
      const move = jump ? "↑ ジャンプ" : "↓ スライド";
      hint =
        (ahead < 0.59 ? "今！ " : "") +
        (gate.pair === 1
          ? "① " + move + " → ② " + (jump ? "↓" : "↑")
          : "② " + move);
    }
    const reward = game.pairReward > 0 && ahead >= 1.8 && !pairing;
    if (reward) hint = "2連続クリア！ ＋500";
    cue.classList.toggle("pair", !!pairing || reward);
    const hurt = game.damageAge < 1 && ahead >= 1.8 && !pairing;
    cue.classList.toggle("damage", hurt);
    cue.textContent = hurt
      ? game.mode === "timed"
        ? "スピードダウン！"
        : "♥ ライフ −1"
      : hint;
    if (game.d > 42) {
      guided = true;
      ui.querySelector(".hint")?.remove();
    }
  }
  frames++;
  if (now - since > 1000) {
    const ms = (now - since) / frames;
    if (debug)
      debug.textContent =
        Math.round(1000 / ms) +
        " FPS  " +
        ms.toFixed(1) +
        " ms  update " +
        (update / frames).toFixed(2) +
        " ms\nGL 1 call " +
        model.vertices.length / 10 +
        " vertices " +
        canvas.width +
        "×" +
        canvas.height +
        "\n" +
        game.speed.toFixed(1) +
        " m/s " +
        game.m.phaseName +
        " " +
        (game.m.height ? "air" : "ground") +
        " " +
        game.last;
    slow = ms > 23 ? slow + 1 : 0;
    fast = ms < 17.8 ? fast + 1 : 0;
    if (
      prefs.auto &&
      ((slow >= 2 && quality > 0) || (fast >= 9 && quality < prefs.quality))
    ) {
      quality += slow ? -1 : 1;
      resize();
      slow = fast = 0;
    }
    frames = update = 0;
    since = now;
  }
}
requestAnimationFrame(frame);
