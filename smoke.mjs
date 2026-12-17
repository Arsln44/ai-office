import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 740 } });
  let reviews = 0,
    connectionAttempts = 0;
  await p.route("**/api/chat", (route) => {
    const { prompt } = route.request().postDataJSON();
    if (prompt === "Reply OK") {
      if (++connectionAttempts === 1)
        return route.fulfill({ body: '{"error":"ollama_offline"}\n' });
      if (connectionAttempts === 2)
        return route.fulfill({ json: { error: "rate_limit" }, status: 429 });
      return route.fulfill({ body: '{"error":"rate_limit"}\n' });
    }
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.getByText("Office settings").click();
  await p.getByLabel("Winter scenery").uncheck();
  await p.reload();
  await p.getByText("Office settings").click();
  assert.equal(await p.getByLabel("Winter scenery").isChecked(), false);
  await p.getByLabel("Winter scenery").check();
  await p.getByText("🔒 Key vault").click();
  await p.locator("input[type=password]").first().fill("browser-test-only");
  await p.getByRole("button", { name: "Create / unlock" }).click();
  await p.getByRole("button", { name: "Lock vault" }).click();
  await p.getByText("🔒 Key vault").waitFor();
  await p.getByRole("button", { name: /Luna/ }).click();
  const test = p.getByRole("button", { name: "Test connection" });
  const activity = p.locator("aside details > article");
  await test.click();
  const offline = "Ollama is not running. Start it with `ollama serve`.";
  await p.getByText(offline, { exact: true }).waitFor();
  assert.match(await activity.innerText(), /Luna · Ollama is not running/);
  await p.clock.install();
  await test.click();
  for (const seconds of [2, 4, 8]) {
    await p.getByText(`rate limited, retrying in ${seconds} s`).waitFor();
    await p.clock.fastForward(seconds * 1000);
  }
  await p.locator('[aria-live="polite"]').filter({
    hasText: "The provider is still rate limiting",
  }).waitFor();
  assert.equal(connectionAttempts, 5);
  assert.match(
    await activity.innerText(),
    /Luna · The provider is still rate limiting/,
  );
  await p.getByText("Back to team", { exact: false }).click();
  await p.getByRole("button", { name: /Add agent/ }).click();
  await p.getByText("Back to team", { exact: false }).click();
  await p.getByRole("button", { name: /New agent/ }).waitFor();
  await p.fill("form input", "Write a note");
  await p.click("form button");
  await p
    .getByText("Report ready", { exact: true })
    .waitFor({ timeout: 60000 });
  assert.equal(reviews, 3);
  assert.deepEqual(errors, []);
  await p.getByText("Done", { exact: true }).waitFor();
  assert.match(await p.locator("aside").innerText(), /84 tokens/);
  console.log("Plan, revision, both reviews, usage and report passed");
} finally {
  await browser.close();
}
