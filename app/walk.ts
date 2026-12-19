import { breakNames, type BreakKind } from "./indicator";
import { visitor } from "./tour";
import { Cell, desks, route, same, seats, stops, tile } from "./routes";
import type { Phase } from "./meetings";
export class Walker {
  cell: Cell;
  next?: Cell;
  progress = 0;
  action = "";
  breakKind: BreakKind | "" = "";
  goal: Cell;
  until = 0;
  rest = 0;
  constructor(public id: number) {
    this.cell = this.goal = desks[id];
    this.rest = 60 + id * 24 + Math.random() * 30;
  }
  get x() {
    return (
      tile *
      (this.cell[0] +
        ((this.next || this.cell)[0] - this.cell[0]) * this.progress)
    );
  }
  get z() {
    return (
      tile *
      (this.cell[1] +
        ((this.next || this.cell)[1] - this.cell[1]) * this.progress)
    );
  }
  get arrived() {
    return !this.next && same(this.cell, this.goal);
  }
  go(goal: Cell, action: string) {
    this.goal = goal;
    this.action = action;
    if (action) this.breakKind = breakNames.find((k) => k === action) ?? "";
  }
}
export function advance(
  all: Walker[],
  dt: number,
  t: number,
  states: Record<number, string>,
  phase: Phase | "",
  ids: number[],
  assigned = false,
) {
  const reserved = [...desks, ...seats];
  for (const w of all) {
    const state = states[w.id] || "Idle";
    const home = desks[w.id];
    if (state !== "Idle") w.breakKind = "";
    if (state === "Speak") w.go([0, 2], "Speak");
    else if (ids.includes(w.id) && phase)
      w.go(
        seats[assigned ? ([0, 1, 3, 2, 4][ids.indexOf(w.id)] ?? w.id) : w.id],
        phase,
      );
    else if (state.startsWith("Walking:")) {
      const [x, z] = desks[Number(state.split(":")[1])];
      w.go([x + (x > 0 ? -1 : 1), z], "Handoff");
    } else if (
      state !== "Idle" ||
      ["Plan", "Summary", "Review", "Handoff", "Speak"].includes(w.action) ||
      t > w.until
    ) {
      w.go(home, "");
      // Include the walk back in the exclusive break slot.
      if (
        !ids.length &&
        state === "Idle" &&
        t > w.rest &&
        all.every((o) => o.arrived && !o.action && same(o.cell, desks[o.id]))
      ) {
        const choice = Math.random() < 0.5 ? "Window" : "Coffee";
        w.go(stops[choice], choice);
        w.until = t + 10;
        w.rest = t + 150 + Math.random() * 90;
      }
    }
  }
  for (const w of all) {
    if (w.next) {
      w.progress += Math.min(dt, 0.15) * 2.65;
      if (w.progress >= 1) {
        w.cell = w.next;
        w.next = undefined;
        w.progress = 0;
      }
    }
    if (!w.next && !same(w.cell, w.goal)) {
      const occupied = all
        .filter((o) => o !== w)
        .flatMap((o) => (o.next ? [o.cell, o.next] : [o.cell]));
      if (visitor.active)
        occupied.push([Math.round(visitor.x), Math.round(visitor.z)]);
      const clean = route(w.cell, w.goal, occupied, reserved);
      w.next = clean[0];
    }
    if (w.arrived && same(w.cell, desks[w.id]) && !w.action) w.breakKind = "";
  }
}
