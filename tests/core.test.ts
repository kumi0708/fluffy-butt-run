import test from "node:test";
import assert from "node:assert/strict";
import { build, faces, hamster } from "../src/stack";
import { Motion, Spring, dt } from "../src/motion";
import { Game, Gesture, settings, save, initial } from "../src/game";
import { hill, bend } from "../src/roadMath";
test("stack dimensions, occupancy, deterministic color, pivots", () => {
  const a = build();
  assert.equal(a.layers.length, 48 * 40 * 56);
  assert.deepEqual(a.layers, build().layers);
  assert(a.layers.includes(-1));
  for (let i = 0; i < a.vertices.length; i += 10) {
    const id = a.vertices[i + 3];
    for (let j = 0; j < 3; j++)
      assert.equal(a.vertices[i + j + 4], hamster.pivots[id][j]);
  }
});
test("black cells and exposed faces in every axis", () => {
  for (const n of [1, 2, 4]) {
    const cells = new Int32Array(8).fill(-1);
    cells[0] = 0;
    let count = 0;
    faces(cells, 2, 2, () => count++);
    assert.equal(count, 6);
    cells[n] = 0;
    count = 0;
    faces(cells, 2, 2, () => count++);
    assert.equal(count, 10);
  }
});
test("spring and fixed step stability", () => {
  const s = new Spring();
  for (let i = 0; i < 300; i++) s.step(4);
  assert(Math.abs(s.x - 4) < 1e-6);
  function run(rate: number) {
    const m = new Motion();
    let steps = 0;
    for (let i = 1; i <= rate * 4; i++)
      while (steps < (i * 120) / rate) {
        if (steps % 120 === 0) m.jump();
        m.step(24, Math.sin(steps), 1, 90);
        assert(m.pose.every(Number.isFinite));
        steps++;
      }
    return m.pose;
  }
  assert.deepEqual(run(30), run(120));
  assert.deepEqual(run(60), run(30));
});
test("single jump, buffered return and elastic landing", () => {
  const m = new Motion();
  m.jump();
  for (let i = 0; i < 46; i++) m.step();
  assert(m.height > 1);
  m.jump();
  for (let i = 0; i < 44; i++) m.step();
  assert.equal(m.state, "land");
  assert(m.pose[5] > 0.08);
  m.jump();
  for (let i = 0; i < 8; i++) m.step();
  assert.equal(m.state, "prep");
});
test("gesture exclusivity, second pointer, cancel", () => {
  const t = new Gesture();
  t.begin(1, 0, 0, 0, 0);
  t.begin(2, 1, 1, 1, 0);
  assert.equal(t.move(2, 0, 80), "");
  t.move(1, 15, 0);
  assert.equal(t.mode, "drag");
  assert(!t.hold(800));
  assert.equal(t.move(1, 0, -80), "");
  t.cancel();
  assert(!t.hold(900));
  t.begin(3, 0, 0, 0, 0);
  t.move(3, 2, -20);
  assert(!t.hold(400));
  assert.equal(t.move(3, 1, -60), "jump");
  assert.equal(t.move(3, 0, 60), "");
  t.cancel();
  t.begin(4, 0, 0, 0, 0);
  assert(t.hold(360));
  assert.equal(t.move(4, 0, 90), "");
  t.cancel();
  t.begin(5, 0, 0, 0, 0);
  assert.equal(t.move(5, 1, 80), "slide");
});
test("score, invulnerability, combo and pause", () => {
  const g = new Game();
  for (let i = 0; i < 4; i++) {
    g.add(i, "snack");
    const o = g.items.get(i)!;
    g.check(o);
    g.check(o);
  }
  assert.equal(g.score, 500);
  assert.equal(g.combo, 4);
  for (let i = 4; i < 6; i++) {
    g.add(i, "root");
    g.check(g.items.get(i)!);
  }
  assert.equal(g.lives, 2);
  assert.equal(g.combo, 0);
  g.paused = true;
  g.step();
  assert.equal(g.d, 0);
});
test("root, branch and stone clearance", () => {
  for (const kind of ["root", "branch", "stone"] as const) {
    const g = new Game();
    if (kind === "branch") g.m.slide();
    else if (kind === "root") g.m.jump();
    else g.target = 0.68;
    for (let i = 0; i < 44; i++) g.step();
    g.add(4, kind);
    g.check(g.items.get(4)!);
    assert.equal(g.lives, 3);
    assert.equal(g.points, 50);
  }
});
test("seed, continuous hills, sufficient time even at boost", () => {
  for (const speed of [10, 16]) {
    const g = new Game(),
      b = new Game();
    g.fixed = b.fixed = speed;
    for (let d = 0; d < 1500; d++) {
      g.d = b.d = d;
      g.generate();
      b.generate();
      assert(Math.abs(hill(d + 1) - hill(d)) < 4);
      assert(Math.abs(bend(d + 1) - bend(d)) < 0.08);
    }
    assert.deepEqual(g.items, b.items);
    let last = 0;
    for (const o of g.items.values())
      if (o.kind !== "snack") {
        assert((o.z - last) / speed / 1.5 > 1.5);
        last = o.z;
      }
  }
});
test("relax mode and boost depletion", () => {
  const g = new Game(true);
  let jumped = false;
  for (let i = 0; i < 1200; i++) {
    g.step(1, true);
    jumped ||= g.m.height > 0;
  }
  assert(jumped);
  assert.equal(g.lives, 3);
  assert.equal(g.energy, 0);
  assert([...g.items.values()].every((o) => o.kind === "snack"));
});
test("storage unavailable, corrupt, valid", () => {
  assert.deepEqual(
    settings(() => "{"),
    initial,
  );
  assert.deepEqual(
    settings(() => {
      throw Error();
    }),
    initial,
  );
  assert.equal(settings(() => '{"version":1,"best":420}').best, 420);
  assert.doesNotThrow(() => save(initial));
});

