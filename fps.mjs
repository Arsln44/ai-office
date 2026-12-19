import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1160, height: 780 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(60000);
  await p.addInitScript(() =>
    localStorage.setItem("visitor-v1", '{"first":false}'),
  );
  await p.goto(process.env.URL || "http://localhost:3000");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator("section canvas").first().waitFor();
  await click("Explore office");
  await p.locator(".tour").waitFor();
  await p.locator(".fpsPause button").first().click();
  await p.waitForFunction(() => !!document.pointerLockElement);
  if (+process.argv[2] === 3)
    await p
      .locator("section canvas")
      .first()
      .dispatchEvent("pointermove", {
        movementX: 1257,
        movementY: -125,
        pointerType: "mouse",
      });
  await p.waitForTimeout(1550);
  await p.screenshot({ path: "fps-" + process.argv[2] + ".png" });
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.pointerLockElement);
  await click("Devam et");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await p.keyboard.press("Escape");
  await click("Keşif modundan çık");
  await p.locator(".tour").waitFor({ state: "detached" });
  await p.getByRole("tab", { name: "Settings" }).click();
  await p.getByText("Keşif · FPS").click();
  assert.equal(await p.getByLabel(/Görüş açısı/).inputValue(), "75");
  assert.equal(await p.getByText("First-person camera").count(), 0);
  assert.deepEqual(errors, []);
  console.log("FPS checks passed");
} finally {
  await browser.close();
}
