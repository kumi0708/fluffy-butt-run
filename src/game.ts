import { favorite } from "./snacks";
import { Motion, dt, clamp } from "./motion";
import { rand, bend, hill, zone } from "./roadMath";
export type Kind = "snack" | "stone" | "root" | "branch" | "fork";
export type Item = {
  z: number;
  x: number;
  kind: Kind;
  high: boolean;
  done: boolean;
  gold: boolean;
  pair?: 1 | 2;
};
const immunity = 1.55;
export const balance = {
  life: 3,

  bonus: 50,
  snack: 100,
  interval: 2.6,
  maxSpeed: 16,
  boost: 1.5,
};
export type Mode = "endless" | "relax" | "watch" | "timed";
export class Game {
  mode: Mode;
  frozen = false;
  countdown(seconds: number) {
    if (!this.paused && this.mode === "timed")
      this.remaining = Math.max(0, this.remaining - seconds);
  }
  remaining = 60;
  zoom = 1.25;
  rate = 1;
  focus = false;
  motion = "run";
  repeat = 0;
  get finished() {
    return this.mode === "timed" ? this.remaining <= 0 : this.lives <= 0;
  }
  get playback() {
    if (this.mode !== "watch") return 1;
    if (this.frozen) return 0;
    return (
      this.rate *
      (this.focus &&
      ((this.m.state === "air" && this.m.time > 0.47) ||
        this.m.state === "land")
        ? 0.25
        : 1)
    );
  }
  select(action: string) {
    this.motion = action;
    this.repeat = 0;
    this.frozen = false;
    if (action !== "jump") this.focus = false;
  }
  watchStep() {
    if (this.repeat <= 0 && this.m.state === "run") {
      if (this.motion === "jump") this.m.jump();
      if (this.motion === "slide") this.m.slide();
      this.repeat = this.motion === "jump" ? 1.55 : 1.85;
    }
    this.repeat -= dt;
    const fast = this.motion === "boost";
    this.boost = clamp(this.boost + (fast ? dt * 5 : -dt * 5), 0, 1);
    this.speed = (this.fixed || 10) * (1 + 0.55 * this.boost);
    this.d += dt * this.speed;
    const state = this.m.state;
    this.m.step(
      this.speed,
      bend(this.d) * 0.54,
      this.boost,
      (hill(this.d + 1) - hill(this.d)) * 1.45,
    );
    if (state !== this.m.state) this.sound(this.m.state);
  }
  m = new Motion();
  d = 0;
  x = 0;
  target = 0;
  v = 0;
  speed = 10;
  energy = 2;
  boost = 0;
  readonly maxLives = balance.life;
  lives = this.maxLives;
  combo = 0;
  sparkle = 0;
  charge = 0;
  fever = 0;
  fevers = 0;
  collected = 0;
  goldCount = 0;
  pairs = 0;
  private pairStarted = false;
  private recoveryGap = 0;
  pairReward = 0;
  section = 0;
  progress = 0;
  cleared = 0;
  won = false;
  missed = false;
  get task() {
    if (this.won) return "達成！ ＋1,000";
    switch (zone(this.d)) {
      case 0:
        return "おやつ " + this.progress + "/8";
      case 1:
        return "金のおやつ " + this.progress + "/1";
      case 2:
        return "ブースト " + Math.floor(this.progress) + "/18m";
      default:
        return this.missed
          ? "次の森で再挑戦"
          : "ノーミス 残り" + Math.ceil(120 - (this.d % 120)) + "m";
    }
  }
  advanceTask(stage: number, amount: number) {
    if (this.relax || this.won || this.missed || stage !== this.section % 4)
      return;
    this.progress += amount;
    if (this.progress >= [8, 1, 18, 1][stage]) {
      this.won = true;
      this.points += 1000;
      this.cleared++;
      this.announce("目標達成！ ＋1,000");
      this.sound("gold");
    }
  }
  notice = "";
  noticeTime = 0;
  announce(text: string) {
    this.notice = text;
    this.noticeTime = 1.25;
  }
  get food() {
    return favorite();
  }
  get nextGate() {
    let closest: Item | undefined;
    for (const item of this.items.values())
      if (
        item.kind !== "snack" &&
        !item.done &&
        item.z >= this.d &&
        (!closest || closest.z > item.z)
      )
        closest = item;
    return closest;
  }
  points = 0;
  inv = 0;
  get damageAge() {
    return this.inv > 0 ? immunity - this.inv : Infinity;
  }
  get settling() {
    return this.lives <= 0 && this.damageAge < 0.72;
  }
  paused = false;
  safe = false;
  fixed = 0;
  last = "—";
  auto = 34;
  previous = 0;
  next = 38;
  count = 0;
  items = new Map<number, Item>();
  sound = (name: string) => {};
  constructor(
    public relax = false,
    public seed = 12,
  ) {
    this.mode = relax ? "relax" : "endless";
  }
  get score() {
    return Math.floor(this.d) + this.points;
  }
  add(z: number, kind: Kind, x = 0, high = false, gold = false) {
    this.items.set(z, { z, x, kind, high, gold, done: false });
  }
  generate() {
    while (this.next < this.d + 110) {
      const i = this.count++,
        z = this.next,
        r = rand(this.seed + i * 83);
      const direction = rand(this.seed * 41 + i * 53) < 0.5 ? -1 : 1;
      // Alternate compulsory actions with a choice of sides and open dodges.
      const pair = this.relax
        ? undefined
        : i % 8 === 4
          ? 1
          : i % 8 === 5
            ? 2
            : undefined;
      const kind: Kind =
        pair === 2
          ? rand(this.seed + (i - 1) * 83) < 0.5
            ? "branch"
            : "root"
          : i === 0
            ? "root"
            : i === 1
              ? "branch"
              : i % 4 === 2
                ? "fork"
                : i % 4 === 3
                  ? "stone"
                  : r < 0.5
                    ? "root"
                    : "branch";
      const speed = this.fixed || Math.min(balance.maxSpeed, 10 + z * 0.009);
      const rhythm = 0.82 + 0.31 * rand(this.seed + 97 * i);
      // Ease into shorter gaps, leaving more time to read the fork.
      const ramp = this.relax ? 0 : clamp((z - 120) / 360, 0, 1);
      const reduction = i % 4 === 1 ? 0.02 : kind === "stone" ? 0.1 : 0.06;
      const interval = balance.interval * rhythm * (1 - ramp * reduction);
      let gap = Math.ceil(
        Math.max(36, speed * balance.boost * Math.max(1.65, interval)),
      );
      // Borrow distance from the pair and give it back before the fork.
      if (pair === 1) {
        this.recoveryGap = Math.max(
          0,
          Math.min(
            Math.round(gap * 0.23),
            gap - Math.ceil(speed * balance.boost * 1.8),
            gap - 30,
          ),
        );
        gap -= this.recoveryGap;
      } else if (pair === 2) {
        gap += this.recoveryGap;
        this.recoveryGap = 0;
      }
      const side = direction * (0.39 + 0.16 * r);
      if (!this.relax)
        this.add(
          z,
          kind,
          kind === "stone" ? -side * 0.65 : kind === "fork" ? direction : 0,
        );
      if (pair) this.items.get(z)!.pair = pair;
      const path = (Math.floor(rand(i * 47 + this.seed) * 3) + i) % 3;
      const length = Math.min(7, Math.floor((z - this.previous - 12) / 4));
      for (let j = 0; j < length; j++) {
        const t = j / (length - 1);
        const x = this.relax
          ? 0
          : i === 0
            ? side * t
            : path === 0
              ? side * (2 * t - 1)
              : path === 1
                ? side * Math.cos(2 * Math.PI * t)
                : side * Math.sin(Math.PI * t * 0.5);
        const spacing = Math.max(4, (z - this.previous - 18) / (length - 1));
        this.add(z - 8 - Math.round(spacing * (length - 1 - j)), "snack", x);
      }
      if (!this.relax) {
        if (kind === "root" || kind === "fork") {
          this.add(z - 2, "snack", side, true, true);
          this.add(z + 2, "snack", side, true);
        }
        if (kind === "branch" || kind === "fork")
          this.add(
            z + 1,
            "snack",
            kind === "fork" ? -side : side,
            false,
            kind === "branch",
          );
        if (kind === "stone") this.add(z + 1, "snack", side, false, true);
      }
      this.previous = z;
      this.next += gap;
    }
  }
  check(o: Item) {
    if (o.done) return;
    const near = Math.abs(o.x - this.x),
      h = this.m.height;
    if (o.kind === "snack") {
      const hot = this.fever > 0;
      if (
        !hot &&
        (near > 0.34 || (o.high && h < 0.45) || (!o.high && h > 0.73))
      )
        return;
      this.collected++;
      this.sparkle = 0.26;
      if (o.gold) {
        this.goldCount++;
        this.announce("金のおやつ ×3");
      }

      this.points +=
        balance.snack *
        (hot ? 2 : 1) *
        (o.gold ? 3 : 1) *
        Math.min(5, 1 + Math.floor(this.combo++ / 3));
      this.energy = Math.min(2, this.energy + 0.3);
      this.sound(o.gold ? "gold" : "snack");
      this.advanceTask(0, 1);
      if (o.gold) this.advanceTask(1, 1);
      if (!hot && !this.relax && ++this.charge >= 8) {
        this.fevers++;
        this.fever = 5;
        this.charge = 0;
        this.energy = 2;
        this.announce("フィーバー！ 全回収 ×2");
        this.sound("fever");
      }
      this.last = "GET";
    } else {
      const pass =
        o.kind === "branch" || (o.kind === "fork" && this.x * o.x < 0)
          ? this.m.state === "slide" && this.m.pose[5] > 0.32
          : h > 0.28 || (o.kind === "stone" && near > 0.42);
      if (o.pair === 1) this.pairStarted = pass;
      if (o.pair === 2) {
        if (pass && this.pairStarted) {
          this.pairs++;
          this.points += 500;
          this.pairReward = 1.2;
          this.sound("fever");
        }
        this.pairStarted = false;
      }
      if (pass) {
        this.points += balance.bonus;
        this.last = "OK";
        if (o.kind === "fork") {
          this.points += 150;
          this.announce("分かれ道クリア ＋150");
          this.sound("gold");
        }
      } else if (this.inv <= 0 && !this.safe && !this.relax) {
        if (this.mode !== "timed") this.lives--;
        this.combo = 0;
        if (this.section % 4 === 3) this.missed = true;
        this.noticeTime = 0;
        this.inv = immunity;
        this.m.recoil(this.x - o.x);
        this.speed = 6;
        this.sound("hit");
        this.last = "MISS";
      }
    }
    o.done = true;
  }
  step(dir = 0, hold = false) {
    if (this.paused) return;
    if (this.finished) {
      if (this.settling) {
        this.inv -= dt;
        this.m.step(0);
      }
      return;
    }
    if (this.mode === "watch") return this.watchStep();
    this.pairReward = Math.max(0, this.pairReward - dt);
    this.sparkle = Math.max(0, this.sparkle - dt);
    this.fever = Math.max(0, this.fever - dt);
    this.noticeTime = Math.max(0, this.noticeTime - dt);
    this.generate();
    const m = this.m;
    if (this.relax && this.d >= this.auto) {
      m.jump();
      this.auto += 39 + rand(this.auto) * 19;
    }
    const active = hold && this.energy > 0;
    if (active) this.energy = Math.max(0, this.energy - dt);
    if (active && !this.boost) this.sound("boost");
    this.boost = clamp(this.boost + (active ? 6 : -4) * dt, 0, 1);
    this.speed +=
      ((this.fixed || Math.min(balance.maxSpeed, 10 + this.d * 0.009)) *
        (1 + this.boost * (balance.boost - 1)) -
        this.speed) *
      dt *
      5;
    this.d += dt * this.speed;
    if (active) this.advanceTask(2, dt * this.speed);
    if (this.d >= (this.section + 1) * 120) {
      this.advanceTask(3, 1);
      this.section++;
      this.progress = 0;
      this.won = this.missed = false;
      if (this.section % 4 === 2 && !this.relax) this.energy = 2;
    }
    this.inv -= dt;
    this.target = clamp(this.target + dir * dt * 1.75, -0.68, 0.68);
    this.v += ((this.target - this.x) * 190 - this.v * 23) * dt;
    this.x = clamp(this.x + this.v * dt, -0.69, 0.69);
    const state = m.state,
      foot = Math.floor(m.phase / Math.PI);
    m.step(
      this.speed,
      clamp(this.v * 0.32 + bend(this.d) * 0.64),
      this.boost,
      (hill(this.d + 1) - hill(this.d)) * 1.45,
    );
    if (state !== m.state) this.sound(m.state);
    else if (m.state === "run" && foot !== Math.floor(m.phase / Math.PI))
      this.sound("step");
    for (const [z, o] of this.items) {
      if (z < this.d - 5) this.items.delete(z);
      else if (o.kind === "snack" ? Math.abs(this.d - z) < 0.95 : this.d >= z)
        this.check(o);
    }
  }
}
export class Gesture {
  id = -1;
  x = 0;
  y = 0;
  t = 0;
  mode = "";
  start = 0;
  begin(id: number, x: number, y: number, t: number, start: number) {
    if (this.id !== -1) return;
    Object.assign(this, { id, x, y, t, start, mode: "" });
  }
  move(id: number, x: number, y: number) {
    if (this.id !== id || this.mode) return "";
    const dx = Math.abs(x - this.x),
      dy = y - this.y;
    if (Math.abs(dy) > dx * 1.5) {
      if (Math.abs(dy) >= 35) return (this.mode = dy < 0 ? "jump" : "slide");
      if (Math.abs(dy) > 12) this.t = Infinity;
    } else if (dx >= 12) this.mode = "drag";
    return "";
  }
  hold(t: number) {
    if (this.id !== -1 && !this.mode && t - this.t >= 350) this.mode = "hold";
    return this.mode === "hold";
  }
  cancel(id = this.id) {
    if (id === this.id) {
      this.id = -1;
      this.mode = "";
    }
  }
}
export const initial = {
  version: 1,
  best: 0,
  animal: 0,
  timedBest: 0,
  volume: 35,
  quality: 2,
  auto: true,
  reduced: false,
  sensitivity: 100,
  hud: true,
};
export function settings(read: () => string) {
  const r = { ...initial };
  try {
    const o = JSON.parse(read());
    if (o.version === 1)
      for (const [k, v] of Object.entries(r))
        if (
          typeof o[k] === typeof v &&
          (typeof v !== "number" || Number.isFinite(o[k]))
        )
          Object.assign(r, { [k]: o[k] });
  } catch {}
  return r;
}
export function save(s: typeof initial) {
  try {
    localStorage.fluffy = JSON.stringify(s);
  } catch {}
}
