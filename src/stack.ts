import { defaults } from "./motion";
type Point = [number, number, number];
export interface AnimalDefinition {
  pivots: Point[];
  gait: typeof defaults;
  name: string;
  height?: number;
  depth?: number;
  flexibleTail?: boolean;
  uprightTail?: number;
  weight: Point;
  paint: (x: number, y: number, z: number, id: number, p: Point) => number;
}
export const hamster: AnimalDefinition = {
  gait: defaults,
  name: "ハムスター",
  weight: [-19, 6, 19],
  pivots: [
    [0, 18, 0],
    [0, 15, -23],
    [-12, 34, 11],
    [12, 34, 11],
    [-10, 5, -13],
    [10, 5, -13],
    [-9, 5, 12],
    [9, 5, 12],
  ],
  paint(x, y, z, id, [a, b, c]) {
    const X = x - a,
      Y = y - b,
      Z = z - c,
      u = Math.abs(x);
    const oval = (r: number, h: number, d: number) =>
      (X * X) / r / r + (Y * Y) / h / h + (Z * Z) / d / d;
    if (id === 1)
      return oval(3.6, 3.45, 3.8) < 1 ? (Y < -0.8 ? 0xe99975 : 0xfff9ed) : -1;
    if (id < 4 && id)
      return oval(5.9, 6, 3) < 1
        ? oval(4.2, 4.6, 4) < 1
          ? 0xf09b89
          : 0xb66a46
        : -1;
    if (id >= 4)
      return oval(4.2, 4.5, 6) < 1
        ? Z < -4 && Math.abs(X) < 2 && Y < 1
          ? 0xff8980
          : Y < 0
            ? 0xffbdad
            : 0xffe4ca
        : -1;
    const rump =
      (u - 2.8) ** 2 / 18.7 ** 2 +
      (y - 17) ** 2 / 16 ** 2 +
      (z + 6) ** 2 / 17 ** 2;
    const head =
      (x * x) / 16 ** 2 + (y - 20) ** 2 / 15 ** 2 + (z - 11) ** 2 / 14 ** 2;
    const k = Math.max(0, 0.42 - Math.abs(head - rump));
    if (Math.min(head, rump) - (k * k) / 1.68 > 1) return -1;
    if (z > 19 && (u - 7) ** 2 + (y - 21) ** 2 < 5)
      return y === 22 && u === 7 ? 0xffffff : 0x40221c;
    if (z > 23 && u < 2 && y === 17) return 0xcb6258;
    if (z > 17 && (u - 11) ** 2 + (y - 17) ** 2 < 6) return 0xff9c77;
    const noise = Math.sin(x * 123 + y * 72 + z * 36) * 0.65;
    const cream =
      y < 13 + 4 * Math.cos((u - 9) * 0.18) + noise ||
      (z > 7 && u > 12 && y < 23) ||
      (z > 15 && u < 4);
    return cream
      ? 0xffefd0
      : y > 29 + noise && u < 7 && z > 0
        ? 0xffce84
        : y > 26 + noise
          ? 0xffbb5d
          : 0xf99940;
  },
};
export function faces(
  data: Int32Array,
  w: number,
  d: number,
  emit: (i: number, axis: number, sign: number) => void,
) {
  const stride = [1, w * d, w];
  for (let i = 0; i < data.length; i++)
    if (data[i] >= 0)
      for (let axis = 0; axis < 3; axis++) {
        const n = stride[axis],
          size = [w, data.length / w / d, d][axis],
          pos = Math.floor(i / n) % size;
        for (let sign = -1; sign <= 1; sign += 2)
          if (pos + sign < 0 || pos + sign >= size || data[i + n * sign] < 0)
            emit(i, axis, sign);
      }
}
export function build(def = hamster) {
  const w = 48,
    d = def.depth ?? 56,
    h = def.height ?? 40,
    vertices: number[] = [],
    indices: number[] = [],
    layers = new Int32Array(w * d * h).fill(-1);
  def.pivots.forEach((pivot, id) => {
    const data = new Int32Array(layers.length).fill(-1);
    for (let y = 0, i = 0; y < h; y++)
      for (let z = -d / 2; z < d / 2; z++)
        for (let x = -24; x < 24; x++, i++) {
          const color = def.paint(x, y, z, id, pivot);
          if (color >= 0) data[i] = layers[i] = color;
        }
    faces(data, w, d, (i, axis, sign) => {
      const x = (i % w) - 24,
        y = Math.floor(i / w / d),
        z = (Math.floor(i / w) % d) - d / 2;
      const col = data[i],
        base = vertices.length / 10;
      const light = Math.min(
        1.06,
        0.98 +
          0.005 * (y - 20) -
          0.004 * x -
          0.11 * (x / 22) ** 4 -
          0.11 * Math.max(0, (12 - y) / 12),
      );
      for (let j = 0; j < 4; j++) {
        const p = [x, y, z];
        p[axis] += sign * 0.5;
        p[(axis + 1) % 3] += (j % 2) - 0.5;
        p[(axis + 2) % 3] += Math.floor(j / 2) - 0.5;
        vertices.push(
          ...p,
          id,
          ...pivot,
          ((col >> 16) * light) / 255,
          (((col >> 8) & 255) * light ** 1.5) / 255,
          ((col & 255) * light) / 255,
        );
      }
      for (const j of sign > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 1, 2, 3])
        indices.push(base + j);
    });
  });
  return {
    layers,
    vertices: new Float32Array(vertices),
    indices: new Uint32Array(indices),
    w,
    h,
    d,
  };
}
