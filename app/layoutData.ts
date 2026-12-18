import { route, applyGrid, type Cell, same } from "./routes";
export const categories = {
  Work: ["Desk", "Chair", "Monitor"],
  Meeting: ["Table", "Oval"],
  Lounge: ["Sofa", "Armchair", "Coffee"],
  Decor: ["Plant", "Lamp", "Rug", "Painting"],
  Storage: ["Bookcase", "Cabinet"],
  Wall: ["Window", "Board", "Screen", "Shelf"],
};
export const catalog = Object.values(categories)
  .flat()
  .map((kind) => ({
    kind,
    pro: ["Oval", "Armchair", "Painting"].includes(kind),
  }));
export type Piece = {
  id: string;
  kind: string;
  x: number;
  z: number;
  r: number;
  slot?: number;
};
export type Layout = {
  version: 1;
  theme: string;
  name: string;
  edge: number;
  floor: string;
  wall: string;
  items: Piece[];
};
export const wallItem = (k: string) =>
  categories.Wall.includes(k) || k === "Painting";
export const table = (o: Piece) => o.kind === "Table" || o.kind === "Oval";
export const home = (o: Piece): Cell => [o.x, o.z];
export function offset(o: Piece, x: number, z: number): Cell {
  for (let n = 0; n < o.r; n++) [x, z] = [z, -x];
  return [o.x + x, o.z + z];
}
export function footprint(o: Piece) {
  const list: Cell[] = [];
  const w = table(o)
    ? 3
    : [
          "Desk",
          "Rug",
          "Bookcase",
          "Window",
          "Board",
          "Shelf",
          "Screen",
          "Painting",
        ].includes(o.kind)
      ? 1
      : 0;
  const depth = table(o) || ["Sofa", "Coffee", "Rug"].includes(o.kind) ? 1 : 0;
  for (let x = -w; x <= w; x++)
    for (let z = -depth; z <= (o.kind === "Desk" ? 1 : depth); z++)
      list.push(offset(o, x, z));
  return list;
}
export function preset(theme: string, index = 0, count = 6): Layout {
  const items: Piece[] = [];
  function add(kind: string, x: number, z: number, slot?: number) {
    items.push({ id: kind + items.length, kind, x, z, r: 0, slot });
  }
  const edge = Math.max(
    [8, 12, 16][index],
    count > 10 ? 16 : count > 6 ? 12 : 8,
  );
  const cols = [-4, 0, 4, -9, 9, -13, 13];
  for (let i = 0; i < Math.max(count, 6); i++) {
    const col = i < 6 ? i % 3 : Math.floor(i / 2);
    add("Desk", cols[col], (i < 6 ? i < 3 : i % 2 === 0) ? -4 : 0, i);
  }
  add(index === 1 ? "Oval" : "Table", 0, 4);
  add("Coffee", edge - 1, count > 6 ? 3 : 0);
  add("Sofa", 1 - edge, 0);
  add("Plant", 1 - edge, 4);
  add("Lamp", edge - 1, 5);
  add("Window", -4, -6);
  add("Window", 4, -6);
  add("Board", 0, -6);
  add("Screen", edge - 1, -6);
  add("Bookcase", 1 - edge, count > 6 ? 3 : -4);
  add("Accent", edge - 1, -4);
  return {
    version: 1,
    name: ["Classic", "Open office", "Studio"][index],
    theme,
    edge,
    items,
    wall: "",
    floor: "",
  };
}
export function analyze(l: Layout, agents: { id: number; name: string }[]) {
  const blocked = new Set<string>(),
    occupied = new Set<string>();
  const grid = { blocked, edge: l.edge };
  const homes: Cell[] = [],
    spots: Cell[] = [];
  let error = "",
    coffee: Cell | undefined,
    window: Cell | undefined;
  for (const o of l.items) {
    const wall = wallItem(o.kind);
    if (o.slot !== undefined) homes[o.slot] = home(o);
    if (o.kind === "Coffee") coffee = offset(o, -1, 0);
    if (o.kind === "Window") window = [o.x, -5];
    if (table(o))
      for (const [x, z] of [
        [-3, 0],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
        [3, 0],
      ])
        spots.push(offset(o, x, z));
    for (const c of footprint(o)) {
      const key = String(c);
      if (Math.abs(c[0]) > l.edge || (wall ? c[1] !== -6 : Math.abs(c[1]) > 5))
        error ||= o.kind + " outside the room";
      if (occupied.has(key))
        error ||= o.kind + " overlaps another item at " + key;
      occupied.add(key);
      if (!wall && o.kind !== "Rug" && !same(c, home(o)) && o.kind === "Desk")
        blocked.add(key);
      if (
        !wall &&
        !["Desk", "Rug"].includes(o.kind) &&
        (!table(o) ||
          ((o.r % 2 ? o.x === c[0] : o.z === c[1]) &&
            !spots.some((s) => same(c, s))))
      )
        blocked.add(key);
    }
  }
  if (
    spots.length !== 6 ||
    !coffee ||
    !window ||
    !l.items.some((o) => o.kind === "Board") ||
    !l.items.some((o) => o.kind === "Screen")
  )
    error ||= "Keep one meeting table, coffee, window, board and screen";
  if (agents.some((a) => !homes[a.id])) error ||= "Each agent needs a desk";
  const reserved = [...homes, ...spots];
  if (!error && coffee && window) {
    const goals: [string, Cell][] = [
      ["coffee", coffee],
      ["front aisle", [0, 2]],
      ["window", window],
      ...spots.slice(0, 5).map((c) => ["meeting", c] as [string, Cell]),
    ];
    for (const [id, start] of homes.entries())
      for (const [label, end] of goals) {
        if (
          !start ||
          (!same(start, end) && !route(start, end, [], reserved, grid).length)
        ) {
          error =
            (agents.find((a) => a.id === id)?.name ?? "Desk " + (id + 1)) +
            " cannot reach " +
            label +
            " (" +
            end +
            ")";
          break;
        }
      }
  }
  return { grid, homes, spots, error, coffee, window };
}
export function activate(l: Layout | null) {
  if (!l) return applyGrid();
  const { grid, homes, spots, coffee, window } = analyze(l, []);
  applyGrid(grid, homes, spots, coffee, window);
}
