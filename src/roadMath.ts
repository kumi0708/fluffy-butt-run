export function rand(i: number) {
  i = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  i = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296;
}
export const hill = (z: number) =>
  Math.sin(z * 0.047) * 46 + Math.sin(z * 0.084) * 13;
export const bend = (z: number) =>
  Math.sin(z * 0.056) * 0.74 + Math.sin(z * 0.117) * 0.26;

export function tunnel(z: number) {
  const t = z % 240;
  const u = Math.max(0, Math.min(1, (t - 68) / 10, (124 - t) / 10));
  return u * u * (3 - 2 * u);
}

export const zones = ["木漏れ日の森", "桜の小径", "もみじの丘", "月あかりの森"];
export const zone = (z: number) =>
  Math.floor(Math.max(0, z) / 120) % zones.length;
