import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 940 } });
  p.setDefaultTimeout(60000);
  p.on("pageerror", console.error);
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator("canvas").first().waitFor();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Zoom in");
  await click("Zoom out");
  await click("Reset");
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "camera.png" });
} finally {
  await browser.close();
}
