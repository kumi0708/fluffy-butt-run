import { tunnel } from "./roadMath";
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
  if (!o || p.z < current.d - 1 || (o.done && o.kind === "nut")) return;
  if (p.z < current.d) ctx.globalAlpha *= 1 + p.z - current.d;
  ctx.translate(p.x + p.w * o.x, p.y);
  ctx.scale(p.s, p.s);
  const oval = (x: number, y: number, w: number, h: number, color: string) =>
    dot(ctx, x, y, w, h, color);
  const brown = "#602e22";
  if (o.kind === "nut") {
    oval(0, 0, 32, 9, "#783c2444");
    ctx.translate(0, (o.high ? -190 : -58) + 6 * Math.sin(current.d + p.z));
    ctx.rotate(0.31);
    oval(0, 0, 43, 44, "#fff89092");
    oval(0, 0, 31, 35, "#fff8ae");
    oval(0, 0, 27, 32, brown);
    oval(0, 0, 23, 28, "#ed7924");
    oval(-5, 2, 16, 21, "#ffaf24");
    oval(-11, 3, 5, 10, "#fff49d");
    oval(0, -32, 5, 12, brown);
    oval(0, -15, 32, 15, brown);
    oval(-1, -19, 29, 9, "#985028");
    oval(-11, -22, 10, 3, "#db8942");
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
    oval(0, 0, 47, 47, "#fff5bc");
    oval(0, 0, 41, 41, "#cb3d28");
    ctx.lineWidth = 13;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = "white";
    ctx.beginPath();
    ctx.moveTo(-20, -7);
    ctx.lineTo(0, 12);
    ctx.lineTo(20, -7);
    ctx.stroke();
  }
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
  for (let i = 0; i < (road.low ? 5 : 20); i++) {
    const y = (i * 137 + g.d * 6) % 854;
    dot(
      c,
      (i * 83 + Math.sin(g.d * 0.18 + i) * 34 + 390) % 390,
      y,
      2 + (i % 3),
      2 + (i % 3),
      "#fffbb79c",
    );
  }
}
