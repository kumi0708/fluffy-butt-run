export const dt = 1 / 120,
  clamp = (x: number, a = -1, b = 1) => Math.max(a, Math.min(b, x));
export const defaults = {
  gaitFrequency: 2.65,
  pelvisSway: 2,
  pelvisYaw: 8,
  bodyRoll: 4,
  rumpDeformation: 1.6,
  bodyBob: 1,
  rumpSpringFrequency: 5,
  rumpDampingRatio: 0.62,
  tailSpringFrequency: 4,
  tailTempo: 0.76,
  tailDampingRatio: 0.53,
  landingSquash: 0.17,
  cornerLean: 13,
};
export type CharacterAnimationConfig = typeof defaults;
export const config = { ...defaults };
export class Spring {
  x = 0;
  v = 0;
  step(goal: number, f = 4, d = 0.6) {
    const w = 2 * Math.PI * f;
    this.v += (w * w * (goal - this.x) - 2 * d * w * this.v) * dt;
    return (this.x += this.v * dt);
  }
}
export class Motion {
  phase = 0;
  time = 0;
  state = "run";
  buffer = 0;
  hit = 0;
  private hitSide = 1;
  recoil(offset: number) {
    this.hit = 0.62;
    this.hitSide = Math.sign(offset) || (Math.sin(this.phase) < 0 ? -1 : 1);
    this.squash.v += 5;
    this.ear.v -= 38;
    this.tail.v += this.hitSide * 32;
  }
  speed = 10;
  turn = 0;
  secondary = true;
  left = new Spring();
  right = new Spring();
  tail = new Spring();
  tailTip = new Spring();
  squash = new Spring();
  lean = new Spring();
  ear = new Spring();
  lift = new Spring();
  pose = new Float32Array(17);
  prev = this.pose.slice();
  out = this.pose.slice();
  get phaseName() {
    if (this.state !== "air") return this.state;
    return this.time < 0.26 ? "rise" : this.time < 0.38 ? "apex" : "fall";
  }
  get height() {
    return this.state === "air"
      ? Math.max(0, this.time * (6.4 - 10 * this.time))
      : 0;
  }
  jump() {
    this.buffer = 0.1;
  }
  slide() {
    if (this.state === "run" || (this.state === "land" && this.time > 0.12)) {
      this.state = "slide";
      this.time = 0;
    }
  }
  sample(a: number) {
    for (let i = 0; i < this.pose.length; i++)
      this.out[i] = this.prev[i] + (this.pose[i] - this.prev[i]) * a;
    return this.out;
  }
  step(speed = 10, turn = 0, boost = 0, slope = 0) {
    this.prev.set(this.pose);
    const c = config,
      s = Math.sin;
    this.time += dt;
    this.hit = Math.max(0, this.hit - dt);
    if (this.state === "air" && this.time >= 0.64) {
      this.state = "land";
      this.time = 0;
      this.squash.x = 0.36 * c.landingSquash;
      this.squash.v = 8 * c.landingSquash * 6.4;
      this.lift.v = -66;
      this.left.v = this.right.v = -43;
    } else if (this.state === "prep" && this.time >= 0.085) {
      this.state = "air";
      this.time = 0;
      this.squash.v = -12;
    } else if (
      (this.state === "land" && this.time > 0.24) ||
      (this.state === "slide" && this.time > 0.64)
    ) {
      this.state = "run";
      this.time = 0;
    }
    if (
      this.buffer > 0 &&
      (this.state === "run" || (this.state === "land" && this.time > 0.07))
    ) {
      this.state = "prep";
      this.time = this.buffer = 0;
    }
    this.buffer -= dt;
    const air = this.state === "air",
      t = this.time,
      h = this.height,
      slide = this.state === "slide";
    const gait =
      air || slide
        ? 0
        : this.state === "land"
          ? Math.min(1, t * 6)
          : this.state === "prep"
            ? 1 - t * 11
            : 1;
    const p = (this.phase +=
      dt *
      6.283 *
      clamp(c.gaitFrequency * Math.sqrt(speed / 10), 1, 4.45) *
      (0.32 + 0.68 * gait));
    const wave = s(p) * gait,
      bob = -Math.cos(p * 2) * gait;
    const lean = this.lean.step(turn, 3, 0.72),
      inertia = clamp((turn - this.turn) * 12 + turn - lean);
    this.turn = turn;
    const q = clamp(
      this.squash.step(
        slide
          ? 0.47
          : this.state === "prep"
            ? 0.22
            : air
              ? -0.09 + 0.1 * h
              : this.hit > 0.53
                ? 0.21
                : 0,
        slide ? 7 : 5,
        0.46,
      ),
      -0.16,
      0.51,
    );
    // The raised paw lifts its hip. Carry the weight over the opposite paw
    // a little later, letting the soft tissue follow through on reversal.
    const shift = s(p - 0.32) * gait;
    const jig = (spring: Spring, sign: number) =>
      this.secondary
        ? spring.step(
            sign * (wave - inertia) * c.rumpDeformation * 1.22,
            c.rumpSpringFrequency,
            c.rumpDampingRatio,
          )
        : 0;
    const tail = this.tail.step(
      s(p * c.tailTempo) * gait - inertia * 0.55,
      c.tailSpringFrequency,
      c.tailDampingRatio,
    );
    const a = this.pose;
    a[0] = p;
    a[1] = gait;
    a[2] = -shift * c.pelvisSway * 1.48 - inertia * 2;
    a[3] = -c.pelvisYaw * shift + lean * 12;
    a[4] =
      wave * c.bodyRoll * 1.15 -
      lean * c.cornerLean +
      this.hitSide * 14 * (this.hit / 0.62) ** 2 * s((0.62 - this.hit) * 26);
    a[5] = q;
    a[6] = jig(this.left, -1);
    a[7] = jig(this.right, 1);
    a[8] = clamp(tail) * 3;
    // A second spring lets the tip finish its sweep after the root reverses.
    a[16] = clamp(this.tailTip.step(tail, c.tailSpringFrequency * 1.18, 0.64));
    a[9] = this.lift.step(bob * 1.5 + h * 3, 4, 0.54);
    a[10] = (1 + bob) * c.bodyBob;
    a[11] = this.ear.step(bob - boost * 2, 5, 0.6);
    // Extend in flight, then flatten the soles before impact.
    a[12] = air ? (1 - h * 0.95) * Math.min(1, h * 3.5) : 0;
    a[13] =
      slope +
      boost * 8 +
      clamp((speed - this.speed) * 2) * 4 +
      (air ? (t - 0.32) * 39 : 0);
    a[14] = clamp(speed / 10, 0.6, 1.6);
    a[15] = h;
    this.speed = speed;
  }
}
