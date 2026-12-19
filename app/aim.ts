import { Box3, Ray, Vector3 } from "three";
import type { Target } from "./tour";
import { tile } from "./routes";

export const limitPitch = (pitch: number) =>
  Math.min((85 * Math.PI) / 180, Math.max((-85 * Math.PI) / 180, pitch));
const volumes = {
  agent: [1.46, 1.14, 2.42, 1.02],
  monitor: [1.77, 1.69, 0.94, 0.11],
  board: [4.55, 4.32, 2.45, 0.23],
  window: [3.87, 3.22, 6.22, 0.21],
  preview: [2, 4.55, 2.97, 0.19],
  meeting: [0.8, 1.45, 1.6, 1.45],
};
// Interaction volumes follow the same local axes as the desk and wall meshes.
export function aim(targets: Target[], origin: Vector3, direction: Vector3) {
  const ray = new Ray(origin, direction),
    box = new Box3(),
    hit = new Vector3();
  let best = 5.4,
    choice: Target | undefined;
  for (const t of targets) {
    const wall = t.z === -6;
    const [base, width, height, depth] = volumes[t.kind];
    const y = wall && t.kind === "preview" ? 4 : base;
    const side = (t.r ?? 0) % 2;
    const x = t.x * tile,
      z = wall
        ? t.kind === "window"
          ? -9.68
          : t.kind === "preview"
            ? -9.42
            : -9.6
        : t.z * tile;
    const dx = (side ? depth : width) / 2,
      dz = (side ? width : depth) / 2;
    box.min.set(x - dx, y - height / 2, z - dz);
    box.max.set(x + dx, y + height / 2, z + dz);
    if (ray.intersectBox(box, hit)) {
      const d = hit.distanceTo(origin);
      if (d < best) {
        best = d;
        choice = t;
      }
    }
  }
  return choice;
}
