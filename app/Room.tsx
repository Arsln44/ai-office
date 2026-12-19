import { Enclosure } from "./Enclosure";
import { styleRoom } from "./decor";
import { useVisualTheme } from "./studio";
import { studio, scene } from "./studio";
import { furnish } from "./furniture";
import { themes } from "./look";
import { WallPlan } from "./WallPlan";
import { useFrame } from "@react-three/fiber";
import type { PointLight } from "three";
import { useRef, useMemo } from "react";
import { Model, Parts } from "./Shapes";
import { Windows } from "./Windows";
import { useOffice, team } from "./store";

import { desks, seats, tile, tableRow } from "./routes";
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
function interior(
  winter: boolean,
  agents: typeof team,
  theme: (typeof themes)[number],
) {
  const white = theme.wall;
  const p = new Parts(),
    { box: b, orb: o, tube: c } = p;

  p.add("plank", 0, -0.29, 0, 26.4, 0.5, 20.36, "#79524a");
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 6; j++) {
      const l = Math.max(-13, -13 + 5.2 * j - (i % 3) * 1.7),
        r = Math.min(13, -7.8 + 5.2 * j - (i % 3) * 1.7);
      if (r - l > 0.01)
        p.add(
          "plank",
          (l + r) / 2,
          -0.07,
          (i - 15.5) * 0.625,
          r - l - 0.012,
          0.15,
          0.616,
          theme.floor[(i * 3 + j) % 4],
        );
    }
  p.add("plank", 0, 3.8, -10.03, 26.3, 7.6, 0.38, white);
  b(0, 0.2, -9.74, 26, 0.42, 0.14, "#926451");
  b(0, 7.58, -9.76, 26.3, 0.22, 0.47, "#8b6052");
  for (const s of [-1, 1]) {
    if (!agents.some((a) => a.id >= 6 && Math.sign(desks[a.id][0]) === s))
      p.add("plank", s * 13, 1.24, 0, 0.3, 2.55, 20.2, white);
    if (!agents.some((a) => a.id >= 6 && Math.sign(desks[a.id][0]) === s))
      b(s * 13, 2.56, 0, 0.38, 0.17, 20.28, "#956654");
    const x = s * 5.25;
    p.add("plank", x, 3.87, -9.79, 3.56, 6.56, 0.18, "#684847");
    b(x, 0.61, -9.49, 3.85, 0.2, 0.69, "#a07557");
    b(x, 3.87, -9.58, 0.115, 6.25, 0.16, "#a77e61");
    for (const y of [2.83, 4.91]) b(x, y, -9.58, 3.29, 0.107, 0.16, "#a77e61");
    if (winter) o(x, 0.77, -9.57, 3.27, 0.19, 0.36, "#dbe6f6");
    const lx = s * 11.86;
    c(lx, 0.13, 3.7, 0.91, 0.2, 0.91, metal);
    c(lx, 1.67, 3.7, 0.09, 3.2, 0.09, metal);
    p.add("pine", lx, 3.34, 3.7, 1.54, 1.11, 1.54, theme.decor);
    p.add("light", lx, 2.88, 3.7, 1.28, 0.38, 1.28, "#ffe1a1");
  }
  p.add("plank", 0, 4.55, -9.73, 4.32, 2.45, 0.16, slate);
  const tz = tableRow * tile;
  b(0, 0.04, tz, 11.2, 0.065, 5.38, "#a37566");
  b(0, 0.078, tz, 10.94, 0.035, 5.12, theme.rug);
  for (const s of [-1, 1]) b(s * 2.92, 0.59, tz, 0.31, 1.05, 1.74, metal);
  b(0, 1.12, tz, 7.56, 0.22, 2.02, "#a16d51");
  b(0, 1.235, tz, 7.5, 0.065, 1.99, "#e5bf96");
  b(0, 1.283, tz, 1.39, 0.04, 0.24, metal);
  for (const s of [-1, 1]) {
    b(s * 2.4, 1.3, tz, 0.77, 0.064, 0.87, slate);
    b(s * 2.4, 1.34, tz, 0.64, 0.03, 0.77, "#fff0da");
  }
  function chair(x: number, z: number, angle: number) {
    c(x, 0.19, z, 0.96, 0.09, 0.96, metal);
    c(x, 0.41, z, 0.14, 0.48, 0.14, metal);
    p.add("box", x, 0.67, z, 1.17, 0.25, 1.02, slate, 0, 0, angle);
    p.add(
      "box",
      x - 0.52 * Math.sin(angle),
      z > 3 ? 0.83 : 1.13,
      z - 0.52 * Math.cos(angle),
      1.12,
      z > 3 ? 0.54 : 1.13,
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
  const count = Math.max(6, ...agents.map((a) => a.id + 1));
  for (const side of [-1, 1]) {
    const cols =
      side < 0
        ? count > 10
          ? 2
          : count > 6
            ? 1
            : 0
        : count > 12
          ? 2
          : count > 8
            ? 1
            : 0;
    if (!cols) continue;
    const width = cols * 6.2 + 0.8,
      mid = side * (13 + width / 2);
    b(mid, -0.29, 0, width, 0.5, 20.36, "#79524a");
    for (let i = 0; i < 32; i++)
      b(mid, -0.07, (i - 15.5) * 0.625, width, 0.15, 0.616, theme.floor[i % 4]);
    b(mid, 3.8, -10.03, width, 7.6, 0.38, white);
    b(side * (13 + width), 1.24, 0, 0.3, 2.55, 20.2, white);

    b(
      side * (cols === 1 ? 10.5 : 12) * tile,
      1.05,
      4 * tile,
      cols * 4.1,
      0.18,
      1.75,
      oak,
    );
  }
  for (const [u, v] of seats.slice(0, Math.max(6, count)))
    chair(
      u * tile,
      v * tile,
      v === tableRow
        ? (-Math.sign(u) * Math.PI) / 2
        : v < tableRow
          ? 0
          : Math.PI,
    );
  desks.forEach(([u, v], id) => {
    if (id >= count) return;
    const x = u * tile,
      z = v * tile,
      a = agents.find((t) => t.id === id);
    chair(x, z, 0);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        b(x + s * 1.56, 0.55, z + 1.26 + d * 0.52, 0.105, 1.1, 0.105, metal);
    p.add(
      "plank",
      x,
      theme.id === "zen" ? 0.89 : 1.11,
      z + 1.26,
      3.63,
      0.15,
      1.48,
      oak,
    );
    p.add(
      "plank",
      x,
      theme.id === "zen" ? 0.97 : 1.19,
      z + 1.26,
      3.62,
      theme.id === "zen" ? 0.39 : 0.04,
      1.47,
      theme.object === theme.id ? theme.decor : white,
    );
    if (!a) return;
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
  });

  // Side lounge and compact shelves
  b(-11.46, 0.58, 0, 2.19, 0.77, 4.96, "#557675");
  b(-12.37, 1.24, 0, 0.51, 1.62, 4.94, slate);
  for (const s of [-1, 1]) {
    b(-11.35, 0.99, s * 1.05, 1.76, 0.33, 1.99, "#829d91");
    b(-11.41, 1.12, s * 2.29, 2.18, 0.9, 0.42, slate);
    p.add(
      "box",
      -11.95,
      1.52,
      s * 1.38,
      0.59,
      0.9,
      1.05,
      s > 0 ? "#dcb48b" : "#c28170",
      -0.33,
    );
  }
  if (theme.object !== "shelves" && theme.object !== "planet") {
    b(-11.41, 1.97, -9.04, 2.86, 3.94, 1.16, metal);
    for (let j = 0; j < 4; j++) {
      b(-11.41, 0.42 + j * 0.85, -8.39, 2.87, 0.14, 0.5, "#aa7857");
      for (let i = 0; i < 8; i++)
        b(
          -12.49 + i * 0.292,
          0.81 + j * 0.85,
          -8.31,
          0.26,
          0.52 + (i % 3) * 0.07,
          0.41,
          [slate, "#c9a88b", "#977574", "#758095"][(i + j) % 4],
        );
    }
  }
  plant(p, -11.35, -5.62);
  plant(p, 11.44, 7.51);
  plant(p, -11.44, 7.51);
  b(11.73, 0.72, 0, 1.46, 1.44, 3.3, white);
  b(11.73, 1.48, 0, 1.58, 0.13, 3.39, oak);
  b(11.73, 2.13, -0.5, 1.05, 1.17, 1.3, metal);
  b(11.18, 2.42, -0.5, 0.27, 0.15, 0.8, "#222831");
  for (let i = 0; i < 2; i++)
    c(11.49, 1.74, 0.58 + i * 0.44, 0.37, 0.37, 0.37, white);
  if (winter) {
    c(9.02, 0.45, -8.34, 1.25, 0.9, 1.25, oak);
    for (let i = 0; i < 4; i++)
      p.add(
        "pine",
        9.02,
        1.62 + i * 0.92,
        -8.34,
        3.2 - i * 0.57,
        2.52,
        3.2 - i * 0.57,
        i % 2 ? "#30594c" : "#25473e",
      );
    for (let i = 0; i < 8; i++) {
      const r = 1.44 - i * 0.125,
        a = i * 2.35;
      o(
        9.02 + r * Math.sin(a),
        1 + i * 0.48,
        -8.34 + r * Math.cos(a),
        0.2,
        0.2,
        0.2,
        i % 2 ? "#ab4641" : "#dca855",
      );
    }
    for (let i = 0; i < 38; i++) {
      const r = 1.66 - i * 0.033;
      p.add(
        "light",
        9.02 + r * Math.sin(i * 0.66),
        0.68 + i * 0.11,
        -8.34 + r * Math.cos(i * 0.66),
        0.105,
        0.105,
        0.105,
        "#ffe2a4",
      );
    }
    p.add("light", 9.02, 5.62, -8.34, 0.23, 0.23, 0.23, "#ffdc94");
  }
  if (theme.object === "palm") {
    c(9, 2, -7.8, 0.45, 4, 0.45, "#ad7146");
    for (let j = 0; j < 9; j++) {
      const angle = j * 0.7;
      p.add(
        "orb",
        9 + Math.sin(angle),
        4.1 + 0.23 * Math.cos(j * 3),
        -7.8 + Math.cos(angle),
        0.93,
        0.32,
        2.9,
        j % 2 ? "#3b9c7c" : "#78b876",
        0,
        0.28,
        angle,
      );
    }
    o(9.1, 3.8, -7.35, 0.66, 0.7, 0.64, "#865537");
  }
  if (theme.object === "shelves") {
    for (const x of [-9, 9]) {
      b(x, 2.8, -9.1, 3, 5.7, 0.85, "#633d32");
      for (let i = 0; i < 5; i++) {
        b(x, 0.5 + i, -8.54, 3, 0.13, 0.42, oak);
        for (let j = 0; j < 8; j++)
          b(
            x - 1.22 + j * 0.34,
            1 + i,
            -8.58,
            0.29,
            0.7 + (j % 3) * 0.07,
            0.42,
            ["#865049", "#558578", "#d2ad6a", "#516583"][(i + j) % 4],
          );
      }
    }
  }
  if (theme.object === "planet") {
    for (const x of [-9, 9]) {
      p.add("ring", x, 3.6, -9.55, 6.3, 6.3, 0.9, "#9de5ff");
      o(x, 3.6, -9.29, 3.3, 3.3, 0.86, "#38547b");
      for (let j = 0; j < 5; j++)
        p.add(
          "light",
          x - 1.2 + j * 0.6,
          3.6,
          -8.78,
          0.18,
          0.18,
          0.18,
          j % 2 ? "#9ae9f2" : "#cfbaff",
        );
    }
  }
  return p;
}
function Embers({ x, z }: { x: number; z: number }) {
  const fire = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (fire.current)
      fire.current.intensity = 11 + 1.5 * Math.sin(t * 5) + Math.sin(t * 9);
  });
  return (
    <pointLight
      ref={fire}
      position={[x, 1, z + 0.86]}
      color="#ff883b"
      distance={4}
    />
  );
}
export function Room() {
  const theme = useVisualTheme();
  const agents = useOffice((s) => s.team),
    winter = useOffice((s) => s.winter) && theme.object === "tree";
  const layout = studio(scene);
  const accent = layout?.items.find((o) => o.kind === "Accent");
  const edge = layout ? (layout.edge + 0.5) * tile : 13;
  const parts = useMemo(
    () =>
      styleRoom(
        layout
          ? furnish(layout, theme, winter)
          : interior(winter, agents, theme),
        theme,
        layout ? (layout.edge + 0.5) * tile : 13,
        !!layout,
      ),
    [winter, agents, theme, layout],
  );

  return (
    <>
      {theme.id === "cabin" && (!layout || accent) && (
        <Embers
          x={accent ? accent.x * tile : 9}
          z={accent ? accent.z * tile : -7.5}
        />
      )}
      {theme.id === "garden" && (
        <>
          <mesh position={[0, 7.53, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[2 * edge, 20]} />
            <meshStandardMaterial
              transparent
              depthWrite={false}
              opacity={0.08}
              color="#aaffee"
            />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * edge, 5, 0]}
              rotation-y={(-s * Math.PI) / 2}
            >
              <planeGeometry args={[20, 5]} />
              <meshStandardMaterial
                transparent
                depthWrite={false}
                opacity={0.22}
                color="#acebef"
              />
            </mesh>
          ))}
        </>
      )}
      <Enclosure />
      <Windows winter={winter} />
      <Model parts={parts} />
      {winter && (
        <pointLight
          position={
            accent
              ? [accent.x * tile, 1.75, accent.z * tile]
              : [9.11, 1.75, -7.53]
          }
          color="#ffad45"
          intensity={40}
          distance={5}
        />
      )}
      {[-1, 1].map((s) => (
        <group key={s}>
          <pointLight
            position={[s * 11.86, 2.8, 3.7]}
            intensity={36}
            distance={7}
            color={theme.lamp}
          />
          <pointLight
            position={[s * 2.9, 5.1, -8.78]}
            intensity={15}
            distance={6}
            color={theme.id === "winter" ? "#ffd59b" : theme.light}
          />
        </group>
      ))}
      <WallPlan />
    </>
  );
}
