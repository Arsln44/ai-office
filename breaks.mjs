import { webkit } from "playwright";
import assert from "node:assert/strict";
const b = await webkit.launch();
try {
  const p = await b.newPage({
    locale: "tr-TR",
    viewport: { width: 1040, height: 740 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator("section canvas").first().waitFor();
  await p.waitForTimeout(1800);
  // Advance the idle clock, then step the animation at a fixed simulated interval.
  const result = await p.evaluate(async () => {
    const original = performance.now.bind(performance),
      random = Math.random;
    let now = original() + 92000;
    performance.now = () => now;
    Math.random = () => 0.9;
    const points = [];
    const zone = document.querySelector("section").getBoundingClientRect();
    let gaps = 0,
      seen = false,
      peaked = false;
    for (let i = 0; i < 185; i++) {
      now += 110;
      await new Promise((r) => requestAnimationFrame(r));
      const notes = document.querySelectorAll('.headNote[data-agent="Luna"]');
      if (notes.length > 1) throw Error("Duplicate bubble");
      const note = notes[0];
      if (
        note?.dataset.activity === "Coffee" &&
        note.dataset.leaving === "false"
      ) {
        const r = note.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (!note.querySelector('[aria-label="Kahve molası"]'))
          throw Error("Missing translated icon");
        if (r.right > zone.right || r.left < zone.left)
          throw Error("Outside scene");
        if (r.x > zone.left + zone.width * 0.78) peaked = true;
        seen = true;
        points.push([i, r.x, r.y]);
      } else if (seen && !peaked) gaps++;
    }
    Math.random = random;
    performance.now = original;
    return {
      first: points[0],
      last: points.at(-1),
      count: points.length,
      gaps,
      peaked,
      max: Math.max(...points.map((p) => p[1])),
      continuous: points.every(([n], i) => !i || points[i - 1][0] === n - 1),
    };
  });
  console.log(result, errors);
  assert(
    result.peaked && result.continuous && !result.gaps && result.count > 100,
  );
  assert(Math.abs(result.first[1] - result.last[1]) < 85);
  await p
    .locator('.headNote[data-agent="Luna"]')
    .waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
