import { desks, seats, solid, tile, type Cell } from "./routes";
import { table, offset, type Layout } from "./layoutData";
import type { Walker } from "./walk";
export const visitor = {
  x: 0,
  z: 2,
  yaw: 0,
  pitch: 0,
  active: false,
  walkers: [] as Walker[],
  stick: [0, 0] as Cell,
  watch: 0,
};
export type Target = {
  kind: "monitor" | "agent" | "preview" | "window" | "meeting" | "board";
  id?: number;
  r?: number;
  x: number;
  z: number;
  label: string;
};
export function destinations(
  layout: Layout | null,
  team: { name: string; id: number }[],
  meeting: boolean,
  preview: boolean,
) {
  const targets: Target[] = [];
  const wall = (k: string) => layout?.items.find((i) => i.kind === k);
  for (const a of team) {
    const desk = layout?.items.find((o) => o.slot === a.id);
    const [x, z] = desk
      ? offset(desk, 0, 1.62 / tile)
      : [desks[a.id][0], desks[a.id][1] + 1.62 / tile];
    targets.push({
      kind: "monitor",
      r: desk?.r,
      x,
      z,
      id: a.id,
      label: a.name + " · Ekranı aç",
    });
    const w = visitor.walkers.find((w) => w.id === a.id);
    if (w)
      targets.push({
        kind: "agent",
        id: a.id,
        x: w.x / tile,
        z: w.z / tile,
        label: a.name + " ile konuş",
      });
  }
  targets.push({
    kind: "board",
    x: wall("Board")?.x ?? 0,
    z: -6,
    label: "Planı görüntüle",
  });
  for (const x of layout
    ? layout.items.filter((i) => i.kind === "Window").map((i) => i.x)
    : [-5.25 / tile, 5.25 / tile])
    targets.push({ kind: "window", x, z: -6, label: "Dışarı bak" });
  if (preview)
    targets.push({
      kind: "preview",
      x: wall("Screen")?.x ?? 9 / tile,
      z: layout ? -6 : 5.5 / tile,
      label: "Önizlemeyi aç",
    });
  if (meeting) {
    const m = layout?.items.find(table),
      [x, z] = m ? offset(m, 3, 0) : [3, 4];
    targets.push({ kind: "meeting", x, z, label: "Toplantıya katıl" });
  }
  return targets;
}
export function nearest(targets: Target[], x: number, z: number, yaw: number) {
  let score = Infinity,
    pick: Target | undefined;
  for (const t of targets) {
    const dx = t.x - x,
      dz = t.z - z,
      d = Math.hypot(dx, dz);
    const n = d + 0.38 * (Math.sin(yaw) * dx + Math.cos(yaw) * dz);
    if (d < 1.85 && n < score) {
      pick = t;
      score = n;
    }
  }
  return pick;
}
export function clear(
  x: number,
  z: number,
  layout: Layout | null,
  hasPreview: boolean,
) {
  const left =
    layout?.edge ??
    (desks.length && visitor.walkers.some((w) => w.id === 10 || w.id === 11)
      ? 16
      : visitor.walkers.some((w) => w.id === 6 || w.id === 7)
        ? 12
        : 7);
  const right =
    layout?.edge ??
    (visitor.walkers.some((w) => w.id >= 12)
      ? 16
      : visitor.walkers.some((w) => w.id === 8 || w.id === 9)
        ? 12
        : 7);
  if (x < -left || x > right || Math.abs(z) > 5.14) return false;
  const rub = (u: number, v: number, r = 0.82) =>
    Math.abs(x - u) < r && Math.abs(z - v) < r;
  if (!layout) {
    if (
      rub(5.85, -5, 1.45) ||
      rub(-7, -4, 1.2) ||
      rub(7, 5) ||
      rub(-7, 5) ||
      rub(-7, 2.4) ||
      rub(7, 2.4) ||
      (hasPreview && Math.abs(z - 3.55) < 0.65 && Math.abs(x - 5.8) < 1.85)
    )
      return false;
  }
  for (let u = Math.floor(x); u <= Math.ceil(x); u++)
    for (let v = Math.floor(z); v <= Math.ceil(z); v++)
      if (rub(u, v) && solid([u, v])) return false;
  if (desks.some(([u, v]) => rub(u, v)) || seats.some(([u, v]) => rub(u, v)))
    return false;
  return !visitor.walkers.some(
    (w) =>
      Math.hypot(x - w.x / tile, z - w.z / tile) < 0.98 ||
      (w.next && rub(...w.next, 0.94)),
  );
}
export function step(
  dx: number,
  dz: number,
  layout: Layout | null,
  preview: boolean,
) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.15);
  for (let i = 0; i < n; i++) {
    if (clear(visitor.x + dx / n, visitor.z, layout, preview))
      visitor.x += dx / n;
    if (clear(visitor.x, visitor.z + dz / n, layout, preview))
      visitor.z += dz / n;
  }
}

type Actions = {
  leave: () => void;
  monitor: (id: number) => void;
  agent: (id: number) => void;
  meeting: () => void;
  board: () => void;
  preview: () => void;
};
export function interactWith(t: Target, actions: Actions) {
  if (t.kind === "window") {
    visitor.watch = performance.now() + 3800;
    visitor.yaw = 0;
    return;
  }
  actions.leave();
  if (t.kind === "agent" || t.kind === "monitor") {
    if (t.id !== undefined) actions[t.kind](t.id);
  } else actions[t.kind]();
}
