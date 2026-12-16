import { forestFriends } from "./forest";
import { otter } from "./otter";
import { friend } from "./friends";
import { defaults } from "./motion";
import { hamster, type AnimalDefinition } from "./stack";

// Keep the four paw pivots and sole geometry shared for identical ground contact.
function animal(kind: "rabbit" | "cat" | "tanuki"): AnimalDefinition {
  const bunny = kind === "rabbit",
    cat = kind === "cat";
  const pivots = hamster.pivots.slice();
  pivots[1] = bunny ? [0, 15, -21] : [0, 14, -21];
  pivots[2] = bunny ? [-8, 30, 11] : [-12, 31, 10];
  pivots[3] = [-pivots[2][0], pivots[2][1], pivots[2][2]];
  const white = 0xfff6e9,
    ink = 0x453442,
    ginger = 0xee863b;
  return {
    name: bunny ? "しろうさぎ" : cat ? "三毛ねこ" : "たぬき",
    height: bunny ? 49 : 43,
    depth: 64,
    uprightTail: bunny ? 0 : cat ? 18 : 13,
    pivots,
    weight: hamster.weight,
    gait: {
      ...defaults,
      ...(bunny
        ? {
            gaitFrequency: 2.28,
            bodyBob: 1.85,
            landingSquash: 0.2,
            bodyRoll: 3.3,
          }
        : cat
          ? {
              gaitFrequency: 3.05,
              pelvisYaw: 10,
              tailSpringFrequency: 3.3,
              bodyBob: 0.85,
            }
          : {
              gaitFrequency: 2.25,
              pelvisSway: 2.45,
              rumpDeformation: 1.95,
              rumpSpringFrequency: 4.3,
              bodyRoll: 5.3,
            }),
    },
    paint(x, y, z, id, p) {
      const X = x - p[0],
        Y = y - p[1],
        Z = z - p[2],
        u = Math.abs(x);
      if (id >= 4) {
        const col = hamster.paint(x, y, z, id, p);
        if (col < 0 || col === 0xff8980) return col;
        return bunny || cat
          ? y < 5
            ? 0xffc1ba
            : white
          : y < 5
            ? 0xb67467
            : 0x563a39;
      }
      if (id === 1) {
        if (bunny) {
          const r = (X / 5.9) ** 2 + (Y / 5.6) ** 2 + (Z / 5.7) ** 2;
          return r < 1 ? (Y < -2 ? 0xeabcc0 : Y < 0 ? 0xffe4df : 0xffffff) : -1;
        }
        // Sweep along a hooked centreline, keeping the root embedded in the back.
        if (Y < -5 || Y > 23 || Z > 6 || u > 15) return -1;
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const dx = X - (cat ? 2.3 : 0) * Math.sin(t * 6.28);
          const dy = Y - (cat ? 18 : 12) * t,
            dz = Z + 5 * Math.sin(t * 2.15);
          const radius = cat ? 3.15 : 4.6 + 1.6 * Math.sin(t * 3);
          if (dx * dx + dy * dy + dz * dz <= radius * radius)
            return cat
              ? Y > 14
                ? ink
                : Y > 9
                  ? 0xffb259
                  : 0x733932
              : Y > 8
                ? 0x453133
                : Y > 4
                  ? 0xe5a663
                  : 0x684236;
        }
        return -1;
      }
      if (id === 2 || id === 3) {
        if (bunny) {
          const r = (X / 4.35) ** 2 + ((Y - 6) / 11.6) ** 2 + (Z / 3.1) ** 2;
          return r < 1
            ? (X / 2.65) ** 2 + ((Y - 7) / 8.6) ** 2 + (Z * Z) / 16 < 1
              ? 0xffafba
              : white
            : -1;
        }
        if (cat) {
          const span = 6.8 - Y * 0.54;
          if (
            Y < -4 ||
            Y > 10 ||
            Math.abs(u - 12 - Y * 0.22) > span ||
            Math.abs(Z) > span * 0.58
          )
            return -1;
          return Z > 1 && Y < 6 ? 0xffb4ad : x < 0 ? ink : ginger;
        }
        const r = (X / 6.3) ** 2 + ((Y - 2) / 6.7) ** 2 + (Z / 4.1) ** 2;
        return r < 1
          ? (X / 4.25) ** 2 + ((Y - 2) / 4.6) ** 2 < 1
            ? 0x4a3235
            : 0xa87048
          : -1;
      }
      const base = hamster.paint(x, y, z, id, p);
      if (
        base < 0 ||
        base === 0x40221c ||
        base === 0xffffff ||
        base === 0xcb6258 ||
        base === 0xff9c77
      )
        return base;
      const fuzz = Math.sin(x * 123 + y * 72 + z * 36) * 0.55;
      if (bunny)
        return y < 10 + fuzz ? 0xf4d5db : y < 18 + fuzz ? 0xffe9e8 : white;
      if (cat) {
        if (
          ((x + 12) / 10) ** 2 + ((y - 24) / 11) ** 2 + ((z + 14) / 13) ** 2 <
            1 + fuzz * 0.08 ||
          (z > 7 && x < -3 && y > 21)
        )
          return ink;
        if (
          ((x - 15) / 11) ** 2 + ((y - 17) / 10) ** 2 + ((z + 10) / 14) ** 2 <
            1 + fuzz * 0.08 ||
          (z > 7 && x > 3 && y > 20)
        )
          return ginger;
        return white;
      }
      if (z > 14 && ((u - 10) / 8) ** 2 + ((y - 21) / 5) ** 2 < 1)
        return 0x513335;
      if (y < 12 + fuzz || (z > 12 && y < 19)) return 0xffddaf;
      return y > 28 + fuzz ? 0xcc935d : y > 19 + fuzz ? 0xb57749 : 0x945535;
    },
  };
}
export const animals = [
  hamster,
  animal("rabbit"),
  animal("cat"),
  animal("tanuki"),
  friend("guinea"),
  friend("chin"),
  friend("squirrel"),
  friend("corgi"),
  otter,
  ...forestFriends,
];
export let active = hamster;
export function setActive(index: number) {
  active = animals[index] ?? hamster;
}
