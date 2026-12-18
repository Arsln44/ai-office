import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const phase = Number(process.argv[2] || 0);
try {
  const p = await b.newPage({ viewport: { width: 1400, height: 940 } });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
  const shot = async (name) => {
    await p.waitForTimeout(1200);
    await p.screenshot({ path: name + ".png" });
  };
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator(".starter").waitFor();
  if (!phase) {
    assert.equal(await p.locator(".starter svg").count(), 3);
    await shot("quick-start");
    await click("Browse templates");
    assert.ok((await p.locator("dialog[open] .art svg").count()) >= 8);
    await shot("template-icons");
  }
  assert.deepEqual(errors, []);
  console.log("Office life stage passed", phase);
} finally {
  await b.close();
}
