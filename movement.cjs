const ts = require("typescript"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
require.extensions[".ts"] = (m, path) =>
  m._compile(
    ts.transpile(fs.readFileSync(path, "utf8"), {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    }),
    path,
  );
const { advance, Walker } = require("./app/walk.ts");
const { solid, seats, desks, stops, route } = require("./app/routes.ts");
const all = desks.map((_, i) => new Walker(i)),
  ids = all.map((w) => w.id);
for (const desk of desks)
  for (const target of Object.values(stops))
    assert(
      route(desk, target, [], [...desks, ...seats]).length,
      desk + " -> " + target,
    );
let time = 0;
for (const phase of ["Plan", "", "Review", "", "Summary", ""]) {
  for (let frame = 0; frame < 300; frame++) {
    advance(
      all,
      1 / 30,
      (time += 1 / 30),
      Object.fromEntries(ids.map((i) => [i, "Typing"])),
      phase,
      ids,
    );
    const used = new Set();
    for (const w of all) {
      for (const cell of [w.cell, w.next].filter(Boolean)) {
        assert(!solid(cell) && !used.has(String(cell)));
        used.add(String(cell));
      }
    }
  }
  assert.deepEqual(
    all.map((w) => w.cell),
    phase ? seats : desks,
  );
}
console.log("Meeting and desk paths passed");
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let iter = 0; iter < 20; iter++) {
  let ws = ids.map((id) => new Walker(id));
  for (let f = 0; f < 560; f++) {
    const phase = f > 360 ? "Plan" : "";
    advance(ws, 1 / 20, 12 + f / 20, {}, phase, phase ? ids : []);
    const keys = ws
      .flatMap((w) => (w.next ? [w.cell, w.next] : [w.cell]))
      .map(String);
    assert.equal(new Set(keys).size, keys.length);
  }
  assert(ws.every((w) => w.arrived));
}
const { presentation, meeting, review } = require("./app/meetings.ts");
const events = presentation();
meeting("Plan", ids);
assert.deepEqual(events.step(0.1).ids, ids);
meeting("");
review(1, [1, 3]);
review(2, [2, 3]);
for (let i = 0; i < 75; i++) events.step(0.1);
assert.deepEqual(events.step(0.1).ids, [1, 3, 2]);
meeting("", [], true);
assert.deepEqual(events.step(0.1).ids, []);
events.unsubscribe();
console.log("Breaks, concurrent meetings and cancellation passed");

// Simulate a quarter hour without model activity. Count the trip home too.
const quiet = ids.map((id) => new Walker(id));
const lastBreak = new Map();
for (let frame = 0; frame < 9000; frame++) {
  const now = frame / 10;
  advance(quiet, 0.1, now, {}, "", []);
  const away = quiet.filter(
    (w) =>
      !w.arrived ||
      w.action ||
      w.cell[0] !== desks[w.id][0] ||
      w.cell[1] !== desks[w.id][1],
  );
  assert(away.length <= 1);
  for (const w of away) {
    if (w.action && lastBreak.get(w.id) !== w.until) {
      assert(w.until - (lastBreak.get(w.id) ?? -Infinity) >= 150);
      lastBreak.set(w.id, w.until);
    }
  }
}
assert.equal(lastBreak.size, desks.length);
console.log("Quiet office break frequency and exclusivity passed");
for (const id of ids) {
  const group = desks.map((_, i) => new Walker(i));
  for (let i = 0; i < 450; i++)
    advance(group, 1 / 30, i / 30, { [id]: "Speak" }, "", []);
  assert.deepEqual(group[id].cell, [0, 2]);
}
console.log("Every speaker can reach the front aisle");
const { indicator } = require("./app/indicator.ts");
const { strings } = require("./app/strings.ts");
assert.equal(strings.bubbles.tr.Coffee, "Kahve molası");
assert.equal(indicator(true, "Review", "Typing", "Coffee"), "Question");
assert.equal(indicator(false, "Review", "Typing", "Coffee"), "Review");
Math.random = () => 0.9;
for (const interrupted of [false, true]) {
  const w = new Walker(0);
  w.rest = 0;
  const phases = new Set();
  for (let n = 1; n <= 200; n++) {
    const state = interrupted && n >= 25 ? "Typing" : "Idle";
    advance([w], 0.1, n / 10, { 0: state }, "", []);
    const status = indicator(false, w.action, state, w.breakKind);
    const phase = w.action
      ? w.arrived
        ? "at coffee"
        : "outbound"
      : w.arrived
        ? "home"
        : "return";
    phases.add(phase);
    assert.equal(
      status,
      state === "Typing" ? "Typing" : phase === "home" ? "" : "Coffee",
      phase + " frame " + n,
    );
  }
  assert(phases.has("outbound") && phases.has("return") && phases.has("home"));
  assert.equal(phases.has("at coffee"), !interrupted);
}
console.log("Coffee round trip, interruptions and caption priority passed");
