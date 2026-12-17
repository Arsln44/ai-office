import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { Model, Parts } from "./Shapes";
import { Windows } from "./Windows";
import { useOffice, team } from "./store";
import { useRun } from "./engine";
import { desks, seats, tile } from "./routes";
const cream = "#ffe3b7",
  oak = "#bc744c",
  walnut = "#64394a",
  pink = "#e78378",
  ink = "#34314c",
  mint = "#67b599",
  gold = "#ffc052";
function plant(p: Parts, x: number, y: number, z: number, k: number) {
  p.tube(x, y + 0.35 * k, z, 0.81 * k, 0.7 * k, 0.81 * k, cream);
  for (let i = -2; i <= 2; i++)
    p.add(
      "orb",
      x + i * 0.17 * k,
      y + (1.22 - 0.09 * Math.abs(i)) * k,
      z + (i % 2) * 0.18 * k,
      0.36 * k,
      1.24 * k,
      0.4 * k,
      i % 2 ? "#36846a" : "#7eba71",
      -i * 0.45,
    );
}
function interior(winter: boolean, agents: typeof team) {
  const p = new Parts(),
    { box: b, orb: o, tube: c } = p;
  b(0, -0.41, 0, 20.3, 0.73, 15.4, walnut);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 5; j++) {
      const l = Math.max(-10, -10 + 5 * j - (i % 3) * 1.6),
        r = Math.min(10, -5 + 5 * j - (i % 3) * 1.6);
      if (r > l)
        p.add(
          "plank",
          (l + r) / 2,
          -0.07,
          i * 0.625 - 7.19,
          r - l - 0.015,
          0.15,
          0.616,
          ["#c98658", "#d89767", "#d48f62", "#d99464"][(i * 3 + j) % 4],
        );
    }
  for (let i = -10; i <= 10; i += 2.5) b(i, 3, -7.22, 0.15, 6, 0.3, walnut);
  for (const y of [0.14, 4.65, 6]) b(0, y, -7.21, 20.2, 0.18, 0.38, walnut);
  if (winter)
    for (let i = -9; i <= 9; i++) o(i, 0.3, -7.18, 1.7, 0.3, 0.47, "#e5efff");
  for (const s of [-1, 1]) {
    b(10 * s, 1.13, 0, 0.34, 2.36, 15.3, "#975755");
    b(10 * s, 2.34, 0, 0.45, 0.15, 15.3, cream);
    for (let i = 0; i < 15; i++) b(9.8 * s, 1, i - 7, 0.14, 2, 0.08, oak);
  }
  // woven oval with border and stitches
  c(0, 0.024, 0, 9.9, 0.032, 6.9, "#8b4446");
  c(0, 0.05, 0, 9.62, 0.03, 6.64, "#f2b980");
  c(0, 0.067, 0, 9.32, 0.026, 6.33, "#b95250");
  for (let i = 0; i < 54; i++) {
    const t = (i * Math.PI) / 27;
    p.add(
      "box",
      4.5 * Math.cos(t),
      0.09,
      3 * Math.sin(t),
      0.16,
      0.025,
      0.09,
      cream,
      0,
      0,
      -t,
    );
  }
  c(0, 0.58, 0, 2, 0.98, 1.35, walnut);
  c(0, 1.07, 0, 4.83, 0.27, 2.09, oak);
  c(0, 1.22, 0, 4.78, 0.08, 2.04, cream);
  plant(p, 0, 1.25, 0, 0.43);
  for (const s of [-1, 1]) {
    b(s * 1.3, 1.28, 0, 0.63, 0.05, 0.73, s < 0 ? mint : pink);
    b(s * 1.3, 1.32, 0, 0.52, 0.045, 0.62, "#fff4df");
  }
  function chair(x: number, z: number, color: string) {
    c(x, 0.18, z, 1.15, 0.12, 1.15, walnut);
    c(x, 0.4, z, 0.22, 0.48, 0.22, walnut);
    b(x, 0.61, z, 1.23, 0.29, 1.1, color);
  }
  for (const [u, v] of seats) chair(u * tile, v * tile, "#528e8e");
  desks.forEach(([u, v], id) => {
    const x = u * tile,
      z = v * tile,
      a = agents.find((t) => t.id === id),
      col = a?.color || "#b49785";
    chair(x, z, col);
    b(x, 0.95, z - 0.51, 1.23, 0.87, 0.23, col);
    for (const s of [-1, 1])
      b(x + s * 1.42, 0.55, z + 1.27, 0.23, 1.11, 1.23, walnut);
    b(x, 1.05, z + 1.26, 3.63, 0.24, 1.44, oak);
    b(x, 1.18, z + 1.26, 3.56, 0.06, 1.38, cream);
    if (!a) return;
    b(x, 1.24, z + 0.9, 1.16, 0.07, 0.39, ink);
    for (let i = 0; i < 8; i++)
      b(x - 0.45 + i * 0.13, 1.28, z + 0.9, 0.1, 0.03, 0.28, "#aeacbe");
    b(x, 1.32, z + 1.68, 0.31, 0.37, 0.21, ink);
    b(x, 1.69, z + 1.68, 1.51, 0.92, 0.16, ink);
    b(x, 1.69, z + 1.78, 1.4, 0.82, 0.07, "#585477");
    o(x, 1.69, z + 1.83, 0.22, 0.22, 0.05, col);
    c(x + 0.99, 1.39, z + 1, 0.34, 0.38, 0.34, col);
    c(x + 0.99, 1.59, z + 1, 0.27, 0.02, 0.27, walnut);
    p.add("ring", x + 1.17, 1.4, z + 1, 0.24, 0.28, 0.24, col);
    if (/Research|Review/i.test(a.role))
      for (let i = 0; i < 3; i++)
        b(
          x - 1.14,
          1.3 + i * 0.14,
          z + 1.29,
          0.83,
          0.14,
          0.58,
          [pink, mint, gold][i],
        );
    else if (/Developer/i.test(a.role)) {
      p.add("ring", x - 1.2, 1.59, z + 1.25, 0.61, 0.67, 0.35, ink);
      for (const s of [-1, 1])
        o(x - 1.2 + s * 0.29, 1.4, z + 1.25, 0.23, 0.39, 0.32, col);
    } else plant(p, x - 1.22, 1.22, z + 1.23, 0.48);
    if (id % 2 === 0) {
      b(x + 1.37, 1.52, z + 1.76, 0.52, 0.6, 0.1, walnut);
      b(x + 1.37, 1.52, z + 1.83, 0.4, 0.49, 0.03, col);
      o(x + 1.37, 1.57, z + 1.85, 0.21, 0.21, 0.04, cream);
    }
  });
  // Library and sofa
  b(-8.46, 1.77, -6.73, 2.95, 3.57, 0.88, walnut);
  for (let j = 0; j < 4; j++) {
    b(-8.46, j * 0.8 + 0.43, -6.23, 2.94, 0.13, 0.58, oak);
    for (let i = 0; i < 10; i++)
      b(
        -9.61 + i * 0.253,
        j * 0.8 + 0.77,
        -6.15,
        0.23,
        0.48 + (i % 3) * 0.065,
        0.38,
        [mint, pink, cream, "#7f76ad", gold][(i + j * 2) % 5],
      );
  }
  b(-8.45, 0.5, 0, 2.6, 0.8, 3.95, "#427274");
  b(-9.42, 1.24, 0, 0.67, 1.65, 4.1, mint);
  for (const s of [-1, 1]) {
    b(-8.19, 0.95, s * 1.7, 2.5, 1, 0.48, mint);
    p.add(
      "box",
      -8.82,
      1.32,
      s * 0.93,
      0.64,
      0.95,
      0.94,
      s > 0 ? pink : gold,
      -0.27,
    );
  }
  plant(p, -6.3, 0, 1.25, 0.89);
  b(9, 0.79, 0, 1.65, 1.57, 3.9, walnut);
  b(9, 1.58, 0, 1.84, 0.17, 4, cream);
  b(9, 2.26, -0.58, 1.2, 1.33, 1.38, ink);
  b(8.4, 2.29, -0.58, 0.15, 0.96, 1.14, oak);
  b(8.23, 2.55, -0.58, 0.41, 0.23, 0.7, ink);
  for (let i = 0; i < 3; i++)
    c(8.61, 1.85, 0.48 + 0.47 * i, 0.39, 0.39, 0.39, [cream, pink, mint][i]);
  // board on the short return wall above the coffee counter
  b(8.57, 1.06, -1.91, 2.82, 2.12, 0.14, walnut);
  b(8.57, 3.16, -1.86, 2.91, 2.23, 0.23, walnut);
  b(8.57, 3.16, -1.7, 2.72, 2.04, 0.12, cream);
  for (let i = 0; i < 4; i++)
    b(
      7.6 + i * 0.64,
      3.94,
      -1.6,
      0.53,
      0.16,
      0.04,
      [gold, mint, pink, "#8977c2"][i],
    );
  for (const x of [-9.15, 9.15]) {
    plant(p, x, 0, 5.57, 1.09);
    c(x, 0.14, 3.32, 0.85, 0.25, 0.85, walnut);
    c(x, 1.62, 3.32, 0.11, 3, 0.11, walnut);
    p.add("pine", x, 3.05, 3.32, 1.39, 1, 1.39, gold);
    p.add("light", x, 2.65, 3.32, 1.15, 0.4, 1.15, "#fff5a7");
  }
  for (const x of [-5, 0, 5]) {
    c(x, 5.48, -6.83, 0.045, 1.06, 0.045, walnut);
    p.add("light", x, 4.84, -6.83, 0.48, 0.57, 0.48, "#fff1b1");
  }
  if (winter) {
    for (let i = 0; i < 4; i++)
      p.add(
        "pine",
        8.27,
        1.48 + i * 0.91,
        -5.94,
        3.4 - i * 0.59,
        2.56,
        3.4 - i * 0.59,
        i % 2 ? "#327761" : "#20564e",
      );
    for (let i = 0; i < 26; i++) {
      const r = 1.51 - i * 0.042;
      o(
        8.27 + r * Math.sin(i * 2.4),
        0.56 + i * 0.16,
        -5.94 + r * Math.cos(i * 2.4),
        0.26,
        0.26,
        0.26,
        i % 2 ? pink : gold,
      );
    }
    for (let i = 0; i < 3; i++) {
      b(7.75 + i * 0.79, 0.42, -4.49, 0.73, 0.8, 0.72, [pink, gold, mint][i]);
      b(7.75 + i * 0.79, 0.43, -4.49, 0.14, 0.82, 0.74, cream);
      p.add(
        "box",
        8.27,
        5.48,
        -5.94,
        0.21,
        0.91,
        0.19,
        gold,
        (i * Math.PI) / 3,
      );
    }
  } else plant(p, 8.65, 0, -5.94, 1.7);
  return p;
}
function Fairy() {
  const ref = useRef<Group>(null);
  const lights = useMemo(() => {
    const p = new Parts();
    for (let i = 0; i < 52; i++) {
      const r = 1.77 - i * 0.024;
      p.add(
        "light",
        8.27 + r * Math.sin(i * 0.51),
        0.61 + i * 0.083,
        -5.94 + r * Math.cos(i * 0.51),
        0.14,
        0.14,
        0.14,
        "#fff6a0",
      );
    }
    return p;
  }, []);
  useFrame(({ clock }) => {
    const mesh = ref.current!.children[0] as import("three").Mesh<
      import("three").BufferGeometry,
      import("three").MeshBasicMaterial
    >;
    mesh.material.color.setScalar(
      0.74 + 0.26 * Math.sin(clock.elapsedTime * 2),
    );
  });
  return (
    <group ref={ref}>
      <Model parts={lights} />
    </group>
  );
}
export function Room() {
  const agents = useOffice((s) => s.team),
    winter = useOffice((s) => s.winter);
  const parts = useMemo(() => interior(winter, agents), [winter, agents]);
  const tasks = useRun((s) => s.tasks);
  return (
    <>
      <Windows winter={winter} />
      <Model parts={parts} />
      {winter && <Fairy />}
      {tasks.slice(0, 20).map((t, i) => (
        <mesh
          key={i}
          position={[
            7.6 + t.status * 0.64,
            3.55 -
              (tasks.slice(0, i).filter((x) => x.status === t.status).length %
                5) *
                0.29,
            -1.59,
          ]}
        >
          <boxGeometry args={[0.48, 0.23, 0.06]} />
          <meshBasicMaterial
            color={agents.find((x) => x.id === t.agent)?.color}
          />
        </mesh>
      ))}
    </>
  );
}
