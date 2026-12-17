import { chromium } from "playwright";
import assert from "node:assert/strict";
const stage = Number(process.argv[2] || 1);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport:
      stage === 6 ? { width: 390, height: 844 } : { width: 1400, height: 950 },
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(60000);
  const click = (name, role = "button") =>
    p.getByRole(role, { name, exact: true }).click();
  const shot = async (name) => {
    await p.waitForTimeout(1700);
    await p.screenshot({ path: name + ".png" });
  };
  if (stage === 2) {
    await p.addInitScript(() =>
      localStorage.setItem("ollama-connected", "true"),
    );
    await p.route("**/api/chat", (route) =>
      route.fulfill({
        body:
          JSON.stringify({ text: JSON.stringify({ role: "Researcher" }) }) +
          '\n{"done":true}\n',
      }),
    );
  }
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator("canvas").first().waitFor();
  if (stage === 1) {
    await click("Team", "tab");
    await p.getByText("Agent store", { exact: false }).first().click();
    await p.getByPlaceholder("Search specialists").fill("Kai");
    await click("Add Kai");
    await p.getByPlaceholder("Search specialists").fill("");
    await click("Software");
    await shot("store");
    await click("Add Yuki");
    await click("Close");
    await p.reload();
    await click("Team", "tab");
    await p.getByRole("button", { name: /Yuki/ }).first().click();
    await p.getByLabel("Additional instructions").waitFor();
  }
  if (stage === 2) {
    await click("Browse templates");
    await shot("templates");
    await click("Start Mobile app prototype");
    await p.getByText("What is the project or brand?").waitFor();
    await click("Stop");
    await click("Team", "tab");
    await p.getByRole("button", { name: /Niko/ }).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Product stage passed", stage);
} finally {
  await browser.close();
}
