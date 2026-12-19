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
const { preset, analyze } = require("./app/layoutData.ts");
for (const theme of require("./themes/catalog.json").map((t) => t.id))
  for (const size of [0, 1, 2])
    for (const n of [6, 10, 14]) {
      const l = preset(theme, size, n);
      const a = analyze(l, []);
      assert.equal(a.error, "", theme + size + n + ": " + a.error);
      l.items.push({ kind: "Plant", id: "test", x: 0, z: 2, r: 0 });
      assert.match(analyze(l, []).error, /front aisle/);
    }
console.log("Presets and route rejection passed");
const {
  visitor,
  clear,
  destinations,
  nearest,
  step,
} = require("./app/tour.ts");
const { activate } = require("./app/layoutData.ts");
const { Walker } = require("./app/walk.ts");
const { tile } = require("./app/routes.ts");
for (const layout of [
  null,
  preset("winter"),
  preset("space", 1),
  preset("beach", 2),
]) {
  activate(layout);
  visitor.walkers = [new Walker(1)];
  const list = destinations(layout, [{ id: 1, name: "Milo" }], true, true);
  for (const kind of [
    "monitor",
    "agent",
    "board",
    "window",
    "preview",
    "meeting",
  ]) {
    const dest = list.find((d) => d.kind === kind);
    let found = false;
    for (let x = -1.5; x <= 1.5; x += 0.25)
      for (let z = -1.5; z <= 1.5; z += 0.25) {
        const u = dest.x + x,
          w = dest.z + z;
        if (
          clear(u, w, layout, true) &&
          nearest(list, u, w, Math.atan2(x, z))?.kind === kind
        )
          found = true;
      }
    assert.ok(found, kind + " is not reachable");
  }
  assert.ok(
    !clear(0, -4, layout, true) &&
      !clear(0, -3, layout, true) &&
      !clear(0, 4, layout, true),
  );
  assert.ok(!clear(0, 6, layout, true));
  visitor.x = 0;
  visitor.z = 2;
  step(0, -15, layout, true);
  assert.ok(visitor.z > 1.8);
  visitor.walkers[0].cell = [2, 2];
  assert.ok(!clear(2, 2, layout, true));
  assert.ok(
    destinations(layout, [], false, false).every(
      (t) => !["preview", "meeting"].includes(t.kind),
    ),
  );
}
console.log("Collision, anti-tunnelling and all six proximity targets passed");
const { interactWith } = require("./app/tour.ts");
for (const kind of [
  "monitor",
  "agent",
  "board",
  "meeting",
  "preview",
  "window",
]) {
  const calls = [];
  interactWith(
    { kind, id: 2 },
    {
      leave: () => calls.push("exit"),
      monitor: () => calls.push("monitor"),
      agent: (id) => calls.push("agent" + id),
      meeting: () => calls.push("meeting"),
      board: () => calls.push("board"),
      preview: () => calls.push("preview"),
    },
  );
  assert.deepEqual(
    calls,
    kind === "window" ? [] : ["exit", kind === "agent" ? "agent2" : kind],
  );
  if (kind === "window") assert.ok(visitor.watch > performance.now());
}
console.log("Interaction dispatch passed");
const { screen, visible } = require("./app/screens.ts");
const active = { id: 1, agent: 2, task: "Ship", status: 1, output: "Notes" };
for (const [role, kind] of Object.entries({
  Developer: "Code",
  Frontend: "Code",
  Backend: "Code",
  Mobile: "Code",
  Researcher: "Sources",
  Tester: "Terminal",
  Writer: "Document",
  Marketing: "Document",
  Designer: "Wireframe",
  PM: "Plan",
  "Meeting assistant": "Minutes",
})) {
  const a = { role, id: 2, uid: "2" };
  assert.equal(screen(a, [active], [], true).kind, kind);
  assert.equal(screen(a, [], [], false).kind, "Idle");
  assert.equal(screen(a, [], [], false, "Offline").kind, "Attention");
}
for (const code of ["def", "def sum():\n  return 2"]) {
  const output = JSON.stringify({
    message: "test",
    files: [{ path: "demo.py", content: code }],
  }).slice(0, -4);
  assert.equal(
    screen({ role: "Developer", id: 2 }, [{ ...active, output }], [], true)
      .text,
    code,
  );
}
assert.equal(
  screen(
    { role: "Tester", id: 4 },
    [{ ...active, tester: 4, terminal: "Failed", status: 2 }],
    [],
    true,
  ).text,
  "Failed",
);
assert(!visible(1.1, 0, 0, 1, 2));
assert(!visible(0, 0, 1.1, 1, 2));
assert(!visible(0, 0, 0, 1, 1.2));
assert(visible(0, 0, 0, 1, 1.34));
console.log("Monitor content, streaming, frustum and refresh interval passed");
const { describe, progress } = require("./app/activity.ts");
const steps = ["Read", "Build"];
assert.deepEqual(
  progress('{"approach":["Read","Build"],"files":[{"throughStep":1},'),
  { approach: steps, completed: 1 },
);
assert.deepEqual(progress('{"approach":["Read"'), {});
const cast = [
  { id: 2, name: "Mochi" },
  { id: 3, name: "Poppy" },
];
const doing = { ...active, started: 60000, deps: [] },
  waiting = { agent: 3, id: 2, task: "Test", deps: [1], status: 0 };
