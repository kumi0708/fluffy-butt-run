import { defaults } from "./motion";
import { hamster, type AnimalDefinition } from "./stack";

type Profile = {
  name: string;
  ear: [number, number, number];
  gait: Partial<typeof defaults>;
  width: number;
  height: number;
};
const profiles = {
  guinea: {
    name: "モルモット",
    ear: [14, 28, 10],
    width: 1.04,
    height: 0.91,
    gait: {
      gaitFrequency: 3.25,
      bodyBob: 0.72,
      bodyRoll: 3.2,
      pelvisSway: 2.28,
    },
  },
  chin: {
    name: "チンチラ",
    ear: [12, 31, 10],
    width: 1.03,
    height: 1.035,
    gait: {
      gaitFrequency: 2.48,
      bodyBob: 1.65,
      rumpDampingRatio: 0.54,
      landingSquash: 0.19,
    },
  },
  squirrel: {
    name: "リス",
    ear: [10, 31, 11],
    width: 0.9,
    height: 1,
    gait: {
      gaitFrequency: 3.45,
      bodyBob: 1.4,
      tailSpringFrequency: 3.45,
      pelvisSway: 1.6,
      bodyRoll: 3,
    },
  },
  corgi: {
    name: "コーギー",
    ear: [12, 30, 12],
    width: 1.07,
    height: 0.96,
    gait: {
      gaitFrequency: 2.75,
      pelvisYaw: 10,
      pelvisSway: 2.55,
      rumpDeformation: 2,
      bodyRoll: 5,
      tailSpringFrequency: 4.8,
      tailTempo: 1.18,
    },
  },
} satisfies Record<string, Profile>;
const cream = 0xfff1d4,
  dark = 0x51322c,
  copper = 0xb55228;

// A curved brush with a narrow root and a rounded tip.
function brush(x: number, y: number, z: number, squirrel: boolean) {
  if (y < -5 || z > 5 || x < -8) return -1;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const dx = x - 1.5 * Math.sin(t * 5);
    const dy = y - (squirrel ? 24 : 12) * t;
    const dz = z + 6 * Math.sin(t * 2.55);
    const r = 3 + (squirrel ? 4.95 : 2.2) * Math.sin(t * 2.5);
    if (dx * dx + dy * dy + dz * dz > r * r) continue;
    if (squirrel)
      return y > 22 && x < 11
        ? 0xffdd9a
        : dx < -3
          ? 0x923919
          : dx > 3
            ? 0xffb041
            : 0xe07422;
    return y > 9 ? 0x49465b : dx > 1 ? 0xa19bad : 0x696578;
  }
  return -1;
}

export function friend(kind: keyof typeof profiles): AnimalDefinition {
  const profile = profiles[kind],
    [ex, ey, ez] = profile.ear;
  const guinea = kind === "guinea",
    chin = kind === "chin",
    dog = kind === "corgi";
  const pivots = hamster.pivots.slice();
  pivots[1] = dog ? [0, 20, -21] : [0, 14, -20];
  pivots[2] = [-ex, ey, ez];
  pivots[3] = [ex, ey, ez];
  return {
    name: profile.name,
    gait: { ...defaults, ...profile.gait },
    pivots,
    weight: hamster.weight,
    height: 46,
    depth: 68,
    uprightTail: dog || guinea ? 0 : chin ? 12 : 24,
    paint(x, y, z, id, p) {
      const X = x - p[0],
        Y = y - p[1],
        Z = z - p[2],
        u = Math.abs(x);
      if (id >= 4) return hamster.paint(x, y, z, id, p);
      if (id === 1) {
        if (guinea) return -1;
        if (dog)
          return (X / 4.6) ** 2 + (Y / 3.6) ** 2 + (Z / 4.2) ** 2 < 1
            ? Y > 0
              ? 0xffc672
              : 0xd57a32
            : -1;
        return brush(X, Y, Z, !chin);
      }
      if (id === 2 || id === 3) {
        if (guinea) {
          const drop = Y + 0.55 * (u - ex);
          return (X / 6.8) ** 2 + (drop / 5.6) ** 2 + (Z / 3.2) ** 2 < 1
            ? drop < 0
              ? 0xa55c54
              : 0x743e33
            : -1;
        }
        if (chin) {
          const r = (X / 8.45) ** 2 + ((Y - 3) / 9.25) ** 2;
          return r + (Z / 3.3) ** 2 < 1 ? (r < 0.57 ? 0xe4a9b3 : 0x676078) : -1;
        }
        if (dog) {
          const dx = u - ex - 0.35 * Y;
          if (
            Y < -6 ||
            Y > 12 ||
            Math.abs(dx) > 6.7 - 0.36 * Y ||
            (dx * dx + (Y - 7) ** 2 > 36 && Y > 7) ||
            Math.abs(Z) > 3.3 - 0.1 * Y
          )
            return -1;
          return Z > 0 && Math.abs(dx) < 4.1 - 0.26 * Y && Y < 9
            ? 0xffb3a0
            : Y > 8
              ? 0xb95724
              : 0xe97c2b;
        }
        const r = (X / 4.4) ** 2 + ((Y - 3) / 7.2) ** 2;
        return r + (Z / 3) ** 2 < 1
          ? r < 0.4
            ? 0xffc888
            : Y > 6
              ? dark
              : copper
          : -1;
      }
      const body = hamster.paint(
        x / profile.width,
        17 + (y - 17) / profile.height,
        z,
        0,
        p,
      );
      if (body < 0) return -1;
      if (z > 18 && (u - 7) ** 2 + (y - 21) ** 2 < 6)
        return y === 22 && u === 7 ? 0xffffff : 0x382127;
      if (z > 22 && u <= (dog ? 2 : 1) && Math.abs(y - 17) <= (dog ? 1 : 0))
        return dog ? 0x412529 : 0xd96363;
      const fuzz = 0.55 * Math.sin(19 * x + 7 * y + 31 * z);
      if (guinea) {
        const stripe = x + Math.sin(z * 0.2) * 3 + 0.2 * (y - 17) + fuzz;
        if (y < 9 + fuzz || Math.abs(stripe) < 4 + (z > 0 ? 1 : 0))
          return cream;
        return stripe < 0 === z < 4 ? 0x583434 : 0xe49345;
      }
      if (chin) {
        if (y < 12 + fuzz || (z > 11 && y < 19)) return 0xfff6eb;
        return y < 17 + fuzz ? 0xc8c2d2 : y < 25 + fuzz ? 0x9693ac : 0x807e99;
      }
      if (dog) {
        const bib = z > 8 && (y < 19 || u < 3);
        const rump =
          z < -3 &&
          ((u - 8) / 9.8) ** 2 + ((y - 11) / 10.6) ** 2 < 1 + fuzz * 0.08;
        if (bib || rump || y < 9 || (z > 1 && z < 7)) return cream;
        return y > 26 + fuzz ? 0xffb04b : 0xe88430;
      }
      if (y < 12 + fuzz || (z > 12 && y < 19)) return cream;
      if (y > 20 + fuzz) {
        if (u < 2 || (u > 6 && u < 10)) return 0x76361e;
        if (u <= 6) return 0xffda87;
      }
      return y > 15 ? 0xd46726 : 0xffa952;
    },
  };
}
