// Draw around the silhouette, keeping the paws and the road ahead visible.
export function impact(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  remaining: number,
) {
  c.save();
  if (age < 0.32) {
    const t = age / 0.32;
    const glow = c.createRadialGradient(195, 525, 125, 195, 525, 460);
    glow.addColorStop(0, "#ff673000");
    glow.addColorStop(1, "#ff5336");
    c.globalAlpha = 0.48 * (1 - t) ** 2;
    c.fillStyle = glow;
    c.fillRect(0, 0, 390, 844);
    c.globalAlpha = 1 - t * t;
    c.lineJoin = "round";
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.translate(x, y - 84);
        c.scale(side, 1);
        c.rotate(i * 0.51 - 0.12);
        c.translate(91 + 36 * t, 0);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(36, -8);
        c.lineTo(i ? 28 : 46, 6);
        c.closePath();
        c.fillStyle = "#ffca37";
        c.strokeStyle = "#fff8db";
        c.lineWidth = 4;
        c.stroke();
        c.fill();
        c.restore();
      }
    }
  }
  c.translate(x, y - 198 + 24 * Math.exp(-age * 10));
  c.globalAlpha = Math.min(1, remaining * 4);
  c.lineWidth = 2;
  c.strokeStyle = "#fff5c3";
  c.beginPath();
  c.ellipse(0, 0, 68, 14, -0.1, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const a = age * 7 + (i * Math.PI * 2) / 3;
    c.save();
    c.translate(68 * Math.cos(a), 14 * Math.sin(a) - 7 * Math.cos(a));
    c.rotate(a * 0.65);
    const size = 12 + 2 * Math.sin(a);
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      const r = size * (j % 2 ? 0.55 : 1);
      c.lineTo(
        r * Math.sin((j * Math.PI) / 5),
        -r * Math.cos((j * Math.PI) / 5),
      );
    }
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.strokeStyle = "#87431e";
    c.stroke();
    c.fillStyle = "#ffcf32";
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = "#fff7ae";
    c.stroke();
    c.restore();
  }
  c.restore();
}
