// One tile leaves clearance for a chibi head and both arms.
export const tile = 1.55;
export type Cell = [number, number];
export const desks: Cell[] = [
  [-4, -4],
  [0, -4],
  [4, -4],
  [-4, 0],
  [0, 0],
  [4, 0],
  [-10, -4],
  [-10, 0],
  [10, -4],
  [10, 0],
  [-14, -4],
  [-14, 0],
  [14, -4],
  [14, 0],
];
export const tableRow = 4;
export const seats: Cell[] = [
  [-3, 4],
  [-1, 3],
  [1, 3],
  [-1, 5],
  [1, 5],
  [3, 4],
  [-10, 3],
  [-12, 3],
  [10, 3],
  [12, 3],
  [-14, 3],
  [-13, 5],
  [14, 3],
  [13, 5],
];
export const stops: Record<string, Cell> = { Coffee: [6, 0], Window: [3, -5] };
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
export function solid([x, z]: Cell, grid = active) {
  if (grid)
    return (
      Math.abs(x) > grid.edge ||
      Math.abs(z) > 5 ||
      grid.blocked.has(String([x, z]))
    );
  return (
    Math.abs(x) > 15 ||
    (Math.abs(x) === 7 && (Math.abs(z) <= 1 || Math.abs(z) >= 3)) ||
    z < -5 ||
    z > 5 ||
    (z === tableRow &&
      (Math.abs(x) <= 2 || (Math.abs(x) >= 10 && Math.abs(x) <= 14))) ||
    (Math.abs(x) >= 5 && z === -5) ||
    (x === -6 && Math.abs(z) <= 1) ||
    (Math.abs(x) === 6 && z === 4) ||
    desks.some(([u, v]) => z === v + 1 && Math.abs(u - x) <= 1)
  );
}
export function route(
  start: Cell,
  end: Cell,
  occupied: Cell[],
  reserved: Cell[] = [],
  grid = active,
) {
  const queue: Cell[][] = [[start]],
    seen = new Set([String(start), ...occupied.map(String)]);
  for (const path of queue) {
    const [x, z] = path.at(-1)!;
    if (same([x, z], end)) return path.slice(1);
    const options: Cell[] = [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ];
    for (const c of options) {
      if (
        seen.has(String(c)) ||
        solid(c, grid) ||
        (!same(c, end) && reserved.some((p) => same(p, c)))
      )
        continue;
      seen.add(String(c));
      queue.push([...path, c]);
    }
  }
  return [];
}

export type Grid = { blocked: Set<string>; edge: number };
let active: Grid | undefined;
const original = desks.slice(),
  chairs = seats.slice(),
  breaks = { ...stops };
export function applyGrid(
  grid?: Grid,
  homes = original,
  spots = chairs,
  coffee = breaks.Coffee,
  window = breaks.Window,
) {
  active = grid;
  desks.splice(0, desks.length, ...homes);
  seats.splice(0, seats.length, ...spots);
  stops.Coffee = coffee;
  stops.Window = window;
}
