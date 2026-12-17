import { useMemo } from "react";
import { Model, Parts } from "./Shapes";
import { Windows } from "./Windows";
import { useOffice, team } from "./store";
import { useRun } from "./engine";
import { desks, seats, tile } from "./routes";
const white = "#efefeb",
  metal = "#444e59",
  oak = "#d6bea0",
  slate = "#71818a";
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
function interior(winter: boolean, agents: typeof team) {
  const p = new Parts(),
    { box: b, orb: o, tube: c } = p;
  p.add("plank", 0, -0.27, 0, 20.27, 0.46, 15.3, "#929ba3");
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 12; j++)
      p.add(
        "plank",
        (i - 7.5) * 1.25,
        -0.035,
        (j - 5.5) * 1.25,
        1.248,
        0.07,
        1.248,
        (i + j) % 2 ? "#c5c8ca" : "#c9cccd",
      );
  p.add("plank", 0, 3.8, -7.53, 20.2, 7.6, 0.38, white);
  b(0, 0.16, -7.25, 20, 0.31, 0.1, "#b4b7b7");
  for (const s of [-1, 1]) {
    p.add("plank", s * 10, 1.04, 0, 0.24, 2.1, 15.2, white);
    b(s * 9.84, 0.14, 0, 0.08, 0.25, 15, "#b4b7b7");
    p.add("plank", s * 4.55, 3.87, -7.29, 3.46, 6.48, 0.18, "#29333e");
    b(s * 4.55, 0.63, -7.12, 3.55, 0.12, 0.47, "#39424a");
    b(s * 4.55, 2.03, -7.1, 3.28, 0.065, 0.075, "#323d48");
  }
  // Recessed LED strips at the ceiling edge
  p.add("plank", 0, 7.59, -7.13, 20.2, 0.18, 0.96, "#c6cacf");
  p.add("plank", 0, 4.55, -7.23, 4.32, 2.45, 0.16, slate);
  p.add("plank", 0, 4.55, -7.12, 4.2, 2.32, 0.11, "#fafbf9");
  for (let i = 0; i < 4; i++) {
    b(
      -1.5 + i,
      5.34,
      -7.04,
      0.71,
      0.16,
      0.04,
      ["#aabaca", "#879fb5", "#cbbdb0", "#8aa99a"][i],
    );
    if (i < 3) b(-1 + i, 4.51, -7.04, 0.013, 1.97, 0.03, "#cdd4da");
  }
  c(0, 0.025, 0, 8.5, 0.04, 5.7, "#b5babe");
  c(0, 0.58, 0, 1.67, 1.06, 0.91, metal);
  c(0, 1.11, 0, 4.77, 0.17, 2.07, oak);
  c(0, 1.21, 0, 4.75, 0.055, 2.05, "#e7d6bf");
  b(0, 1.25, 0, 0.81, 0.03, 0.22, metal);
  function chair(x: number, z: number, angle: number) {
    c(x, 0.19, z, 0.96, 0.09, 0.96, metal);
    c(x, 0.41, z, 0.14, 0.48, 0.14, metal);
    p.add("box", x, 0.67, z, 1.17, 0.25, 1.02, slate, 0, 0, angle);
    p.add(
      "box",
      x - 0.52 * Math.sin(angle),
      1.13,
      z - 0.52 * Math.cos(angle),
      1.12,
      1.13,
      0.17,
      "#56646f",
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
  for (const [u, v] of seats) chair(u * tile, v * tile, Math.atan2(-u, -v));
  desks.forEach(([u, v], id) => {
    const x = u * tile,
      z = v * tile,
      a = agents.find((t) => t.id === id);
    chair(x, z, 0);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        b(x + s * 1.56, 0.55, z + 1.26 + d * 0.52, 0.105, 1.1, 0.105, metal);
    p.add("plank", x, 1.11, z + 1.26, 3.63, 0.15, 1.48, oak);
    p.add("plank", x, 1.19, z + 1.26, 3.62, 0.04, 1.47, white);
    if (!a) return;
    b(x, 1.24, z + 0.94, 1.08, 0.06, 0.33, slate);
    b(x, 1.25, z + 1.62, 0.66, 0.07, 0.39, metal);
    b(x, 1.43, z + 1.62, 0.13, 0.36, 0.12, metal);
    p.add("plank", x, 1.77, z + 1.62, 1.69, 0.94, 0.092, "#303941");
    b(x, 1.77, z + 1.68, 0.16, 0.09, 0.03, slate);
    c(x + 1.2, 1.38, z + 1.19, 0.31, 0.35, 0.31, slate);
    c(x + 1.2, 1.56, z + 1.19, 0.25, 0.01, 0.25, "#594333");
    if (id % 2) b(x - 1.22, 1.26, z + 1.35, 0.58, 0.09, 0.76, "#8c9d94");
  });
  plant(p, -8.3, -5.98);
  plant(p, -8.78, 2.56);
  plant(p, 8.78, 3.3);
  b(9, 0.72, 0, 1.46, 1.44, 3.3, white);
  b(9, 1.48, 0, 1.58, 0.13, 3.39, oak);
  b(9, 2.13, -0.5, 1.05, 1.17, 1.3, metal);
  b(8.45, 2.42, -0.5, 0.27, 0.15, 0.8, "#222831");
  for (let i = 0; i < 2; i++)
    c(8.76, 1.74, 0.58 + i * 0.44, 0.37, 0.37, 0.37, white);
  if (winter) {
    c(7.93, 0.45, -6.02, 1.25, 0.9, 1.25, oak);
    for (let i = 0; i < 4; i++)
      p.add(
        "pine",
        7.93,
        1.62 + i * 0.92,
        -6.02,
        3.2 - i * 0.57,
        2.52,
        3.2 - i * 0.57,
        i % 2 ? "#30594c" : "#25473e",
      );
    for (let i = 0; i < 8; i++) {
      const r = 1.44 - i * 0.125,
        a = i * 2.35;
      o(
        7.93 + r * Math.sin(a),
        1 + i * 0.48,
        -6.02 + r * Math.cos(a),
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
        7.93 + r * Math.sin(i * 0.66),
        0.68 + i * 0.11,
        -6.02 + r * Math.cos(i * 0.66),
        0.105,
        0.105,
        0.105,
        "#ffe2a4",
      );
    }
    p.add("light", 7.93, 5.62, -6.02, 0.23, 0.23, 0.23, "#ffdc94");
  }
  return p;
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
      {winter && (
        <pointLight
          position={[8.12, 1.55, -5.47]}
          color="#ffad45"
          intensity={19}
          distance={5}
        />
      )}
      {[-6, 0, 6].map((x) => (
        <mesh key={x} position={[x, 7.56, -6.62]}>
          <boxGeometry args={[4.62, 0.11, 0.16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      {tasks.slice(0, 20).map((t, i) => (
        <mesh
          key={i}
          position={[
            -1.5 + t.status,
            5.02 -
              (tasks.slice(0, i).filter((x) => x.status === t.status).length %
                5) *
                0.29,
            -7.03,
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
