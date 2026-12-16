import { defaults } from "./motion";
import { hamster, type AnimalDefinition } from "./stack";

const brown = 0x884b32,
  sand = 0xffdeb0,
  nose = 0x392129;

// The tail curves out of the rump, tapering away from the broad root.
function tail(x: number, y: number, z: number) {
  if (Math.abs(x) > 6 || z > 6 || y > 7 || y < -10) return -1;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      r = 5.7 - 4.1 * t;
    const dx = x,
      dy = y + 2 * Math.sin(t * 4.4) - 2 * t,
      dz = z + 22 * t;
    if (dx * dx + dy * dy + dz * dz <= r * r)
      return dy < -1 ? 0x653429 : t > 0.84 ? 0x703328 : 0xb76940;
  }
  return -1;
}

export const otter: AnimalDefinition = {
  name: "コツメカワウソ",
  pivots: [
    [0, 18, 0],
    [0, 15, -20],
    [-13, 28, 13],
    [13, 28, 13],
    ...hamster.pivots.slice(4),
  ],
  height: 40,
  depth: 92,
  flexibleTail: true,
  weight: [-19, 9, 20],
  gait: {
    ...defaults,
    gaitFrequency: 2.92,
    pelvisSway: 2.35,
    pelvisYaw: 9.5,
    bodyBob: 0.86,
    bodyRoll: 3.6,
    rumpSpringFrequency: 4.6,
    tailSpringFrequency: 3.5,
    tailTempo: 0.66,
    tailDampingRatio: 0.64,
  },
  paint(x, y, z, id, pivot) {
    const [a, b, c] = pivot,
      X = x - a,
      Y = y - b,
      Z = z - c,
      u = Math.abs(x);
    if (id >= 4) {
      const color = hamster.paint(x, y, z, id, pivot);
      if (color < 0 || color === 0xff8980) return color;
      return Y < 0 ? 0xffb0a0 : 0x75402d;
    }
    if (id === 1) return tail(X, Y, Z);
    if (id === 2 || id === 3) {
      const r = (X / 4.1) ** 2 + (Y / 4.25) ** 2;
      return r + (Z / 2.7) ** 2 < 1 ? (r < 0.44 ? 0x5e3026 : 0xa36140) : -1;
    }
    // Low, elongated body, rounded cheeks and a pale double muzzle.
    const rump =
      ((u - 2) / 16.6) ** 2 + ((y - 16) / 14.4) ** 2 + ((z + 6) / 17.5) ** 2;
    const head =
      (x / 16) ** 2 + ((y - 20) / 12.8) ** 2 + ((z - 12) / 14.5) ** 2;
    const muzzle =
      ((u - 3.5) / 5.4) ** 2 + ((y - 17) / 4.2) ** 2 + ((z - 24) / 4.7) ** 2;
    const blend = Math.max(0, 0.55 - Math.abs(head - rump));
    if (Math.min(head, rump) - (blend * blend) / 2.2 > 1 && muzzle > 1)
      return -1;
    if (z > 18 && (u - 8) ** 2 + (y - 22) ** 2 < 6)
      return u === 7 && y === 23 ? 0xffffff : 0x291c21;
    if (z > 24 && (u / 3) ** 2 + ((y - 19) / 2) ** 2 < 1) return nose;
    if (
      z > 25 &&
      ((u === 5 && y === 17) || (u === 7 && y === 16) || (x === 0 && y === 16))
    )
      return brown;
    if (z > 17 && u > 10 && y === 18) return 0xf99478;
    const fuzz = 0.45 * Math.sin(x * 15 + y * 9 + z * 23);
    if (muzzle < 1 || y < 10 + fuzz || (z > 5 && y < 18 + fuzz)) return sand;
    if (y < 13 + fuzz || (z > 8 && y < 20 + fuzz)) return 0xcf8d5b;
    return y > 25 + fuzz ? 0xb16e46 : y > 17 + fuzz ? 0x9c5836 : brown;
  },
};
