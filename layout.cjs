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
  for (const kind of ["agent", "board", "window", "preview", "meeting"]) {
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
console.log("Collision, anti-tunnelling and all five proximity targets passed");
const { interactWith } = require("./app/tour.ts");
for (const kind of ["agent", "board", "meeting", "preview", "window"]) {
  const calls = [];
  interactWith(
    { kind, id: 2 },
    {
      leave: () => calls.push("exit"),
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
