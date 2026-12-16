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
    g.add(i, "nut");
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
      if (o.kind !== "nut") {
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
  assert([...g.items.values()].every((o) => o.kind === "nut"));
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
test("all eight animals have articulated ears and identical sole height", () => {
  assert.equal(new Set(animals.map((a) => a.name)).size, 8);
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
