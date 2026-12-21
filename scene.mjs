import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 940 } });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator("canvas").first().waitFor();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  if (process.argv[2] === "2") {
    await click("Edit office");
    await click("Milo · 0");
    await p.getByLabel("Assigned agent").selectOption("0");
    await p.getByLabel("Layout name").fill("Evening team");
    await p.getByRole("button", { name: "Milo · -4", exact: true }).waitFor();
    await click("Duplicate");
    if (!(await p.getByRole("button", { name: "Save layout" }).isDisabled()))
      throw Error("Overlap accepted");
    await click("Undo");
    await click("Milo · -4");
    await p.waitForTimeout(1300);
    await p.screenshot({ path: "editor.png" });
    await click("Save layout");
    await p.locator(".editbar").waitFor({ state: "detached" });
    await p.reload();
    await p.locator("canvas").first().waitFor();
    await click("Edit office");
    await p.getByRole("button", { name: "Milo · -4", exact: true }).waitFor();
    if ((await p.getByLabel("Layout name").inputValue()) !== "Evening team")
      throw Error("Restore failed");
    await click("Cancel");
    console.log("Desk assignment, overlap, undo and layout reload passed");
  } else {
    await click("Zoom in");
    await click("Zoom out");
    await click("Reset");
    await p.waitForTimeout(2500);
    await p.screenshot({ path: "camera.png" });
    const box = await p.locator("section canvas").first().boundingBox();
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.315);
    await p.waitForTimeout(650);
    assert.equal(await p.locator("section canvas").count(), 1);
    await p.mouse.move(5, 10);
    console.log("Overhead hover passed");
    await p.getByRole("tab", { name: "Team" }).click();
    await p.locator(".team-card").filter({ hasText: "Milo" }).first().click();
    await p.locator(".agent-label").waitFor();
    assert.equal(await p.locator("section canvas").count(), 1);
  }
  if (errors.length) throw errors[0];
} finally {
  await browser.close();
}
