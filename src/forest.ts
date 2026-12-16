import { hamster, type AnimalDefinition } from "./stack";
import { defaults } from "./motion";

const cream = 0xfff3d7,
  dark = 0x40313c,
  pink = 0xff978e;
const coats = {
  パンダ: 0xfffaf0,
  キツネ: 0xff9333,
  こぶた: 0xffb1b5,
  ひつじ: 0xfff1ce,
  レッサーパンダ: 0xc0552c,
  こじか: 0xda8344,
};
type Species = keyof typeof coats;
function forest(
  name: Species,
  frequency: number,
  sway: number,
  roll: number,
): AnimalDefinition {
  const panda = name === "パンダ",
    fox = name === "キツネ",
    pig = name === "こぶた",
    wool = name === "ひつじ",
    red = name === "レッサーパンダ",
    deer = name === "こじか";
  const fur = coats[name],
    long = fox || red;
  const earX = wool ? 16 : deer ? 14 : 11;
  const earY = wool ? 27 : fox ? 31 : 32;
  return {
    name,
    height: 46,
    depth: 70,
    flexibleTail: long,
    weight: hamster.weight,
    pivots: [
      [0, 18, 0],
      [0, deer ? 19 : 16, -21],
      [-earX, earY, 10],
      [earX, earY, 10],
      ...hamster.pivots.slice(4),
    ],
    gait: {
      ...defaults,
      gaitFrequency: frequency,
      pelvisSway: sway,
      bodyRoll: roll,
      pelvisYaw: long ? 10 : 7,
      bodyBob: deer ? 1.42 : panda ? 0.78 : 1.12,
      rumpSpringFrequency: wool ? 3.9 : pig ? 4.4 : 5,
      tailSpringFrequency: long ? 3.1 : 4.5,
      landingSquash: wool || pig ? 0.21 : 0.17,
    },
    paint(x, y, z, id, pivot) {
      const X = x - pivot[0],
        Y = y - pivot[1],
        Z = z - pivot[2],
        u = Math.abs(x);
      if (id >= 4) {
        const color = hamster.paint(x, y, z, id, pivot);
        if (color < 0 || color === 0xff8980 || Y < 0) return color;
        return pig ? 0xe78489 : wool || deer ? 0x985c43 : dark;
      }
      if (id === 1) {
        if (long) {
          // A swept brush, angled to one side to leave the footfalls visible.
          const t = Math.max(
            0,
            Math.min(1, (X * 0.88 + Y * 0.35 - Z * 0.42) / 21),
          );
          const r = red ? 5.5 - 1.8 * t : 4 + 3 * Math.sin(t * 3.7) - 1.4 * t;
          if (
            (X - 18 * t) ** 2 +
              (Y - 11 * t * t + 3 * t) ** 2 +
              (Z + 9 * t) ** 2 >
            r * r
          )
            return -1;
          return red
            ? Math.floor(t * 6) % 2
              ? 0xffb360
              : 0x963a24
            : t > 0.67
              ? cream
              : 0xff8626;
        }
        if (pig) {
          if (Math.abs(Z + 3) > 4) return -1;
          const angle = Math.atan2(Y, X) + Math.PI;
          const radius = Math.hypot(X, Y);
          if (
            (radius - 2 - angle * 0.79) ** 2 + (Z + 2 + angle * 0.65) ** 2 <
              1.8 ||
            (X + 2) ** 2 + Y * Y + Z * Z < 6
          )
            return 0xe95979;
          return -1;
        }
        if (deer)
          return (X / 3.5) ** 2 + ((Y - 3) / 6) ** 2 + (Z / 4) ** 2 < 1
            ? Y > 4
              ? 0x99502b
              : cream
            : -1;
        return (X / 5) ** 2 + (Y / 4.8) ** 2 + (Z / 5) ** 2 < 1
          ? Y < 0
            ? 0xe6bc9d
            : 0xfffdf1
          : -1;
      }
      if (id === 2 || id === 3) {
        const side = u - earX;
        if (wool || deer) {
          const r =
            ((side - 2) / 6) ** 2 +
            ((Y - (deer ? 0.8 : -0.65) * side) / 3.9) ** 2;
          return r + (Z / 3) ** 2 < 1
            ? r < 0.43
              ? pink
              : wool
                ? 0x855040
                : fur
            : -1;
        }
        if (panda) return X * X + Y * Y + Z * Z * 3 < 43 ? dark : -1;
        const h = fox ? 13 : pig ? 8 : 10;
        const width = 6.9 * (1 - Y / h);
        if (
          Y < -3 ||
          Y >= h ||
          Math.abs(side - Y * 0.26) > width ||
          Math.abs(Z) > 3.5 - Y * 0.18
        )
          return -1;
        if (pig) return Y > 2 && side < 2 ? 0xf37b8c : fur;
        return Math.abs(side - Y * 0.26) < width * 0.57 && Y < h * 0.65
          ? red
            ? dark
            : 0xffce96
          : red
            ? cream
            : Y > 8
              ? dark
              : fur;
      }
      const base = hamster.paint(x, y, z, id, pivot);
      if (base < 0) return -1;
      if (base === 0x40221c || base === 0xffffff) return base;
      if (pig && z > 21 && (u / 5) ** 2 + ((y - 17) / 3) ** 2 < 1)
        return u === 2 && Math.abs(y - 17) < 2 ? 0x943845 : 0xff6382;
      if (z > 22 && u < 2 && y === 17) return dark;
      if (z > 16) {
        if (panda && (u - 8) ** 2 + (y - 20) ** 2 < 24) return 0x574551;
        if (wool && y < 26) return 0xbd8966;
        if (red && (u < 4 || y < 19 || (Math.abs(u - 8) < 3 && y > 23)))
          return cream;
        if (fox && y < 20) return cream;
        if (base === 0xff9c77) return pink;
      }
      if (panda) return (z > -3 && z < 8 && y < 31) || y < 9 ? dark : fur;
      if (wool) {
        const tuft =
          Math.cos(x * 0.67 + Math.sin(y * 0.5)) + Math.cos(y * 0.72 + z * 0.5);
        return tuft < -1.25 ? 0xf2d5aa : tuft > 0.5 ? 0xfffdf2 : fur;
      }
      if (deer && z < 0) {
        for (const [a, b] of [
          [6, 28],
          [13, 24],
          [17, 18],
          [17, 29],
          [10, 19],
        ])
          if ((u - a) ** 2 + (y - b) ** 2 < 5) return cream;
        if (z < -10 && u < 10 && y < 19 - u * 0.45) return cream;
      }
      if (red && y < 14 + Math.cos(u * 0.3) * 2) return dark;
      if (y < 11 + Math.sin(u * 0.36) * 2) return pig ? 0xffd3c6 : cream;
      if (pig && z < -9 && (u - 13) ** 2 + (y - 15) ** 2 < 13) return 0xff919d;
      return fur;
    },
  };
}
export const forestFriends = [
  forest("パンダ", 2.32, 2.6, 5.4),
  forest("キツネ", 3.03, 1.9, 3.5),
  forest("こぶた", 2.86, 2.45, 5),
  forest("ひつじ", 2.54, 2.3, 4.6),
  forest("レッサーパンダ", 2.72, 2.5, 4.8),
  forest("こじか", 3.1, 1.85, 3.3),
];
