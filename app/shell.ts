import type { Parts } from "./Shapes";
import type { themes } from "./look";
import { tile } from "./routes";
export function limits(edge: number | undefined, count: number) {
  const extent = (base: number) =>
    edge
      ? (edge + 0.5) * tile
      : count > base + 4
        ? 26.2
        : count > base
          ? 20
          : 13;
  return { left: extent(6), right: extent(8) };
}
export function enclose(
  p: Parts,
  t: (typeof themes)[number],
  left: number,
  right: number,
  wall: string,
) {
  const mid = (right - left) / 2,
    w = left + right;
  const trim = t.id === "ocean" || t.id === "space" ? "#49667a" : "#805a48";
  const { box: b, orb: o } = p;
  // The outer shell overlaps the floor, back wall and existing half-height sides.
  b(mid, 3.76, 10.12, w + 0.8, 8, 0.44, wall);
  b(mid, 3.76, -10.42, w + 0.8, 8, 0.44, wall);
  b(mid, 7.88, 0, w + 1, 0.56, 21.4, wall);
  for (const x of [-left, right]) {
    const s = Math.sign(x);
    b(x + s * 0.16, 3.76, 0, 0.46, 8, 21.2, wall);
    b(x - s * 0.16, 0.19, 0, 0.15, 0.38, 20, trim);
    for (const z of [-5, 1, 6]) {
      b(x - s * 0.13, 4.6, z, 0.14, 2.65, 3.35, trim);
      b(x - s * 0.22, 4.6, z, 0.06, 2.38, 3.08, t.sky);
      o(x - s * 0.28, 4.94, z + 0.55, 0.07, 0.74, 0.74, t.lamp);
      o(x - s * 0.29, 3.98, z - 0.32, 0.09, 1, 2.4, t.rug);
    }
  }
  for (let x = mid - 3; x > -left; x -= 6)
    for (const a of [x, 2 * mid - x]) {
      b(a, 7.47, 0, 0.23, 0.3, 20, trim);
      for (const z of [-4, 4]) {
        b(a, 7.21, z, 1.4, 0.22, 2.85, t.rug);
        p.add("light", a, 7.06, z, 1.29, 0.21, 2.68, t.light);
      }
    }
  b(mid, 0.18, 9.83, w, 0.36, 0.22, trim);
  b(mid, 2.25, 9.76, 3.12, 4.58, 0.22, trim);
  b(mid, 2.15, 9.6, 2.78, 4.32, 0.14, t.rug);
  b(mid, 3.13, 9.49, 2.05, 1.35, 0.12, t.sky);
  o(mid + 1, 2, 9.35, 0.22, 0.22, 0.36, t.lamp);
  o(mid, 5.94, 9.7, 1.7, 1.7, 0.26, trim);
  o(mid, 5.94, 9.6, 1.5, 1.5, 0.2, "#fff5dd");
  b(mid, 6.22, 9.47, 0.065, 0.6, 0.07, trim);
  b(mid + 0.19, 5.94, 9.47, 0.45, 0.07, 0.07, trim);
  b(mid - 4, 3.34, 9.68, 3, 0.24, 0.33, trim);
  for (let i = 0; i < 4; i++)
    o(mid - 5.1 + i * 0.73, 3.34, 9.41, 0.17, 0.17, 0.38, t.lamp);
  for (const y of [3.1, 4.6]) {
    b(mid + 5, y, 9.53, 4, 0.15, 0.68, trim);
    for (let i = 0; i < 8; i++)
      b(
        mid + 3.6 + i * 0.38,
        y + 0.52,
        9.53,
        0.32,
        0.85,
        0.48,
        [t.decor, t.rug, t.sky][i % 3],
      );
  }
  for (const x of [mid - 7, mid + 8]) {
    p.tube(x, 0.69, 9, 1.08, 1.38, 1.08, t.rug);
    for (let i = 0; i < 8; i++)
      p.add(
        "orb",
        x + 0.36 * Math.sin(i),
        1.9 + 0.25 * Math.cos(i),
        9 + 0.32 * Math.cos(i),
        0.43,
        1.66,
        0.54,
        i % 2 ? "#437664" : "#78a67a",
        0.64 * Math.cos(i),
      );
  }
  return p;
}
