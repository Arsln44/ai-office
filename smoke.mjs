import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.env.URL || "http://localhost:3000";
const password = "browser-test-only";
const tab = (page, name) => page.getByRole("tab", { name, exact: true });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const card = (page, name) => page.getByRole("group", { name, exact: true });
const combo = (page, name) => page.getByRole("combobox", { name, exact: true });
const goal = (page) => page.getByRole("textbox", { name: "Goal", exact: true });
const ok = (route, text = "OK") =>
  route.fulfill({
    body: `${JSON.stringify({ text })}\n{"input":10,"output":2,"done":true}\n`,
  });

async function enterPassword(page, action, value = password) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Password", { exact: true }).fill(value);
  await button(dialog, action).click();
}

async function testSidebar() {
  const p = await browser.newPage({ viewport: { width: 1100, height: 740 } });
  await p.addInitScript(
    () => window === window.top && localStorage.setItem("auto", "true"),
  );
  p.setDefaultTimeout(45_000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.stack));
  let reviews = 0;
  let connectionAttempts = 0;
  const runRequests = [];
  let healthChecks = 0;
  await p.route("**/api/ollama", (route) =>
    ++healthChecks === 1
      ? route.fulfill({ json: { error: "ollama_offline" }, status: 503 })
      : route.fulfill({ status: 204 }),
  );
  await p.route("**/api/chat", (route) => {
    const data = route.request().postDataJSON();
    const { prompt, name } = data;
    if (prompt === "Reply OK") {
      if (name !== "Luna") return ok(route);
      if (++connectionAttempts === 1)
        return route.fulfill({ body: '{"error":"ollama_offline"}\n' });
      if (connectionAttempts === 2)
        return route.fulfill({ json: { error: "rate_limit" }, status: 429 });
      return route.fulfill({ body: '{"error":"rate_limit"}\n' });
    }
    runRequests.push(data);
    return ok(
      route,
      prompt.startsWith("RESEARCH")
        ? JSON.stringify({
            message:
              "Evidence sk-ant-fake123 AIzaFakeKey test-key-new Authorization: Bearer fakeSecret",
          })
        : prompt.startsWith("PLAN_JSON")
          ? JSON.stringify([{ task: "Draft", role: "Developer", deps: [] }])
          : prompt.startsWith("AUDIT_RESULT")
            ? reviews++
              ? "PASS"
              : "Please revise"
            : prompt.startsWith("Summarize")
              ? JSON.stringify({ message: "Report ready" })
              : "Drafted",
    );
  });
  await p.goto(url);
  await p.getByRole("heading", { name: "Getting started" }).waitFor();
  assert.equal(await goal(p).isDisabled(), true);
  await tab(p, "Run").focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(await tab(p, "Team").getAttribute("aria-selected"), "true");
  await p.keyboard.press("End");
  await p.getByRole("heading", { name: "AI connections" }).waitFor();
  assert.equal(await tab(p, "Settings").getAttribute("aria-selected"), "true");
  await p.getByText("Office settings", { exact: true }).click();
  await p.getByLabel("Winter scenery").uncheck();
  await p.reload();
  await p
    .getByRole("button", { name: "Not complete: Connect an AI", exact: true })
    .click();
  await p.getByText("Office settings", { exact: true }).click();
  assert.equal(await p.getByLabel("Winter scenery").isChecked(), false);
  await p.getByLabel("Winter scenery").check();
  await button(p, "Animation demo").waitFor();
  assert.equal(
    await card(p, "Ollama").locator('input[type="password"]').count(),
    0,
  );
  await button(card(p, "Ollama"), "Is Ollama running?").click();
  await card(p, "Ollama")
    .getByText("Connection error", { exact: true })
    .waitFor();
  await button(card(p, "Ollama"), "Is Ollama running?").click();
  await card(p, "Ollama")
    .getByText("Connection test passed.", { exact: true })
    .waitFor();

  await tab(p, "Team").click();
  await p.getByRole("button", { name: /Luna/ }).click();
  const test = button(p, "Test connection");
  await test.click();
  await p
    .getByText("Ollama is not running. Start it with `ollama serve`.", {
      exact: true,
    })
    .waitFor();
  await test.click();
  await tab(p, "Run").click();
  for (const seconds of [2, 4, 8]) {
    await p.getByText(`rate limited, retrying in ${seconds} s`).waitFor();
  }
  await p.getByText(/Luna · The provider is still rate limiting/).waitFor();
  await tab(p, "Team").click();
  await p
    .getByRole("tabpanel", { name: "Team" })
    .getByText(/The provider is still rate limiting requests/)
    .waitFor();
  assert.equal(connectionAttempts, 5);
  assert.deepEqual(await combo(p, "AI").locator("option").allTextContents(), [
    "Ollama",
  ]);
  const level = combo(p, "Model level");
  assert.equal(await level.inputValue(), "balanced");
  await level.selectOption("fast");
  await p
    .getByText("Small models may struggle with planning and reviews.")
    .waitFor();
  await p.getByText("Advanced", { exact: true }).click();
  const model = combo(p, "Model");
  assert.equal(await model.inputValue(), "llama3.2:3b");
  await model.selectOption({ label: "Custom…" });
  const custom = p.getByRole("textbox", { name: "Custom model ID" });
  await custom.fill("model with spaces");
  assert.equal(await test.isDisabled(), true);
  await custom.fill("my-library/custom-model:13b");
  await button(p, "Save").click();
  await p.getByText("Saved", { exact: true }).waitFor();
  await p.reload();
  await p.locator("canvas").waitFor();
  await tab(p, "Team").click();
  await p.getByRole("button", { name: /Luna/ }).click();
  await p.getByText("Advanced", { exact: true }).click();
  assert.equal(await custom.inputValue(), "my-library/custom-model:13b");
  await button(p, "Back to team").click();
  await button(p, "Add agent").click();
  await button(p, "Back to team").click();
  await p.getByRole("button", { name: /New agent/ }).waitFor();

  await tab(p, "Settings").click();
  const openai = card(p, "OpenAI");
  await button(openai, "Connect").click();
  await openai.getByLabel("API key", { exact: true }).fill("test-key-new");
  await button(openai, "Save").click();
  await p.getByRole("heading", { name: "Set a password" }).waitFor();
  await enterPassword(p, "Set a password");
  await openai.getByText("Connected", { exact: true }).waitFor();
  assert(!(await openai.innerText()).includes("test-key-new"));
  await tab(p, "Team").click();
  await p
    .locator("summary")
    .getByText("Apply to the whole team", { exact: true })
    .click();
  await combo(p, "AI").selectOption("OpenAI");
  await combo(p, "Model level").selectOption("powerful");
  await button(p, "Apply to the whole team").click();
  await p.getByText("Updated all agents.", { exact: true }).waitFor();
  await tab(p, "Settings").click();
  await p.getByText("Run settings", { exact: true }).click();
  await p.getByLabel("Quality level").selectOption("2");
  await button(p, "Lock saved keys").click();
  await openai.getByText("Saved · Locked", { exact: true }).waitFor();
  await tab(p, "Files").click();
  await button(p, "Project files").click();
  await p
    .getByText("Start a run to create a workspace.", { exact: true })
    .waitFor();
  await button(p, "Close files").click();
  await goal(p).fill("Write a note");
  await button(p, "Start").click();
  await enterPassword(p, "Unlock");
  await p
    .getByText("Report ready", { exact: true })
    .waitFor({ timeout: 60000 });
  assert.equal(await tab(p, "Run").getAttribute("aria-selected"), "true");
  assert.equal(reviews, 3);
  assert.equal(runRequests.length, 8);
  assert(
    runRequests.every(
      (data) =>
        data.provider === "OpenAI" &&
        data.model === "gpt-6.3-astra" &&
        data.key === "test-key-new",
    ),
  );
  await p.getByRole("heading", { name: /^Done/ }).waitFor();
  assert.match(
    await p.getByRole("tabpanel", { name: "Run" }).innerText(),
    /96 tokens/,
  );
  async function diagnostic() {
    const waiting = p.waitForEvent("download");
    await button(p, "Tanılama dosyası indir").click();
    const file = await waiting;
    const text = await (await file.createReadStream()).toArray();
    const raw = Buffer.concat(text).toString();
    for (const secret of [
      password,
      "test-key-new",
      "sk-ant-fake123",
      "AIzaFakeKey",
      "fakeSecret",
      "Authorization:",
    ])
      assert(!raw.includes(secret), secret);
    return JSON.parse(raw);
  }
  const report = await diagnostic();
  assert.equal(report.stats.totalCalls, runRequests.length);
  assert.equal(report.stats.totalTokens, 96);
  assert.equal(report.stats.byPurpose.review, 3);
  assert.equal(report.reviews.length, 3);
  assert.equal(report.calls[0].user, runRequests[0].prompt);
  assert.equal(report.calls[0].system, runRequests[0].system);
  assert.match(report.calls[0].response, /Evidence .*masked/);
  assert.equal(report.tasks[0].statusName, "Done");
  assert(report.stats.retries > 0);
  assert.equal(report.goal, "Write a note");
  assert.equal(report.settings.checkpoints.auto, true);
  await p.reload();
  await tab(p, "Files").click();
  await button(p, "Project files").click();
  assert.deepEqual(await diagnostic(), report);
  console.log("Diagnostic calls, masking, usage and saved export passed");
  assert.deepEqual(errors, []);
  await p.close();
}

