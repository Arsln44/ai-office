// One tile leaves clearance for a chibi head and both arms.
export const tile = 1.55;
export type Cell = [number, number];
export const desks: Cell[] = [
  [-4, -3],
  [0, -3],
  [4, -3],
  [-4, 3],
  [0, 3],
  [4, 3],
];
export const seats: Cell[] = [
  [-2, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
  [2, 0],
];
export const stops: Record<string, Cell> = {
  Coffee: [5, 0],
  Window: [2, -4],
  Lounge: [-5, 0],
  Water: [-3, 0],
  Stretch: [2, 2],
};
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
export function solid([x, z]: Cell) {
  return (
    Math.abs(x) > 5 ||
    z < -4 ||
    z > 3 ||
    (!z && Math.abs(x) < 2) ||
    (x === -4 && z === 1) ||
    (Math.abs(x) >= 4 && z === -4) ||
    (Math.abs(x) === 5 && Math.abs(z) === 1) ||
    desks.some(([u, v]) => z === v + 1 && Math.abs(u - x) <= 1)
  );
}
export function route(
  start: Cell,
  end: Cell,
  occupied: Cell[],
  reserved: Cell[] = [],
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
        solid(c) ||
        (!same(c, end) && reserved.some((p) => same(p, c)))
      )
        continue;
      seen.add(String(c));
      queue.push([...path, c]);
    }
  }
  return [];
}
