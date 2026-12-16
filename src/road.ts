import { tunnel, zone } from "./roadMath";
import { rand, bend, hill } from "./roadMath";
export { bend, hill };
import { clamp } from "./motion";
export function dot(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 7);
  c.fill();
}
type C = CanvasRenderingContext2D;
function art(w: number, h: number, fn: (c: C) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  fn(el.getContext("2d")!);
  return el;
}
function crown(
  c: C,
  x: number,
  y: number,
  r: number,
  i: number,
  colors: string[],
) {
  for (let j = 0; j < 4; j++) {
    const a = y - r * j * 0.25;
    dot(c, x, a, r, r * 0.65, colors[j]);
    for (let k = 0; k < 12; k++) {
      const t = k * 0.524;
      dot(
        c,
        x + Math.cos(t) * r * 0.9,
        a + Math.sin(t) * r * 0.57,
        r * (0.18 + rand(i + k) * 0.18),
        r * 0.26,
        colors[j],
      );
    }
  }
}
const greens = ["#246951", "#39854e", "#76ae43", "#bada51"];
const palettes = [
  greens,
  ["#a74467", "#df7090", "#ff9eb2", "#ffd7d6"],
  ["#903630", "#cb4d1f", "#f58b24", "#ffd35c"],
  ["#213252", "#2f496c", "#376891", "#59a4aa"],
];
const grasses = [
  ["#98c843", "#a5cf49"],
  ["#b8cb68", "#c4d373"],
  ["#e5a032", "#edb544"],
  ["#346563", "#387777"],
];
const trees = palettes.map((greens) =>
  Array.from({ length: 5 }, (_, i) =>
    art(230, 440, (c) => {
      const w = 27 + i * 3;
      for (let j = 0; j < 4; j++) {
        c.fillStyle = ["#503938", "#764332", "#995635", "#bd7442"][j];
        c.beginPath();
        c.moveTo(115 - w + j * 7, 162);
        c.lineTo(115 + w - j * 11, 162);
        c.quadraticCurveTo(
          101 + w - j * 12,
          405,
          115 + w * 2 - j * 17,
          432 - j * 3,
        );
        c.lineTo(110 - w * 2 + j * 11, 437 - j * 6);
        c.quadraticCurveTo(106 - w + j * 8, 392, 115 - w + j * 7, 162);
        c.fill();
      }
      for (let j = 0; j < 36; j++)
        dot(
          c,
          90 + rand(i * 80 + j) * w * 1.45,
          181 + rand(j + 590) * 220,
          1 + rand(j) * 3,
          rand(j + 80) * 32,
          "#512c302e",
        );
      for (let j = 0; j < 3; j++) crown(c, 55 + j * 56, 146, 55, i + j, greens);
      for (let j = 0; j < 6; j++)
        crown(
          c,
          50 + (j % 3) * 62,
          204 + rand(i * 45 + j) * 50 - j * 20,
          47 + j * 2,
          i + j,
          greens,
        );
      for (let j = 0; j < 4; j++)
        crown(c, 78 + j * 26, 420 - rand(i + j) * 12, 20, i + j, greens);
    }),
  ),
);
const plants = Array.from({ length: 8 }, (_, i) =>
  art(80, 70, (c) => {
    for (let j = 0; j < 22; j++) {
      c.save();
      c.translate(38 + rand(j * 12 + i) * 24 - 12, 68);
      c.rotate(rand(j + i * 43) * 2.5 - 1.25);
      dot(c, 0, -10, 4, 11 + rand(j) * 13, greens[j % 4]);
      c.restore();
    }
    for (let j = 0; j < 3; j++) {
      const x = 16 + 22 * j,
        y = 34 - rand(j + i) * 16;
      if (i % 3 === 1) {
        dot(c, x, y + 9, 5, 13, "#ffeab9");
        dot(c, x, y, 12, 9, "#d6462f");
        dot(c, x - 4, y - 3, 3, 2, "#fff4ce");
        dot(c, x + 5, y, 2, 2, "#fff4ce");
      } else if (i % 3 === 0) {
        for (let k = 0; k < 5; k++)
          dot(
            c,
            x + 6 * Math.sin(k * 1.257),
            y + 6 * Math.cos(k * 1.257),
            4,
            4,
            i ? "#fff9de" : "#ff9883",
          );
        dot(c, x, y, 4, 4, "#ffb522");
      }
    }
  }),
);
const sky = art(780, 400, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 340);
  g.addColorStop(0, "#56c9db");
  g.addColorStop(1, "#fff7b2");
  c.fillStyle = g;
  c.fillRect(0, 0, 780, 400);
  for (let i = 0; i < 42; i++)
    dot(c, rand(i) * 780, 80 + rand(i + 530) * 112, 52, 18, "#fffde9ad");
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 25; i++) {
      const x = i * 34,
        y = 207 + j * 42 + rand(i + j * 128) * 60;
      dot(c, x, y + 56, 84, 123, ["#acda8c", "#77bf86", "#429977"][j]);
    }
  for (let i = 0; i < 90; i++) {
    const x = rand(i) * 780;
    c.fillStyle = "#397e6855";
    c.fillRect(x, 230, 5, 150);
    dot(c, x, 244, 21, 34, "#79b964");
    dot(c, x, 334 + rand(i + 133) * 22, 29, 32, "#659f57");
  }
});
export interface Segment {
  z: number;
  x: number;
  y: number;
  s: number;
  w: number;
  clip: number;
  seed: number;
}
export type Paint = (c: C, p: Segment) => void;
// Nested tree rings share the road projection. The open arch leaves the path visible.
function arch(c: C, p: Segment, entrance: boolean) {
  const { x, y, w, s, z } = p;
  const r = w * 1.18;
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.lineCap = "round";
  const ring = (radius: number, width: number, color: string) => {
    c.beginPath();
    c.moveTo(-radius, 0.04);
    c.lineTo(-radius, -0.62);
    c.arc(0, -0.62, radius, Math.PI, 2 * Math.PI);
    c.lineTo(radius, 0.04);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  ring(1.53, 1.14, entrance ? "#81462c" : "#462c35");
  ring(1.31, 0.56, entrance ? "#cc8445" : z % 4 ? "#673848" : "#743e43");
  ring(1.09, 0.085, entrance ? "#ffd37a" : "#a95841");
  ring(1.19, 0.035, "#482735");
  if (entrance) {
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * i) / 15;
      dot(
        c,
        1.87 * Math.cos(a),
        -0.62 - 1.85 * Math.sin(a),
        0.29,
        0.23,
        i % 2 ? "#679339" : "#387142",
      );
    }
  }
  if (z % 8 === 0) {
    for (const side of [-1, 1]) {
      const lx = 0.84 * side;
      c.fillStyle = "#422936";
      c.fillRect(lx - 0.012, -1.36, 0.024, 0.4);
      dot(c, lx, -0.99, 0.18, 0.19, "#ffac352b");
      dot(c, lx, -0.99, 0.077, 0.115, "#fc9936");
      dot(c, lx, -0.99, 0.053, 0.084, "#fff7a2");
      dot(c, lx, -1.095, 0.063, 0.028, "#603330");
    }
  }
  c.restore();
}
const pathColors = Array.from(
  { length: 11 },
  (_, i) => `rgb(${242 - i * 5},${191 - i * 5},${120 - i * 2})`,
);
export class Road {
  rows: Segment[] = Array.from({ length: 110 }, () => ({
    z: 0,
    x: 0,
    y: 0,
    s: 1,
    w: 0,
    clip: 0,
    seed: 0,
  }));
  camera = 0;
  boost = 0;
  seed = 12;
  low = false;
  project(p: Segment, z: number, d: number, h: number) {
    const r = z - d,
      s = 8 / (8 + r),
      k = 1 + this.boost * 0.08;
    p.z = z;
    p.s = s;
    p.y = h + (690 - h + hill(d) - hill(z)) * s;
    p.x = 195 + s * (bend(d + r * 0.25) * 0.46 * r * r - this.camera * 300);
    p.w = 298 * s * k;
    p.seed = Math.floor(z) + this.seed;
  }
  draw(c: C, d: number, jump: number, paint: Paint, player: () => void) {
    const h = 274 + jump * 15 - this.boost * 21,
      n = this.low ? 68 : 100,
      rows = this.rows;
    c.imageSmoothingEnabled = false;
    c.drawImage(sky, -195 - bend(d) * 67, h - 300);
    const stage = zone(d);
    const fade = clamp(((d % 120) - 96) / 24, 0, 1);
    const tints = ["#f9ef7900", "#ff99b957", "#ff892f66", "#182055d9"];
    for (let j = 0; j < 2; j++) {
      c.globalAlpha = j ? fade : 1 - fade;
      c.fillStyle = tints[(stage + j) % 4];
      c.fillRect(0, 0, 390, h + 50);
    }
    c.globalAlpha = 1;
    if (stage === 3 || (stage === 2 && fade > 0)) {
      c.globalAlpha = stage === 3 ? 1 - fade : fade;
      const x = 231 + bend(d) * 28;
      dot(c, x, 155, 43, 43, "#fff8b12e");
      dot(c, x, 155, 30, 30, "#fff1ad");
      dot(c, x + 11, 146, 26, 26, "#273963");
      for (let i = 0; i < 35; i++)
        dot(c, rand(i * 17) * 390, rand(i + 87) * 225, 1.6, 1.6, "#fff9cc");
      c.globalAlpha = 1;
    }
    c.fillStyle = "#8bbc63";
    c.fillRect(0, h + 48, 390, 845 - h);
    let clip = 3000;
    for (let i = 0; i <= n; i++) {
      const p = rows[i];
      this.project(p, Math.floor(d) - 3 + i, d, h);
      p.clip = clip;
      clip = Math.min(p.y, clip);
    }
    for (let i = n - 1; i >= 0; i--) {
      const p = rows[i],
        q = rows[i + 1],
        { x, y, s, w, seed, z } = p;
      if (y >= p.clip + 1 || y < q.y) continue;
      c.fillStyle = grasses[zone(z)][Math.abs(seed % 2)];
      c.fillRect(0, q.y - 1, 390, y - q.y + 2);
      for (let j = 0; j < 3; j++) {
        const a = w * (1.09 - j * 0.045),
          b = q.w * (1.09 - j * 0.045);
        c.fillStyle =
          j === 0
            ? "#69943b"
            : j === 1
              ? "#c79251"
              : pathColors[Math.round(tunnel(z) * 10)];
        c.beginPath();
        c.moveTo(x - a, y + 1);
        c.lineTo(x + a, y + 1);
        c.lineTo(q.x + b, q.y - 1);
        c.lineTo(q.x - b, q.y - 1);
        c.fill();
      }

      for (let k = 0; k < (this.low ? 5 : 11); k++) {
        const r = rand(seed * 89 + k),
          f = rand(seed * 58 + k + 1);
        dot(
          c,
          x + (r * 2 - 1) * w,
          y - (y - q.y) * f,
          s * (k ? 2 + f * 9 : 65),
          s * (k ? 1 + f * 3 : 12),
          k === 0 ? "#fffac339" : k % 2 ? "#ffdc93" : "#dc9959",
        );
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      const p = rows[i],
        { x, y, s, w, seed, z } = p;
      if (y > p.clip && i > 3) continue;
      c.save();
      if (p.clip < 844) {
        c.beginPath();
        c.rect(0, 0, 390, p.clip + 1);
        c.clip();
      }
      if (s < 0.35) c.globalAlpha = clamp(s * 6, 0.22, 1);
      const section = z % 240;
      if (section >= 72 && section <= 120) {
        if (z % 2 === 0) arch(c, p, section === 72 || section === 120);
      } else
        for (let sign = -1; sign <= 1; sign += 2) {
          const r = rand(seed * 7 + sign),
            tx = x + sign * w * (1.34 + 0.68 * r),
            px = x + sign * w * (1 + r * 0.27);
          if ((z + sign) % 4 === 0 && tx + 230 * s > 0 && tx - 230 * s < 390) {
            dot(c, tx, y, 151 * s, 20 * s, "#32552455");
            c.drawImage(
              trees[zone(z)][Math.floor(r * 5)],
              tx - 230 * s,
              y - 870 * s,
              460 * s,
              880 * s,
            );
          }
          if (
            (!this.low || z % 2 === 0) &&
            px + 70 * s > 0 &&
            px - 70 * s < 390
          )
            c.drawImage(
              plants[Math.floor(rand(seed * 211 + sign) * 8)],
              px - 68 * s,
              y - 111 * s,
              136 * s,
              119 * s,
            );
        }
      paint(c, p);
      c.restore();
      if (i === 3) player();
    }
  }
}
