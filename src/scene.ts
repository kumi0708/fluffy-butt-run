import { impact } from "./impact";
import { icon } from "./icons";
import { tunnel, zone } from "./roadMath";
import { Road, bend, dot, Paint } from "./road";
import { contactShadows } from "./feet";
import { sprite } from "./render";
import { Motion } from "./motion";
export const canvas = document.createElement("canvas"),
  c = canvas.getContext("2d")!,
  sp = sprite(),
  road = new Road();
export function scene(
  m: Motion,
  d: number,
  x: number,
  alpha: number,
  paint: Paint = () => {},
  base = 690,
  size = 316,
) {
  const a = m.sample(alpha),
    h = a[15],
    cx = 195 + (x - road.camera) * 298;
  c.setTransform(canvas.width / 390, 0, 0, canvas.height / 844, 0, 0);
  road.draw(c, d, h, paint, () => {
    const yaw = bend(d) * 8,
      pitch = -4 + 8 * h;
    sp.draw(a, yaw, pitch);
    c.globalAlpha = 1 - 0.56 * h;
    dot(c, cx, base, ((91 - h * 30) * size) / 316, 21 - h * 8, "#733a2766");
    c.globalAlpha = 1;
    contactShadows(c, a, cx, base, size, yaw, pitch);
    c.drawImage(
      sp.c,
      cx - size / 2,
      base - size * 0.75 - h * (159 - Math.max(0, size - 400) * 0.45),
      size,
      size,
    );
  });
}
import { Game } from "./game";
import { Segment } from "./road";
let current: Game;
function objects(ctx: CanvasRenderingContext2D, p: Segment) {
  const o = current.items.get(p.z);
  if (!o || p.z < current.d - 1 || (o.done && o.kind === "snack")) return;
  if (p.z < current.d) ctx.globalAlpha *= 1 + p.z - current.d;
  const pull =
    o.kind === "snack" && current.fever > 0
      ? Math.max(0, 1 - (p.z - current.d) / 10)
      : 0;
  ctx.translate(
    p.x + p.w * (o.kind === "fork" ? 0 : o.x + (current.x - o.x) * pull),
    p.y,
  );
  ctx.scale(p.s, p.s);
  const oval = (x: number, y: number, w: number, h: number, color: string) =>
    dot(ctx, x, y, w, h, color);
  const brown = "#602e22";
  if (o.kind === "snack") {
    oval(0, 0, 32, 9, "#783c2444");
    ctx.translate(0, (o.high ? -190 : -58) + 6 * Math.sin(current.d + p.z));
    ctx.rotate(Math.sin(current.d * 0.4 + p.z) * 0.14);
    if (o.gold) {
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const r = i % 2 ? 51 : 67;
        ctx.lineTo(Math.cos(i * 0.314159) * r, Math.sin(i * 0.314159) * r);
      }
      ctx.fillStyle = "#ffb500";
      ctx.fill();
      ctx.strokeStyle = "#fff9ae";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    oval(0, 0, 44, 44, o.gold ? "#fff6a1" : "#fffbd6dc");
    ctx.drawImage(icon(current.food), -48, -48, 96, 96);
    return;
  }
  if (o.kind === "fork") {
    const width = p.w / p.s;
    for (const sign of [-1, 1]) {
      const up = sign === o.x;
      ctx.save();
      ctx.translate(sign * width * 0.5, up ? -26 : -143);
      for (const [j, color] of [brown, "#b95625", "#ed9344"].entries()) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 58 - 16 * j;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-width * 0.44, -j * 5);
        ctx.lineTo(width * 0.44, -j * 5);
        ctx.stroke();
      }
      for (let k = -1; k <= 1; k++) oval(k * 79, 0, 16, 8, brown);
      if (p.z - current.d > 1) {
        ctx.translate(sign * (up ? -77 : 57), up ? -68 : -100);
        ctx.scale(1, up ? -1 : 1);
        arrow(ctx, up ? "#008563" : "#7350bd");
      }
      ctx.restore();
    }
    return;
  }
  if (o.kind === "stone") {
    oval(0, 0, 65, 14, "#63382966");
    oval(0, -30, 54, 42, "#534152");
    oval(-3, -36, 48, 33, "#837588");
    oval(-10, -50, 34, 14, "#bfa5a0");
  } else {
    const branch = o.kind === "branch";
    if (branch && p.z < current.d - 0.35) return;
    if (branch) ctx.translate(0, -114);
    for (let j = 0; j < 4; j++) {
      ctx.strokeStyle = [brown, "#994822", "#c26d33", "#f19c4b"][j];
      ctx.lineWidth = 58 - j * 16;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-p.w / p.s - 10, branch ? 95 : 9);
      ctx.bezierCurveTo(
        -226,
        -36 - j * 5,
        220,
        -4 - j * 5,
        p.w / p.s + 12,
        branch ? -68 : 0,
      );
      ctx.stroke();
    }
    for (let i = -2; i <= 2; i++) {
      oval(i * 104, -31, 20, 10, "#674020");
      oval(i * 104, -34, 13, 6, "#ae6030");
    }
  }
  if (p.z - current.d > 1.6) {
    const dir = o.kind === "branch" ? 1 : -1;
    ctx.translate(0, -118);
    ctx.scale(1, dir);
    arrow(ctx, dir > 0 ? "#7350bd" : "#008563");
  }
}
function arrow(ctx: CanvasRenderingContext2D, color: string) {
  dot(ctx, 0, 0, 47, 47, "#fff5bc");
  dot(ctx, 0, 0, 41, 41, color);
  ctx.lineWidth = 13;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = "white";
  ctx.beginPath();
  ctx.moveTo(-20, -7);
  ctx.lineTo(0, 12);
  ctx.lineTo(20, -7);
  ctx.stroke();
}
export function play(g: Game, alpha: number, title: boolean, reduced: boolean) {
  current = g;
  const zoom =
    (g.mode === "watch" ? g.zoom : 1) *
    (reduced || title ? 1 : 1 + 0.065 * tunnel(g.d));
  scene(
    g.m,
    g.d,
    g.x,
    alpha,
    title ? () => {} : objects,
    title ? 576 : 690,
    title ? 345 : 316 * zoom,
  );
  if (reduced) return;
  if (!title && g.inv > 0)
    impact(
      c,
      195 + (g.x - road.camera) * 298,
      690 - g.m.height * 159,
      g.damageAge,
      g.inv,
    );
  if (g.sparkle > 0) {
    const t = 1 - g.sparkle / 0.26;
    c.globalAlpha = 1 - t;
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x =
        195 + (g.x - road.camera) * 298 + Math.cos(angle) * (96 + 44 * t);
      const y =
        596 - g.m.height * 159 + Math.sin(angle) * (76 + 38 * t) - 28 * t;
      dot(c, x, y, 2.6, 8, "#fffacc");
      dot(c, x, y, 7, 2.4, "#fffacc");
    }
    c.globalAlpha = 1;
  }
  if (g.fever > 0) {
    c.strokeStyle = "#fff490";
    c.lineWidth = 7;
    c.strokeRect(0, 0, 390, 844);
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? 360 : 30) + 22 * Math.sin(i + g.d * 0.5),
        y = (i * 113 + g.d * 24) % 860;
      dot(c, x, y, 3, 10, "#fff48d");
      dot(c, x, y, 9, 3, "#fffcd2");
    }
  }
  if (g.boost > 0.05) {
    c.strokeStyle = "#fff9c8";
    c.lineWidth = 2;
    c.globalAlpha = g.boost * 0.65;
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const sign = i % 2 ? 1 : -1,
        y = ((i * 117 + g.d * 27) % 720) + 190,
        x = 195 + sign * (146 + (i % 5) * 10);
      c.moveTo(x, y);
      c.lineTo(x + sign * 26, y + 61);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  if (g.m.state === "land" || g.m.state === "slide") {
    const t = g.m.time * 4;
    for (let i = 0; i < (road.low ? 4 : 10); i++) {
      const u = (t + i * 0.23) % 1;
      dot(
        c,
        195 + (g.x - road.camera) * 298 + (i % 2 ? 1 : -1) * (60 + u * 74),
        682 + u * 25 - 30 * Math.sin(u * 3.14),
        16 * (1 - u),
        12 * (1 - u),
        "#fff6d299",
      );
    }
  }
  const stage = zone(g.d);
  for (let i = 0; i < (road.low ? 5 : 20); i++) {
    const y = (i * 137 + g.d * 6) % 854;
    dot(
      c,
      (i * 83 + Math.sin(g.d * 0.18 + i) * 34 + 390) % 390,
      y,
      2 + (i % 3),
      stage === 1 || stage === 2 ? 2 : 2 + (i % 3),
      ["#fffbb79c", "#ffc6df", "#ff863a", "#fff884"][stage],
    );
  }
}
