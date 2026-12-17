import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 740 } });
  let reviews = 0;
  await p.route("**/api/chat", (route) => {
    const { prompt } = route.request().postDataJSON();
    const text = prompt.startsWith("PLAN_JSON")
      ? JSON.stringify([{ task: "Draft", role: "Developer", deps: [] }])
      : prompt.startsWith("AUDIT_RESULT")
        ? reviews++
          ? "PASS"
          : "Please revise"
        : prompt.startsWith("Summarize")
          ? "Report ready"
          : "Drafted";
    return route.fulfill({
      body:
        JSON.stringify({ text }) +
        "\n" +
        JSON.stringify({ input: 10, output: 2, done: true }) +
        "\n",
    });
  });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.fill("form input", "Write a note");
  await p.click("form button");
  await p
    .getByText("Report ready", { exact: true })
    .waitFor({ timeout: 60000 });
  assert.equal(reviews, 3);
  assert.match(await p.locator("aside").innerText(), /84 tokens/);
  console.log("Plan, revision, both reviews, usage and report passed");
} finally {
  await browser.close();
}
