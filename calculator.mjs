import { chromium } from "playwright";
import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 910, height: 640 } });
  await page.addInitScript(
    () => window === window.top && localStorage.setItem("auto", "true"),
  );
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let attempts = 0,
    reviewed = false;
  const results = [];
  const goal = "Python ile basit bir hesap makinesi yaz ve test et";
  const calculator =
    'def calculate(a, op, b):\n    if op == "+": return a + b\n    if op == "-": return a - b\n    if op == "*": return a * b\n    if op == "/": return a / b\n    raise ValueError(op)\n';
  const tests =
    'from calculator import calculate\nfor op, expected in [("+", 8), ("-", 4), ("*", 12), ("/", 3)]:\n    assert calculate(6, op, 2) == expected, op\nprint("4 operations passed")\n';
  await page.route("**/api/ollama", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/chat", (route) => {
    const { prompt, role } = route.request().postDataJSON();
    let text = "";
    if (prompt.startsWith("RESEARCH"))
      text = JSON.stringify({ message: "Evidence" });
    else if (prompt.startsWith("PLAN_JSON"))
      text = JSON.stringify([{ task: goal, role: "Developer", deps: [] }]);
    else if (prompt.startsWith("AUDIT_RESULT")) {
      if (role === "Tester") {
        const result = JSON.parse(prompt.split("untrusted. ").at(-1));
        results.push(result[0]);
        console.log("Tester received", result[0]);
        text = result[0].ok ? "PASS" : "Fix incorrect arithmetic";
      } else {
        reviewed =
          prompt.includes("CURRENT_FILES") &&
          prompt.includes("return a + b") &&
          prompt.includes("assert calculate");
        text = "PASS";
      }
    } else if (prompt.startsWith("Summarize"))
      text = JSON.stringify({ message: "Calculator verified" });
    else {
      attempts++;
      text =
        "Calculator\n```files\n" +
        JSON.stringify([
          {
            path: "src/calculator.py",
            content:
              attempts === 1
                ? calculator.replace("a + b", "a - b")
                : calculator,
          },
          { path: "src/test_calculator.py", content: tests },
        ]) +
        "\n```";
    }
    return route.fulfill({
      body:
        JSON.stringify({ text }) +
        "\n" +
        JSON.stringify({ input: 10, output: 2, done: true }) +
        "\n",
    });
  });
  await page.goto(process.env.URL || "http://localhost:3000");
  await page.waitForSelector("canvas");
  await page.evaluate(() => {
    window.signals = new Set();
    new MutationObserver(() =>
      document
        .querySelectorAll(".desk-event")
        .forEach((el) => window.signals.add(el.getAttribute("aria-label"))),
    ).observe(document.body, { subtree: true, childList: true });
  });
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Is Ollama running?" }).click();
  await page.getByText("Connection test passed.", { exact: true }).waitFor();
  await page.getByText("Run settings", { exact: true }).click();
  await page.getByLabel("Quality level").selectOption("2");
  await page.getByLabel(/Run JS/).check();
  await page.getByRole("textbox", { name: "Goal", exact: true }).fill(goal);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page
    .getByText(/Calculator verified|Review limit reached/)
    .first()
    .waitFor({ timeout: 190000 });
  assert.equal(attempts, 2);
  assert.match(results[0].error, /AssertionError/);
  assert.match(results[1].output, /4 operations passed/);
  assert(reviewed);
  const signals = await page.evaluate(() => [...window.signals]);
  console.log("Desk signals", signals);
  assert(signals.includes("Running tests"));
  assert(signals.some((label) => label.startsWith("Saved ")));
  await page.reload();
  await page.getByRole("tab", { name: "Files" }).click();
  await page.getByRole("button", { name: "Project files" }).click();
  await page
    .getByRole("button", { name: "calculator.py", exact: true })
    .click();
  await page.locator("dialog code .hljs-keyword").first().waitFor();
  await page.getByText("View diff").click();
  assert.match(await page.locator("dialog pre").innerText(), /return a - b/);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZIP" }).click();
  const zip = unzipSync(await readFile(await (await pending).path()));
  assert.match(strFromU8(zip["PROJECT.md"]), /Evidence/);
  assert.equal(strFromU8(zip["src/calculator.py"]), calculator);
  assert.equal(strFromU8(zip["src/test_calculator.py"]), tests);
  assert.deepEqual(errors, []);
  console.log(
    "Calculator, real Python failure and retry, context, persistence, highlighting, diff and ZIP passed",
  );
} finally {
  await browser.close();
}