import { tunnel } from "../src/roadMath";
test("watch loops, slow landing, freeze and clean course", () => {
  const g = new Game(true);
  g.mode = "watch";
  g.focus = true;
  g.select("jump");
  let landings = 0;
  for (let i = 0; i < 600; i++) {
    g.step();
    if (g.m.state === "land") {
      assert.equal(g.playback, 0.25);
      if (g.m.time === 0) landings++;
    }
  }
  assert(landings >= 3);
  assert.equal(g.items.size, 0);
  g.frozen = true;
  assert.equal(g.playback, 0);
  g.select("run");
  assert.equal(g.playback, 1);
});
test("time trial runs the full minute and ignores paused time", () => {
  const g = new Game();
  g.mode = "timed";
  for (let i = 0; i < 6; i++) {
    g.inv = 0;
    g.add(i, "root");
    g.check(g.items.get(i)!);
  }
  assert.equal(g.lives, 3);
  g.countdown(59);
  g.paused = true;
  g.countdown(9);
  assert.equal(g.remaining, 1);
  g.paused = false;
  g.countdown(1);
  assert(g.finished);
  g.step();
  assert.equal(g.d, 0);
});
test("continuous tunnel entry and exit", () => {
  for (let i = 0; i < 480; i++)
    assert(Math.abs(tunnel(i + 1) - tunnel(i)) < 0.16);
  assert.equal(tunnel(80), 1);
  assert.equal(tunnel(125), 0);
  assert.equal(tunnel(320), 1);
});

import { animals } from "../src/animals";
test("all fifteen animals have articulated ears and identical sole height", () => {
  assert.deepEqual(
    animals.slice(0, 9).map((a) => a.name),
    [
      "ハムスター",
      "しろうさぎ",
      "三毛ねこ",
      "たぬき",
      "モルモット",
      "チンチラ",
      "リス",
      "コーギー",
      "コツメカワウソ",
    ],
  );
  assert.equal(new Set(animals.map((a) => a.name)).size, 15);
  for (const animal of animals) {
    const { vertices } = build(animal);
    const bottoms = Array(8).fill(Infinity);
    for (let i = 0; i < vertices.length; i += 10) {
      const part = vertices[i + 3];
      bottoms[part] = Math.min(bottoms[part], vertices[i + 1]);
    }
    assert(
      bottoms.every(
        (v, i) =>
          Number.isFinite(v) || (i === 1 && animal.name === "モルモット"),
      ),
      animal.name,
    );
    assert.deepEqual(bottoms.slice(4), [0.5, 0.5, 0.5, 0.5], animal.name);
  }
});

