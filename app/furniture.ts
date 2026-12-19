import { ornament } from "./decor";
import { Parts } from "./Shapes";
import type { themes } from "./look";
import type { Layout, Piece } from "./layoutData";
import { table, wallItem } from "./layoutData";
import { tile } from "./routes";
const white = "#eedcc7",
  metal = "#60444a",
  oak = "#d6bea0",
  slate = "#688681";
function plant(p: Parts, x: number, z: number) {
  p.tube(x, 0.57, z, 1.08, 1.14, 1.08, white);
  p.tube(x, 1.14, z, 0.94, 0.04, 0.94, "#504c46");
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      h = 1.4 + (i % 4) * 0.3;
    p.add(
      "orb",
      x + Math.cos(a) * 0.42,
      1.06 + h * 0.35,
      z + Math.sin(a) * 0.42,
      0.41,
      h,
      0.39,
      i % 2 ? "#487660" : "#74947a",
      -0.55 * Math.cos(a),
      0.55 * Math.sin(a),
    );
  }
}

type Theme = (typeof themes)[number];
export function furniture(t: Theme, o: Piece, winter: boolean) {
  const p = new Parts(),
    { box: b, tube: c, orb: oBall } = p;
  const white = t.wall;
  function chair(x: number, z: number, angle: number) {
    c(x, 0.19, z, 0.96, 0.09, 0.96, metal);
    c(x, 0.41, z, 0.14, 0.48, 0.14, metal);
    p.add("box", x, 0.67, z, 1.17, 0.25, 1.02, slate, 0, 0, angle);
    p.add(
      "box",
      x - 0.52 * Math.sin(angle),
      o.kind !== "Desk" ? 0.83 : 1.13,
      z - 0.52 * Math.cos(angle),
      1.12,
      o.kind !== "Desk" ? 0.54 : 1.13,
      0.17,
      "#527470",
      0,
      -0.12,
      angle,
    );
    for (const s of [-1, 1])
      p.add(
        "box",
        x + 0.56 * s * Math.cos(angle),
        0.92,
        z - 0.56 * s * Math.sin(angle),
        0.09,
        0.12,
        0.65,
        metal,
        0,
        0,
        angle,
      );
  }

  const x = 0,
    z = 0,
    id = o.slot ?? 0,
    k = o.kind;
  if (k === "Accent") {
    if (t.object === t.id) ornament(p, t.special);
    else if (t.object === "tree" && winter) {
      c(0, 0.48, 0, 1, 0.95, 1, oak);
      for (let j = 0; j < 4; j++)
        p.add(
          "pine",
          0,
          1.46 + j * 0.8,
          0,
          2.35 - j * 0.38,
          2.18,
          2.35 - j * 0.38,
          j % 2 ? "#30594c" : "#25473e",
        );
      for (let i = 0; i < 29; i++) {
        const r = 1.12 - i * 0.029;
        p.add(
          "light",
          Math.sin(i) * r,
          1 + i * 0.125,
          Math.cos(i) * r,
          0.14,
          0.14,
          0.14,
          "#ffe2a4",
        );
      }
    } else if (t.object === "palm") {
      c(0, 2, 0, 0.4, 4, 0.4, oak);
      for (let j = 0; j < 9; j++)
        p.add(
          "orb",
          0.6 * Math.sin(j),
          4,
          0.6 * Math.cos(j),
          0.8,
          0.38,
          2.1,
          j % 2 ? "#477f68" : "#75ab6b",
          0,
          0.35,
          j,
        );
    } else if (t.object === "planet") {
      oBall(0, 3, 0, 2.15, 2.15, 2.15, "#6688cc");
      p.add("ring", 0, 3, 0, 3, 3, 0.45, "#cbdaff", 0, 1.2);
    } else plant(p, 0, 0);
  } else if (k === "Desk") {
    chair(x, z, 0);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        b(x + s * 1.56, 0.55, z + 1.26 + d * 0.52, 0.105, 1.1, 0.105, metal);
    p.add(
      "plank",
      x,
      t.id === "zen" ? 0.89 : 1.11,
      z + 1.26,
      3.63,
      0.15,
      1.48,
      oak,
    );
    p.add(
      "plank",
      x,
      t.id === "zen" ? 0.97 : 1.19,
      z + 1.26,
      3.62,
      t.id === "zen" ? 0.39 : 0.04,
      1.47,
      t.object === t.id ? t.decor : white,
    );

    b(x, 1.24, z + 0.94, 1.08, 0.06, 0.33, slate);
    b(x, 1.25, z + 1.62, 0.66, 0.07, 0.39, metal);
    b(x, 1.43, z + 1.69, 0.13, 0.36, 0.1, metal);
    p.add("plank", x, 1.77, z + 1.62, 1.69, 0.94, 0.092, "#303941");
    b(x, 1.77, z + 1.68, 0.16, 0.09, 0.03, slate);
    b(x + 0.29, 1.51, z + 1.69, 0.21, 0.065, 0.045, metal);
    p.add(
      "tube",
      x + 0.29,
      1.394,
      z + 1.72,
      0.034,
      0.24,
      0.034,
      "#252f39",
      0,
      -0.24,
    );
    b(x + 0.14, 1.275, z + 1.75, 0.33, 0.033, 0.033, "#252f39");
    c(x + 1.2, 1.38, z + 1.19, 0.31, 0.35, 0.31, slate);
    c(x + 1.2, 1.56, z + 1.19, 0.25, 0.01, 0.25, "#594333");
    if (id % 2) b(x - 1.22, 1.26, z + 1.35, 0.58, 0.09, 0.76, "#8c9d94");
  } else if (table(o)) {
    const tz = 0,
      theme = t;
    b(0, 0.04, tz, 10.5, 0.065, 4.55, "#a37566");
    b(0, 0.078, tz, 10.3, 0.035, 4.45, theme.rug);
    for (const s of [-1, 1]) b(s * 2.92, 0.59, tz, 0.31, 1.05, 1.74, metal);
    if (k !== "Oval") b(0, 1.12, tz, 7.56, 0.22, 2.02, "#a16d51");
    if (k === "Oval") c(0, 1.24, 0, 7.52, 0.16, 2.3, oak);
    else b(0, 1.235, 0, 7.5, 0.065, 1.99, "#e5bf96");
    b(0, 1.283, tz, 1.39, 0.04, 0.24, metal);
    for (const s of [-1, 1]) {
      b(s * 2.4, 1.3, tz, 0.77, 0.064, 0.87, slate);
      b(s * 2.4, 1.34, tz, 0.64, 0.03, 0.77, "#fff0da");
    }

    for (const [u, v] of [
      [-3, 0],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [3, 0],
    ])
      chair(u * tile, v * tile, Math.atan2(-u * (v === 0 ? 1 : 0), -v));
  } else if (k === "Coffee") {
    b(0, 0.72, 0, 1.46, 1.44, 3.3, white);
    b(0, 1.48, 0, 1.58, 0.13, 3.39, oak);
    b(0, 2.13, -0.5, 1.05, 1.17, 1.3, metal);
    b(-0.5, 2.42, -0.5, 0.27, 0.15, 0.8, "#222831");
    for (let i = 0; i < 2; i++)
      c(-0.24, 1.74, 0.58 + i * 0.44, 0.37, 0.37, 0.37, white);
  } else if (k === "Sofa") {
    b(0, 0.58, 0, 1.5, 0.77, 4.55, "#557675");
    b(-0.62, 1.24, 0, 0.51, 1.62, 4.55, slate);
    for (const s of [-1, 1]) {
      b(0.1, 0.99, s * 1.05, 1.35, 0.33, 1.99, "#829d91");
      b(0, 1.12, s * 2.05, 1.5, 0.9, 0.42, slate);
      p.add(
        "box",
        -0.48,
        1.52,
        s * 1.38,
        0.59,
        0.9,
        1.05,
        s > 0 ? "#dcb48b" : "#c28170",
        -0.33,
      );
    }
  } else if (k === "Lamp") {
    c(0, 0.1, 0, 0.8, 0.2, 0.8, metal);
    c(0, 1.4, 0, 0.1, 2.8, 0.1, metal);
    p.add("pine", 0, 2.8, 0, 1.34, 1, 1.34, t.decor);
    p.add("light", 0, 2.45, 0, 1, 0.45, 1, t.lamp);
  } else if (k === "Window") {
    p.add("plank", x, 3.87, -9.79, 3.56, 6.56, 0.18, "#684847");
    b(x, 0.61, -9.49, 3.85, 0.2, 0.69, "#a07557");
    b(x, 3.87, -9.58, 0.115, 6.25, 0.16, "#a77e61");
    for (const y of [2.83, 4.91]) b(x, y, -9.58, 3.29, 0.107, 0.16, "#a77e61");
    if (winter) oBall(x, 0.77, -9.57, 3.27, 0.19, 0.36, "#dbe6f6");
  } else if (k === "Board")
    p.add("plank", 0, 4.55, -9.73, 4.32, 2.45, 0.16, slate);
  else if (k === "Screen") b(0, 4, -9.6, 4.5, 3, 0.22, "#253039");
  else if (k === "Plant") plant(p, 0, 0);
  else if (k === "Chair") chair(0, 0, 0);
  else if (k === "Monitor") {
    b(0, 1, 0, 0.16, 1.9, 0.18, metal);
    b(0, 1.7, 0, 1.5, 0.9, 0.16, "#253039");
    b(0, 1.7, 0.095, 0.16, 0.08, 0.03, slate);
    b(0.22, 1.17, 0.11, 0.035, 0.56, 0.035, metal);
    b(0, 1.7, -0.095, 1.38, 0.78, 0.022, t.sky);
    b(0.32, 1.86, -0.115, 0.31, 0.27, 0.02, t.decor);
    b(0, 0.1, 0, 1, 0.18, 0.7, metal);
  } else if (k === "Armchair") {
    b(0, 0.6, 0, 1.48, 1, 1.46, slate);
    b(0, 1.24, -0.5, 1.48, 1.3, 0.46, "#88a692");
  } else if (k === "Painting") {
    b(0, 4, -9.55, 3, 2, 0.14, oak);
    b(0, 4, -9.4, 2.76, 1.78, 0.16, t.sky);
    oBall(0.6, 4.2, -9.27, 0.78, 0.78, 0.08, t.decor);
  } else if (k === "Shelf") {
    b(0, 3, -9.48, 4, 0.2, 0.72, oak);
    plant(p, 0, -9.36);
    for (const list of p.batches.values())
      for (const i of list) if (i[1] !== 3) i[1] += 3;
  } else if (k === "Rug") b(0, 0.05, 0, 4.45, 0.09, 4.45, t.rug);
  else if (k === "Cabinet") {
    b(0, 1.4, 0, 1.48, 2.8, 1.38, oak);
    for (const side of [-1, 1])
      b(side * 0.35, 1.4, 0.7, 0.66, 2.6, 0.09, white);
  } else if (k === "Bookcase") {
    b(0, 1.95, 0, 3.1, 3.9, 1, metal);
    for (let j = 0; j < 4; j++) {
      b(0, 0.26 + j * 0.88, 0.52, 3.1, 0.1, 0.4, oak);
      for (let i = 0; i < 8; i++)
        b(
          i * 0.35 - 1.2,
          0.7 + j * 0.88,
          0.52,
          0.31,
          0.73,
          0.35,
          [slate, oak, t.rug][(i + j) % 3],
        );
    }
  } else ornament(p, k);
  return p;
}
export function furnish(l: Layout, theme: Theme, winter: boolean) {
  const parts = new Parts(),
    edge = (l.edge + 0.5) * tile;
  const colors = l.floor ? [l.floor] : theme.floor,
    wall = l.wall || theme.wall;
  parts.box(0, -0.33, 0, edge * 2, 0.5, 20.4, metal);
  for (let i = 0; i < 32; i++)
    for (let x = -edge; x < edge; x += 5) {
      const width = Math.min(5, edge - x);
      parts.add(
        "plank",
        x + width / 2,
        -0.07,
        (i - 15.5) * 0.625,
        width - 0.02,
        0.15,
        0.615,
        colors[(i + Math.floor(x + edge)) % colors.length],
      );
    }
  parts.box(0, 3.8, -10.05, edge * 2, 7.6, 0.38, wall);
  for (const side of [-1, 1])
    parts.box(side * edge, 1.24, 0, 0.24, 2.55, 20.2, wall);
  for (const item of l.items) {
    const p = furniture(theme, item, winter);
    const angle = (item.r * Math.PI) / 2;
    for (const [kind, list] of p.batches)
      for (const [x, y, z, w, h, d, color, rz, rx, ry] of list)
        parts.add(
          kind,
          item.x * tile + x * Math.cos(angle) + z * Math.sin(angle),
          y,
          (wallItem(item.kind) ? 0 : item.z * tile) +
            z * Math.cos(angle) -
            x * Math.sin(angle),
          w,
          h,
          d,
          color,
          rz,
          rx,
          ry + angle,
        );
  }
  return parts;
}
