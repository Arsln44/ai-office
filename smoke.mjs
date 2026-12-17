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
  await p
    .locator('[aria-live="polite"]')
    .filter({
      hasText: "The provider is still rate limiting",
    })
    .waitFor();
  assert.equal(connectionAttempts, 5);
  assert.match(
    await activity.innerText(),
    /Luna · The provider is still rate limiting/,
  );
  const provider = p.getByRole("combobox", { name: "Provider", exact: true });
  const model = p.getByRole("combobox", { name: "Model", exact: true });
  assert.equal(await model.inputValue(), "qwen2.5:7b");
  assert.equal(await model.locator("option").last().innerText(), "Custom…");
  await provider.selectOption("OpenAI");
  assert.equal(await model.inputValue(), "gpt-6-luna");
  assert.equal(await model.locator('option[value="qwen2.5:7b"]').count(), 0);
  await provider.selectOption("Ollama");
  await model.selectOption("llama3.2:3b");
  const small = p.getByText(
    "Small models may struggle with planning and reviews.",
  );
  await small.waitFor();
  await model.selectOption({ label: "Custom…" });
  const custom = p.getByRole("textbox", { name: "Custom model ID" });
  await custom.fill("model with spaces");
  assert.equal(await test.isDisabled(), true);
  await custom.fill("my-library/custom-model:2b-instruct");
  await small.waitFor();
  await custom.fill("my-library/custom-model:13b");
  await small.waitFor({ state: "hidden" });
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.getByText("Saved", { exact: true }).waitFor();
  await p.reload();
  await p.getByRole("button", { name: /Luna/ }).click();
  assert.equal(await model.inputValue(), "");
  assert.equal(await custom.inputValue(), "my-library/custom-model:13b");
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