import { setActive } from "../src/animals";
import { snacks } from "../src/snacks";
test("switching animals swaps the collectible for an existing course", () => {
  const g = new Game();
  g.generate();
  const seen = new Set();
  try {
    for (let i = 0; i < animals.length; i++) {
      setActive(i);
      assert(g.food);
      seen.add(g.food);
    }
    assert.equal(seen.size, animals.length);
    assert.equal(Object.keys(snacks).length, animals.length);
  } finally {
    setActive(0);
  }
});
test("each fork accepts the signed jump or the opposite slide", () => {
  for (const direction of [-1, 1])
    for (const jump of [true, false])
      for (const correct of [true, false]) {
        const g = new Game();
        g.x = direction * (jump === correct ? 0.45 : -0.45);
        if (jump) g.m.jump();
        else g.m.slide();
        for (let i = 0; i < 46; i++) g.m.step();
        g.add(1, "fork", direction);
        g.check(g.items.get(1)!);
        assert.equal(g.lives, correct ? 3 : 2);
        assert.equal(g.points, correct ? 200 : 0);
      }
});
test("fever doubles snacks, collects across the road, pauses, and expires", () => {
  const g = new Game();
  for (let i = 0; i < 8; i++) {
    g.add(i, "snack");
    g.check(g.items.get(i)!);
  }
  assert.equal(g.fevers, 1);
  assert.equal(g.fever, 5);
  assert.equal(g.cleared, 1);
  const before = g.points;
  g.add(11, "snack", -0.66, true, true);
  g.check(g.items.get(11)!);
  assert.equal(g.points - before, 1800);
  assert.equal(g.goldCount, 1);
  g.paused = true;
  g.step();
  assert.equal(g.fever, 5);
  g.paused = false;
  g.fever = dt;
  g.step();
  assert.equal(g.fever, 0);
  g.add(12, "snack", 0.65, true);
  g.check(g.items.get(12)!);
  assert.equal(g.collected, 9);
});
test("area objectives reset and award once per area", () => {
  const g = new Game();
  g.d = 119.99;
  g.step();
  g.add(121, "snack", 0, false, true);
  g.check(g.items.get(121)!);
  assert.equal(g.cleared, 1);
  g.advanceTask(1, 1);
  assert.equal(g.cleared, 1);
  g.d = 239.99;
  g.step();
  for (let i = 0; i < 180; i++) g.step(0, true);
  assert.equal(g.cleared, 2);
  g.d = 359.99;
  g.step();
  g.d = 479.99;
  g.step();
  assert.equal(g.cleared, 3);
  const missed = new Game();
  missed.d = 360;
  missed.section = 3;
  missed.add(360, "root");
  missed.check(missed.items.get(360)!);
  missed.d = 479.99;
  missed.step();
  assert.equal(missed.cleared, 0);
});
test("damage recoils once, recovers and settles before result without scoring", () => {
  const g = new Game();
  const hit = () => {
    g.add(0, "root");
    g.check(g.items.get(0)!);
  };
  hit();
  assert.equal(g.lives, 2);
  g.step();
  hit();
  assert.equal(g.lives, 2);
  assert.ok(g.damageAge > 0);
  for (let i = 0; i < 200; i++) g.step();
  assert.equal(g.m.hit, 0);
  assert.equal(g.damageAge, Infinity);
  g.lives = 1;
  hit();
  assert.ok(g.finished && g.settling);
  const score = g.score;
  for (let i = 0; i < 100; i++) g.step();
  assert.equal(g.score, score);
  assert.ok(!g.settling);
});
test("timed hits slow down without losing hearts or changing the clock", () => {
  const g = new Game();
  g.mode = "timed";
  const time = g.remaining;
  g.add(0, "branch");
  g.check(g.items.get(0)!);
  assert.equal(g.lives, 3);
  assert.equal(g.remaining, time);
  assert.equal(g.speed, 6);
  assert.equal(g.damageAge, 0);
});
test("difficulty ramps after 120m and keeps extra room before forks", () => {
  for (const mode of ["endless", "timed"] as const) {
    for (let seed = 1; seed <= 32; seed++) {
      const g = new Game(false, seed),
        baseline = new Game(true, seed);
      g.mode = mode;
      g.fixed = baseline.fixed = 16;
      for (let i = 0; i < 30; i++) {
        const z = g.next;
        baseline.next = z;
        baseline.previous = g.previous;
        g.d = baseline.d = z - 109;
        g.generate();
        baseline.generate();
        const gap = g.next - z,
          original = baseline.next - z;
        if (z <= 120) assert.equal(gap, original);
        if (z >= 480 && !g.items.get(z)?.pair) {
          const ratio = gap / original;
          assert.ok(ratio > 0.87 && ratio <= 1);
          if (i % 4 === 1) assert.ok(ratio > 0.95);
          if (i % 4 === 3) assert.ok(ratio < 0.93);
        }
      }
    }
  }
});

test("tail sweeps both ways and the tip follows the root at run and boost speeds", () => {
  for (const speed of [10, 16, 24]) {
    const m = new Motion();
    let left = false,
      right = false,
      delay = false;
    for (let n = 0; n < 360; n++) {
      m.step(speed);
      const a = m.sample(0.5);
      if (n < 60) continue;
      left ||= a[16] < -0.55;
      right ||= a[16] > 0.55;
      delay ||= a[8] > 0.75 && a[16] < -0.1;
    }
    assert.ok(left && right && delay, "speed " + speed);
  }
});
test("paired gates alternate actions and only reward two successful moves", () => {
  const orders = new Set();
  for (let seed = 1; seed <= 24; seed++) {
    const g = new Game(false, seed);
    g.d = 300;
    g.generate();
    const [a, b] = [...g.items.values()].filter((o) => o.pair);
    assert.equal(a.pair, 1);
    assert.equal(b.pair, 2);
    assert.notEqual(a.kind, b.kind);
    orders.add(a.kind);
    assert.ok((b.z - a.z) / ((10 + a.z * 0.009) * 1.5) >= 1.8);
    const start = g.points;
    for (const o of [a, b]) {
      g.m = new Motion();
      if (o.kind === "root") g.m.jump();
      else g.m.slide();
      for (let i = 0; i < 36; i++) g.m.step();
      if (seed % 2 && o === a) g.m = new Motion();
      g.check(o);
    }
    assert.equal(g.pairs, seed % 2 ? 0 : 1);
    assert.equal(g.points - start, seed % 2 ? 50 : 600);
  }
  assert.equal(orders.size, 2);
});
