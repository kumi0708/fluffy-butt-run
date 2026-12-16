import { active } from "./animals";

// Project the ground under each supporting paw with the sprite's view rotation.
export function contactShadows(
  c: CanvasRenderingContext2D,
  a: Float32Array,
  cx: number,
  base: number,
  size: number,
  yaw: number,
  pitch: number,
) {
  if (a[15] > 0.08 || Math.abs(pitch) > 30) return;
  const u = size / 72,
    rad = Math.PI / 180,
    co = Math.cos(yaw * rad),
    si = Math.sin(yaw * rad);
  c.save();
  for (let i = 4; i < 8; i++) {
    const [px, , pz] = active.pivots[i];
    const f = a[0] + (i > 5 ? Math.PI : 0),
      side = Math.sign(px);
    const lift = Math.max(0, side * Math.sin(f)) * a[1];
    if (lift > 0.55) continue;
    const x = px * (1 + a[5] * 0.48),
      z = pz - side * Math.cos(f) * 5 * a[14] * a[1] - lift * 4;
    const ground =
      18 * (Math.cos(pitch * rad) - 1) +
      (x * si + z * co) * Math.sin(pitch * rad);
    c.globalAlpha = 0.43 * (1 - lift / 0.55) * (1 - a[15] / 0.08);
    c.fillStyle = "#69331f";
    c.beginPath();
    c.ellipse(
      cx + u * (x * co - z * si),
      base + ground * u,
      4.6 * u,
      1.15 * u,
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.restore();
}
