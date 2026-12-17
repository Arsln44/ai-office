import { Cell, desks, route, same, seats, stops, tile } from "./routes";
import type { Phase } from "./meetings";
export class Walker {
  cell: Cell;
  next?: Cell;
  progress = 0;
  action = "";
  goal: Cell;
  until = 0;
  rest = 0;
  constructor(public id: number) {
    this.cell = this.goal = desks[id];
    this.rest = 8 + id * 3;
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
  }
}
export function advance(
  all: Walker[],
  dt: number,
  t: number,
  states: Record<number, string>,
  phase: Phase | "",
  ids: number[],
) {
  const reserved = [...desks, ...seats];
  for (const w of all) {
    const state = states[w.id] || "Idle";
    const home = desks[w.id];
    if (ids.includes(w.id) && phase) w.go(seats[w.id], phase);
    else if (state.startsWith("Walking:")) {
      const [x, z] = desks[Number(state.split(":")[1])];
      w.go([x + (x > 0 ? -1 : 1), z], "Handoff");
    } else if (
      state !== "Idle" ||
      ["Plan", "Summary", "Review", "Handoff"].includes(w.action) ||
      t > w.until
    ) {
      w.go(home, "");
      if (!ids.length && state === "Idle" && w.arrived && t > w.rest) {
        const choice = [...Object.keys(stops), "Chat"][
          Math.floor(Math.random() * 6)
        ];
        const other = all.find(
          (o) =>
            o !== w &&
            o.arrived &&
            !o.action &&
            (!states[o.id] || states[o.id] === "Idle") &&
            !ids.includes(o.id),
        );
        if (choice === "Chat" && other) {
          const [x, z] = other.cell;
          w.go([x + (x > 0 ? -1 : 1), z], "Chat");
          other.go(other.cell, "Host");
          other.until = t + 10;
          other.rest = t + 24;
        } else if (
          stops[choice] &&
          !all.some((o) => same(o.goal, stops[choice]))
        )
          w.go(stops[choice], choice);
        w.until = t + 10;
        w.rest = t + 22 + Math.random() * 18;
      }
    }
  }
  for (const w of all) {
    if (w.next) {
      w.progress += Math.min(dt, 0.15) * 3.4;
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
      const clean = route(w.cell, w.goal, occupied, reserved);
      w.next = clean[0];
    }
  }
}
