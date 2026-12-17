import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1380, height: 920 } });
  p.setDefaultTimeout(90000);
  await p.addInitScript(() => {
    localStorage.setItem("ollama-connected", "true");
    localStorage.setItem("auto", "true");
  });
  let plan = 0,
    drafts = 0,
    fix = false,
    done = 0;
  await p.route("**/api/chat", (route) => {
    const { prompt, role } = route.request().postDataJSON();
    let text = JSON.stringify({ message: "Recovered", files: [] });
    if (prompt.startsWith("PLAN_JSON")) {
      if (!plan++) return route.fulfill({ status: 429 });
      text =
        plan === 2
          ? "{broken"
          : "```json\n" +
            JSON.stringify([
              { role: "dEVeloPr", task: "Draft code", deps: [] },
              { role: "tester", task: "Check integration", deps: [0] },
              { role: "RESEARCHER", task: "Independent research", deps: [] },
            ]) +
            "\n```";
    } else if (prompt.startsWith("AUDIT")) text = "PASS.";
    else if (prompt.includes("Task: Draft code") && !fix) {
      assert.equal(role, "Developer");
      drafts++;
      text = "{broken";
    } else if (prompt.includes("Task: Independent")) {
      if (!done++) return route.fulfill({ body: '{"text":"partial"}\n' });
      text = "Independent result";
    }
    return route.fulfill({
      body: JSON.stringify({ text }) + '\n{"input":1,"output":1,"done":true}\n',
    });
  });
  await p.goto(process.env.URL);
  await p
    .getByLabel("Goal", { exact: true })
    .fill("Create a research prototype");
  await p.getByRole("button", { name: "Start", exact: true }).click();
  const retry = p.getByRole("button", { name: "Retry", exact: true });
  await retry.waitFor();
  await p.getByText("Independent result", { exact: false }).first().waitFor();
  assert.equal(drafts, 3);
  assert.equal(done, 2);
  await retry.scrollIntoViewIfNeeded();
  await p.screenshot({ path: "recovery.png" });
  fix = true;
  await retry.click();
  await p
    .locator(".run-report article")
    .filter({ hasText: "Recovered" })
    .waitFor();
  assert.equal(done, 2);
  console.log("Recovery OK");
} finally {
  await b.close();
}
