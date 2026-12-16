import { Motion, dt, clamp } from "./motion";
import { rand, bend, hill } from "./roadMath";
export type Kind = "nut" | "stone" | "root" | "branch";
export type Item = {
  z: number;
  x: number;
  kind: Kind;
  high: boolean;
  done: boolean;
};
export const balance = {
  life: 3,
  bonus: 50,
  nut: 100,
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
  lives = balance.life;
  combo = 0;
  points = 0;
  inv = 0;
  paused = false;
  safe = false;
  fixed = 0;
  last = "—";
  auto = 34;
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
  add(z: number, kind: Kind, x = 0, high = false) {
    this.items.set(z, { z, x, kind, high, done: false });
  }
  generate() {
    while (this.next < this.d + 110) {
      const i = this.count++,
        r = rand(this.seed + i * 83),
        kind: Kind =
          i === 0 ? "root" : r < 0.34 ? "branch" : r < 0.68 ? "root" : "stone";
      const z = this.next,
        side = rand(i + this.seed * 42) * 1.15 - 0.575;
      if (!this.relax) this.add(z, kind, kind === "stone" ? side : 0);
      for (let j = 1; j <= 4; j++)
        this.add(z - 26 + j * 4, "nut", this.relax ? 0 : side);
      if (!this.relax && kind === "root") {
        this.add(z - 2, "nut", side, true);
        this.add(z + 2, "nut", side, true);
      }
      this.next += Math.ceil(
        Math.max(
          36,
          (this.fixed || Math.min(balance.maxSpeed, 10 + z * 0.009)) *
            balance.boost *
            balance.interval,
        ),
      );
    }
  }
  check(o: Item) {
    if (o.done) return;
    const near = Math.abs(o.x - this.x),
      h = this.m.height;
    if (o.kind === "nut") {
      if (near > 0.34 || (o.high && h < 0.45) || (!o.high && h > 0.73)) return;
      this.points +=
        balance.nut * Math.min(5, 1 + Math.floor(this.combo++ / 3));
      this.energy = Math.min(2, this.energy + 0.3);
      this.sound("nut");
      this.last = "GET";
    } else {
      const pass =
        o.kind === "branch"
          ? this.m.state === "slide" && this.m.pose[5] > 0.32
          : h > 0.28 || (o.kind === "stone" && near > 0.42);
      if (pass) {
        this.points += balance.bonus;
        this.last = "OK";
      } else if (this.inv <= 0 && !this.safe && !this.relax) {
        if (this.mode !== "timed") this.lives--;
        this.combo = 0;
        this.inv = 1.55;
        this.m.hit = 0.46;
        this.speed = 6;
        this.sound("hit");
        this.last = "MISS";
      }
    }
    o.done = true;
  }
  step(dir = 0, hold = false) {
    if (this.paused || this.finished) return;
    if (this.mode === "watch") return this.watchStep();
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
      else if (o.kind === "nut" ? Math.abs(this.d - z) < 0.95 : this.d >= z)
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