const description = (id, list, approval = false) =>
  describe(id, list, cast, true, approval, "", 300000).text;
assert.match(description(2, [doing, waiting]), /4 dakika.*Poppy/);
assert.match(description(3, [doing, waiting]), /Mochi/);
assert.match(
  description(2, [{ ...doing, status: 2, reviewer: 3 }]),
  /Poppy.*inceleme/,
);
assert.match(
  description(2, [{ ...doing, status: 4, error: "Stopped" }]),
  /Stopped/,
);
assert.match(description(2, [{ ...doing, status: 3 }]), /bitirdim.*bekliyorum/);
assert.match(description(2, [], true), /Onayını/);
console.log(
  "Activity, handoff, waiting, review, error, idle and partial steps passed",
);
assert.equal(
  screen(
    { id: 1, role: "Researcher" },
    [],
    [],
    true,
    "",
    "Speak",
    "Recorded question",
  ).text,
  "Recorded question",
);
const { aim, limitPitch } = require("./app/aim.ts");
const { Vector3 } = require("three");
assert.equal(limitPitch(4), (85 * Math.PI) / 180);
assert.equal(limitPitch(-4), (-85 * Math.PI) / 180);
const gaze = [
  { kind: "monitor", x: 0, z: 1 },
  { kind: "agent", x: 0, z: 0 },
];
assert.equal(
  aim(gaze, new Vector3(0, 1.9, 3), new Vector3(0, 0, -1)).kind,
  "monitor",
);
assert.equal(
  aim(gaze, new Vector3(0, 1.9, 3), new Vector3(0, 0, 1)),
  undefined,
);
assert.equal(
  aim(gaze, new Vector3(0, 1.9, 3), new Vector3(0, 0.27, -1).normalize()).kind,
  "agent",
);
const { limits, enclose } = require("./app/shell.ts");
for (const theme of require("./themes/catalog.json")) {
  for (const index of [0, 1, 2]) {
    const l = preset(theme.id, index, 6);
    const { left, right } = limits(l.edge, 6);
    const walls = [];
    enclose(
      { box: (...row) => walls.push(row), orb() {}, tube() {}, add() {} },
      theme,
      left,
      right,
      theme.wall,
    );
    const [front, back, roof] = walls;
    assert(front[2] > 10 && back[2] < -10 && roof[1] > 7.6);
    assert(roof[3] > left + right && roof[5] > 20);
    for (const sign of [-1, 1]) {
      assert(
        walls.some(
          ([x, , z, , h, d]) =>
            sign * x > left && z === 0 && d >= 20 && h > 7.6,
        ),
      );
      assert(!clear(sign * (l.edge + 0.5), 0, l, false));
      assert(!clear(0, sign * 6, l, false));
    }
  }
}
console.log(
  "Room closure and perimeter collisions passed for all 30 theme/size combinations",
);
const { monitor, displayWidth } = require("./app/displayGeometry.ts");
const up = new Vector3(0, 1, 0);
for (const r of [0, 1, 2, 3]) {
  const angle = (r * Math.PI) / 2;
  const face = new Vector3(0, 0, monitor.front).applyAxisAngle(up, angle);
  const normal = new Vector3(0, 0, 1).applyAxisAngle(up, angle + monitor.turn);
  assert(normal.dot(face) < 0);
  const d = destinations(
    { items: [{ kind: "Desk", slot: 0, r, x: 0, z: 0 }] },
    [{ id: 0, name: "Test" }],
    false,
    false,
  ).find((t) => t.kind === "monitor");
  const housing = new Vector3(d.x * tile, 0, d.z * tile);
  assert(Math.abs(housing.distanceTo(face) - 0.054) < 1e-6);
  assert(normal.dot(housing.clone().sub(face)) < 0);
  assert.equal(
    aim([d], new Vector3(0, monitor.height, 0), normal.clone().negate()),
    d,
  );
}
assert(displayWidth(1, false, false) > displayWidth(7, false, false));
assert(displayWidth(1, true, false) < displayWidth(1, false, false));
console.log("Four monitor rotations, front and back, and resolution passed");
