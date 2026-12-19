import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of process.env.WEBKIT_HEADED
  ? [webkit]
  : [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium
      ? {
          executablePath: process.env.CHROME_PATH,
          args: ["--enable-unsafe-swiftshader"],
        }
      : { headless: !process.env.WEBKIT_HEADED },
  );
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 740 } });
    p.setDefaultTimeout(45000);
    p.on("pageerror", (e) => console.error(e.message));
    await p.addInitScript(() => {
      // Observe the camera uniform submitted to the real WebGL context.
      const proto = WebGL2RenderingContext.prototype,
        loc = proto.getUniformLocation,
        send = proto.uniformMatrix4fv;
      const cams = new WeakSet();
      proto.getUniformLocation = function (program, name) {
        const x = loc.call(this, program, name);
        if (x && name === "viewMatrix") cams.add(x);
        return x;
      };
      proto.uniformMatrix4fv = function (location, transpose, a) {
        if (cams.has(location))
          window.eye = [0, 4, 8].map(
            (i) => -a[i] * a[12] - a[i + 1] * a[13] - a[i + 2] * a[14],
          );
        return send.call(this, location, transpose, a);
      };
    });
    await p.goto(process.env.URL || "http://localhost:3000");
    const canvas = p.locator("section canvas").first();
    await canvas.waitFor();
    await p.waitForFunction(() => window.eye?.[1] > 10);
    console.log(engine.name(), "overhead");
    async function enter() {
      await p.evaluate(() => {
        const input = document.querySelector(".goal-form input");
        input.disabled = false;
        input.focus();
        document.querySelector('[aria-label="Explore office"]').click();
      });
      await p.waitForFunction(() => window.eye?.[1] < 3);
      console.log(
        "focus",
        await p.evaluate(() => document.activeElement.tagName),
      );
    }
    async function move(code) {
      const before = await p.evaluate(() => window.eye);
      await p.keyboard.down(code);
      await p.evaluate(async () => {
        for (let i = 0; i < 5; i++)
          await new Promise((r) => requestAnimationFrame(r));
      });
      await p.keyboard.up(code);
      const after = await p.evaluate(() => window.eye);
      console.log(engine.name(), code, before, after);
      return Math.abs(before[2] - after[2]) > 0.001;
    }
    await enter();
    const moved = await move("w");
    assert(moved);
    assert.equal(
      await p.evaluate(() => document.activeElement.tagName),
      "CANVAS",
    );
    await p.locator(".fpsPause button").first().click();
    await p.waitForFunction(
      () =>
        !!document.pointerLockElement || !!document.querySelector(".dragHint"),
    );
    console.log(
      "native lock",
      await p.evaluate(() => !!document.pointerLockElement),
    );
    assert(await move("ArrowUp"));
    async function pause() {
      await p.keyboard.press("Escape");
      await p.getByText("Devam et", { exact: true }).waitFor();
      await p.waitForFunction(() => !document.pointerLockElement);
    }
    await pause();
    await p.evaluate(() => {
      Element.prototype.requestPointerLock = function () {
        document.dispatchEvent(new Event("pointerlockerror"));
      };
    });
    await p.getByText("Devam et", { exact: true }).click();
    await p.locator(".dragHint").waitFor({ state: "attached" });
    assert(await move("s"));
    await pause();
    await p.evaluate(() => {
      Element.prototype.requestPointerLock = () =>
        Promise.reject(new Error("Denied"));
    });
    await p.getByText("Devam et", { exact: true }).click();
    await p.locator(".dragHint").waitFor({ state: "attached" });
    assert(await move("ArrowDown"));
    await pause();
    await p.getByText("Keşif modundan çık", { exact: true }).click();
    assert.equal(await p.locator(".tour").count(), 0);
    console.log(engine.name(), "passed");
  } finally {
    await browser.close();
  }
}
