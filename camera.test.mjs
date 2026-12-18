import assert from "node:assert/strict";
import { bounds, constrain } from "./app/framing.ts";
for (const [w, h] of [
  [390, 270],
  [1024, 700],
  [1920, 1080],
  [768, 1024],
])
  for (const side of [13.3, 20.2, 26.5]) {
    const b = bounds(w, h, -side, side);
    assert.ok(b.fit * side * 2 <= w + 0.001 && b.fit * b.span <= h + 0.001);
    for (const zoom of [0, 1, 2, 4, 100]) {
      const s = constrain(b, 1e5, -1e5, b.fit * zoom);
      assert.ok(s.zoom >= b.fit && s.zoom <= 9 * b.fit);
      assert.ok(s.x <= Math.max(0, side - w / (2 * s.zoom)) + 0.001);
      assert.ok(-s.y <= Math.max(0, (b.span - h / s.zoom) / 2) + 0.001);
    }
  }
console.log("Camera bounds passed");
