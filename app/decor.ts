import type { Parts } from "./Shapes";
import type { themes } from "./look";
type Theme = (typeof themes)[number];
export function ornament(p: Parts, k: string, x = 0, z = 0) {
  const b = (y: number, w: number, h: number, d: number, c: string) =>
      p.box(x, y, z, w, h, d, c),
    ink = "#334047",
    gold = "#ffbf69",
    cream = "#fff3df";
  switch (k) {
    case "Snowman":
      p.orb(x, 0.55, z, 1.1, 1.1, 1.1, cream);
      p.orb(x, 1.35, z, 0.84, 0.84, 0.84, cream);
      p.tube(x, 1.72, z, 0.88, 0.14, 0.88, ink);
      p.orb(x, 1.35, z + 0.4, 0.15, 0.15, 0.24, gold);
      break;
    case "Surfboard":
      p.add("orb", x, 1.6, z, 1, 3.4, 0.34, "#5bcdbc", 0.22);
      p.add("orb", x, 1.6, z + 0.06, 0.25, 3.35, 0.36, cream, 0.22);
      break;
    case "Reading stack":
      for (let i = 0; i < 9; i++)
        p.add(
          "box",
          x,
          0.1 + i * 0.2,
          z,
          1.1,
          0.19,
          0.85,
          [ink, cream, "#a44842"][i % 3],
          0,
          0,
          i * 0.35,
        );
      break;
    case "Satellite":
      p.orb(x, 1, z, 0.7, 0.7, 0.7, cream);
      b(0.99, 1.44, 0.4, 0.2, "#576ab8");
      b(0.5, 0.13, 1, 0.12, ink);
      break;
    case "Bonsai":
    case "Monstera":
    case "Coral": {
      const high = k === "Monstera";
      p.tube(x, 0.33, z, 1.2, 0.66, 1.2, "#ab6753");
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4,
          y = 1.1 + i * (high ? 0.27 : 0.12);
        p.add(
          "tube",
          x,
          y / 2 + 0.4,
          z,
          0.08,
          y,
          0.08,
          k === "Coral" ? "#ee917d" : "#674437",
          0.24 * Math.cos(a),
        );
        p.add(
          "orb",
          x + 0.37 * Math.cos(a),
          y,
          z + 0.34 * Math.sin(a),
          0.68,
          high ? 1 : 0.32,
          0.6,
          k === "Coral" ? "#ff9787" : i % 2 ? "#529064" : "#316557",
          high ? a : 0,
        );
      }
      break;
    }
    case "Filament lamp":
      b(1.6, 0.1, 3.2, 0.1, ink);
      b(0.07, 0.8, 0.14, 0.8, ink);
      p.add("light", x, 3, z, 0.7, 1, 0.7, gold);
      break;
    case "Hearth":
      b(1, 1.43, 2, 1, ink);
      for (let i = 0; i < 5; i++)
        for (const j of [-1, 1])
          p.box(
            x + j * 0.59,
            0.22 + i * 0.42,
            z + 0.42,
            0.31,
            0.4,
            0.4,
            i % 2 ? "#928887" : "#b3a697",
          );
      b(2.2, 1.5, 0.25, 1.4, "#85492c");
      for (let i = -1; i <= 1; i++)
        p.add(
          "light",
          x + i * 0.25,
          0.55,
          z + 0.56,
          0.4,
          1.1 - Math.abs(i) * 0.43,
          0.5,
          i ? gold : "#ff7033",
        );
      break;
    case "Espresso bar":
      b(0.72, 1.44, 1.44, 1.22, "#975239");
      b(1.5, 1.55, 0.14, 1.45, cream);
      b(2, 1, 0.9, 0.7, ink);
      p.box(x, 2.28, z + 0.33, 1, 0.25, 0.45, "#c3c4bf");
      p.tube(x, 1.8, z + 0.5, 0.34, 0.4, 0.34, cream);
      b(3.2, 1.4, 1.24, 0.12, "#25443c");
      for (let i = 0; i < 4; i++)
        p.box(x, 2.88 + i * 0.2, z + 0.07, 0.92 - i * 0.11, 0.046, 0.02, cream);
      break;
  }
}
export function styleRoom(p: Parts, t: Theme, e: number, custom: boolean) {
  const { id } = t;
  if (!custom && t.object === id) ornament(p, t.special, 9, -7.5);
  if (id === "zen") {
    for (let i = -12; i <= 12; i += 3)
      p.box(i, 0.022, 0, 0.055, 0.02, 20, "#737450");
    for (let j = -10; j <= 10; j += 5)
      p.box(0, 0.022, j, e * 2, 0.02, 0.065, "#737450");
    for (const s of [-1, 1]) {
      p.box(s * e, 2, 0, 0.15, 4, 16, "#fff3d7");
      for (let i = -8; i <= 8; i += 2)
        p.box(s * (e - 0.1), 2, i, 0.15, 4, 0.12, "#825835");
      for (let i = 0; i <= 4; i++)
        p.box(s * (e - 0.1), i, 0, 0.12, 0.09, 16, "#825835");
    }
  }
  if (id === "loft" || id === "cabin") {
    const brick = id === "loft";
    for (let i = 0; i < 16; i++) {
      const w = brick ? 1.22 : e * 2;
      for (let x = -e + w / 2; x < e; x += w)
        p.add(
          "plank",
          x + (brick ? (i % 2) * 0.4 : 0),
          0.24 + i * 0.47,
          -9.835,
          w - 0.024,
          0.45,
          0.06,
          i % 2 ? t.wall : brick ? "#994f42" : "#854930",
        );
    }
    if (brick)
      for (const x of [-10, 0, 10]) {
        p.box(x, 7.48, -8, 0.32, 0.4, 4, "#403841");
        p.tube(x, 6.48, -6.2, 0.06, 2, 0.06, "#403841");
        p.add("pine", x, 5.55, -6.2, 1.3, 0.65, 1.3, "#353038");
        p.add("light", x, 5.22, -6.2, 0.82, 0.22, 0.82, t.lamp);
      }
    else
      for (let i = 0; i < 14; i++)
        p.box(
          0,
          0.111,
          4.6 + i * 0.23,
          10,
          0.05,
          0.18,
          i % 2 ? t.rug : "#eab987",
        );
  }
  if (id === "garden")
    for (let i = -12; i <= 12; i += 2) {
      p.box(i, 7.52, -8, 0.09, 0.14, 4, "#528477");
      for (let j = 0; j < 6 + ((i * i) % 8); j++)
        p.add(
          "orb",
          i + Math.sin(j) * 0.21,
          7.5 - j * 0.17,
          -9.23,
          0.46,
          0.25,
          0.21,
          j % 2 ? "#559b63" : "#85b65d",
          Math.cos(j),
        );
      if (Math.abs(i) === 12)
        for (let z = -7; z < 8; z += 4)
          ornament(p, t.special, Math.sign(i) * (e - 0.52), z);
    }
  return p;
}
