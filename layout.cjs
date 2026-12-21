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
const { Vector3 } = require("three");
const { monitor, displayWidth } = require("./app/displayGeometry.ts");
const up = new Vector3(0, 1, 0);
for (const r of [0, 1, 2, 3]) {
  const angle = (r * Math.PI) / 2;
  const face = new Vector3(0, 0, monitor.front).applyAxisAngle(up, angle);
  const normal = new Vector3(0, 0, 1).applyAxisAngle(up, angle + monitor.turn);
  assert(normal.dot(face) < 0);
}
assert(displayWidth(1, false) > displayWidth(7, false));
assert(displayWidth(1, true) < displayWidth(1, false));
console.log("Four monitor rotations, facing the desk, and resolution passed");