await (async () => {
  try {
    await testSidebar();
    console.log(
      "Tabs, checklist, model picker, shared setup, retries and complete run passed",
    );
    await testMigration();
    console.log(
      "Encrypted credential migration, reload and key removal passed",
    );
  } finally {
    await browser.close();
  }
})();

async function testMigration() {
  const p = await browser.newPage();
  p.setDefaultTimeout(45_000);
  const received = [];
  await p.route("**/api/chat", async (route) => {
    received.push(route.request().postDataJSON());
    await ok(route);
  });
  await p.goto(url);
  await p.evaluate(async (password) => {
    const enc = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const raw = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const derived = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
      raw,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"],
    );
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      derived,
      enc.encode(
        JSON.stringify({
          "first-OpenAI": "old-openai",
          "first-Gemini": "legacy-gemini",
          "second-OpenAI": "chosen-openai",
          "second-Gemini": "legacy-gemini",
          "removed-OpenAI": "",
        }),
      ),
    );
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("keyval-store");
      request.onupgradeneeded = () =>
        request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("keyval", "readwrite");
      const store = tx.objectStore("keyval");
      store.put({ iv, data, salt }, "vault");
      store.put(
        [
          {
            uid: "first",
            id: 0,
            name: "First agent",
            provider: "OpenAI",
            model: "existing-custom-model",
            role: "Orchestrator",
            system: "Keep my instructions",
            web: true,
            color: "#89929c",
          },
          {
            uid: "second",
            id: 1,
            name: "Second agent",
            provider: "OpenAI",
            model: "gpt-6-luna",
            role: "Developer",
            system: "",
            web: false,
            color: "#465c77",
          },
        ],
        "team",
      );
      store.put(
        [{ date: "Saved date", report: "An existing report", results: [] }],
        "history",
      );
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, password);
  await p.reload();
  await tab(p, "Settings").click();
  await p.getByText(/Unlock to move your saved agent keys/).waitFor();
  await button(p, "Unlock").click();
  await enterPassword(p, "Unlock", "wrong password");
  await p.getByText(/The password is incorrect/).waitFor();
  await enterPassword(p, "Unlock");
  await p.getByText(/More than one key was saved for OpenAI\./).waitFor();
  await button(p, "Dismiss").click();
  await card(p, "Gemini").getByText("Connected", { exact: true }).waitFor();
  await p.getByText("Local history · 1", { exact: true }).click();
  await p.getByText("Saved date", { exact: true }).click();
  await p.getByText("An existing report", { exact: true }).waitFor();

  await p.reload();
  await p.locator("canvas").waitFor();
  await tab(p, "Team").click();
  await p.getByRole("button", { name: /First agent/ }).click();
  await p.getByText("existing-custom-model", { exact: true }).waitFor();
  await button(p, "Test connection").click();
  await p.getByRole("heading", { name: "Unlock", exact: true }).waitFor();
  await button(p.getByRole("dialog"), "Cancel").click();
  assert.equal(received.length, 0);
  await button(p, "Test connection").click();
  await enterPassword(p, "Unlock");
  await p.getByText("OK", { exact: true }).waitFor();
  assert.equal(await p.getByText(/More than one key was saved/).count(), 0);
  await button(p, "Back to team").click();
  await p.getByRole("button", { name: /Second agent/ }).click();
  await button(p, "Test connection").click();
  await p.getByText("OK", { exact: true }).waitFor();
  assert.deepEqual(
    received.map((data) => data.key),
    ["chosen-openai", "chosen-openai"],
  );
  assert.match(received[0].system, /Keep my instructions/);
  assert.match(received[1].system, /Implement the requested changes/);
  await tab(p, "Settings").click();
  await button(p, "Lock saved keys").click();
  const openai = card(p, "OpenAI");
  await openai.getByText("Saved · Locked", { exact: true }).waitFor();
  await button(openai, "Remove").click();
  await enterPassword(p, "Unlock");
  await openai.getByText("Not connected", { exact: true }).waitFor();
  await p.reload();
  await tab(p, "Settings").click();
  await card(p, "OpenAI").getByText("Not connected", { exact: true }).waitFor();
  await card(p, "Gemini")
    .getByText("Saved · Locked", { exact: true })
    .waitFor();
  await p.close();
}
