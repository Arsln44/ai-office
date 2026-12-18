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
for (const theme of ["winter", "space", "library", "beach"])
  for (const size of [0, 1, 2])
    for (const n of [6, 10, 14]) {
      const l = preset(theme, size, n);
      const a = analyze(l, []);
      assert.equal(a.error, "", theme + size + n + ": " + a.error);
      l.items.push({ kind: "Plant", id: "test", x: 0, z: 2, r: 0 });
      assert.match(analyze(l, []).error, /front aisle/);
    }
console.log("Presets and route rejection passed");
