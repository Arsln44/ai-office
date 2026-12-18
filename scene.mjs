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
  if (process.argv[2] === "3") {
    await click("Explore office");
    await p.locator(".leave").waitFor();
    await p.waitForTimeout(2600);
    await p.screenshot({ path: "explore.png" });
    await p.keyboard.down("Shift");
    await p.keyboard.down("w");
    await p
      .getByRole("button", { name: /Look outside/ })
      .waitFor({ timeout: 90000 });
    await p.keyboard.up("w");
    await p.keyboard.up("Shift");
    await p.keyboard.press("e");
    await p.waitForTimeout(750);
    await p.keyboard.press("Escape");
    await p.locator(".tour").waitFor({ state: "detached" });
    await p.getByRole("tab", { name: "Settings", exact: true }).click();
    await p.locator("summary").filter({ hasText: "Explore · Sen" }).click();
    await p.getByLabel("First-person camera").check();
    await click("Explore office");
    await p.locator(".leave").waitFor();
    await p.waitForTimeout(1600);
    await p.screenshot({ path: "first-person.png" });
    await click("Esc · Exit");
    await p.setViewportSize({ width: 390, height: 844 });
    await click("Explore office");
    await p.locator(".stick").waitFor();
    await p.screenshot({ path: "explore-mobile.png" });
    await click("Esc · Exit");
    console.log("Explore, first-person and mobile controls passed");
  } else if (process.argv[2] === "2") {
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
  }
  if (errors.length) throw errors[0];
} finally {
  await browser.close();
}
