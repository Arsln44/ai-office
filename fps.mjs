import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1160, height: 780 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(60000);
  await p.addInitScript(() =>
    localStorage.setItem("visitor-v1", '{"first":false}'),
  );
  await p.goto(process.env.URL || "http://localhost:3000");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator("section canvas").first().waitFor();
  if (+process.argv[2] >= 4) {
    await p.locator(".starter").waitFor();
    await p.evaluate(async () => {
      localStorage.setItem(
        "office-fps",
        JSON.stringify({ fov: 55, bob: false }),
      );
      function put(db, store, k, v) {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open(db);
          req.onupgradeneeded = () => req.result.createObjectStore(store);
          req.onsuccess = () => {
            const tx = req.result.transaction(store, "readwrite");
            tx.objectStore(store).put(v, k);
            tx.oncomplete = () => {
              req.result.close();
              resolve();
            };
            tx.onerror = reject;
          };
          req.onerror = reject;
        });
      }
      const goal = "Review order flow",
        id = "camera-check";
      await put("ai-office-projects", "runs", id, {
        id,
        goal,
        time: Date.now(),
        history: [],
      });
      await put("keyval-store", "keyval", "office-recovery-v1", {
        goal,
        runId: id,
        running: true,
        tasks: [
          {
            id: 0,
            agent: 4,
            status: 1,
            role: "Reviewer",
            deps: [],
            task: goal,
            stage: "Review",
            output:
              "Checkout review\n\nCart totals match the selected items.\nConfirm pickup time before payment.\nKeep the receipt available offline.",
          },
        ],
      });
    });
    await p.reload();
    await p.locator("section canvas").first().waitFor();
    await p.waitForTimeout(1200);
  }
  await click("Explore office");
  await p.locator(".tour").waitFor();
  await p.locator(".fpsPause button").first().click();
  await p.waitForFunction(() => !!document.pointerLockElement);
  if (+process.argv[2] === 3)
    await p.locator("section canvas").first().dispatchEvent("pointermove", {
      movementX: 1257,
      movementY: -125,
      pointerType: "mouse",
    });
  if (+process.argv[2] >= 4) {
    await p.evaluate(async () => {
      const move = async (code, distance) => {
        const key = (kind) =>
          window.dispatchEvent(new KeyboardEvent(kind, { code }));
        const frame = () => new Promise((r) => requestAnimationFrame(r));
        let prev = await frame();
        key("keydown");
        while (distance > 0.08) {
          const now = await frame();
          distance -= Math.min((now - prev) / 1000, 0.12) * 1.55;
          prev = now;
        }
        key("keyup");
      };
      await move("KeyW", 2.17);
      await move("KeyA", 1.26);
      document.pointerLockElement.dispatchEvent(
        new PointerEvent("pointermove", { movementX: -1008, movementY: 27 }),
      );
    });
    await p.evaluate(async () => {
      for (let i = 0; i < 6; i++)
        await new Promise((r) => requestAnimationFrame(r));
    });
  }
  await p.waitForTimeout(1550);
  await p.screenshot({ path: "fps-" + process.argv[2] + ".png" });
  if (+process.argv[2] >= 4) {
    await p.locator(".interact").filter({ hasText: "Ekranı aç" }).waitFor();
    await p.keyboard.press("e");
    await p.waitForFunction(() => !document.pointerLockElement);
    await click("Close screen");
    await click("Devam et");
    await p.waitForFunction(() => !!document.pointerLockElement);
    console.log("Monitor interaction, release and resume passed");
  }
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.pointerLockElement);
  await click("Devam et");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await p.keyboard.press("Escape");
  await click("Keşif modundan çık");
  await p.locator(".tour").waitFor({ state: "detached" });
  await p.getByRole("tab", { name: "Settings" }).click();
  await p.getByText("Keşif · FPS").click();
  assert.equal(
    await p.getByLabel(/Görüş açısı/).inputValue(),
    +process.argv[2] >= 4 ? "55" : "75",
  );
  assert.equal(await p.getByText("First-person camera").count(), 0);
  if (+process.argv[2] === 5) {
    const box = await p.locator("section canvas").first().boundingBox();
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.315);
    await p
      .getByRole("button", { name: "View screen · Milo" })
      .waitFor({ timeout: 14000 });
    await p.mouse.move(5, 10);
    await p.locator(".screenPeek").waitFor({ state: "detached" });
    console.log("Overhead hover passed");
    await p.getByRole("tab", { name: "Team" }).click();
    await p.locator(".team-card").filter({ hasText: "Coco" }).first().click();
    await p.locator(".screenPeek").waitFor();
    await p.waitForFunction(
      () => !!document.querySelector(".screenPeek canvas")?.dataset.frame,
    );
    await p.screenshot({ path: "fps-bubble.png" });
    await click("View screen · Coco");
    await click("Close screen");
    await p.close();
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    mobile.on("pageerror", (e) => errors.push(e.message));
    await mobile.goto(process.env.URL || "http://localhost:3000");
    await mobile.locator("section canvas").first().waitFor();
    await mobile.getByRole("button", { name: "Explore office" }).tap();
    await mobile.locator(".stick").waitFor();
    assert.equal(
      await mobile.evaluate(() => !!document.pointerLockElement),
      false,
    );
    const cdp = await mobile.context().newCDPSession(mobile);
    const touch = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", { x: 74, y: 772, id: 1 });
    await touch("touchMove", { x: 74, y: 741, id: 1 });
    await mobile.waitForTimeout(650);
    await touch("touchEnd");
    await touch("touchStart", { x: 335, y: 340, id: 2 });
    await touch("touchMove", { x: 130, y: 340, id: 2 });
    await touch("touchEnd");
    await mobile.waitForTimeout(900);
    await mobile.screenshot({ path: "fps-mobile.png" });
    await mobile.getByRole("button", { name: "Çık", exact: true }).tap();
    await mobile.locator(".tour").waitFor({ state: "detached" });
    console.log("Bubble, output and mobile controls passed");
  }
  assert.deepEqual(errors, []);
  console.log("FPS checks passed");
} finally {
  await browser.close();
}
