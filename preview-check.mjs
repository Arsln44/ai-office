import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 900, height: 650 } });
  await p.addInitScript(() => {
    if (window === window.top) {
      localStorage.setItem("ollama-connected", "true");
      localStorage.setItem("auto", "true");
    }
  });
  let evidence = false,
    n = 0;
  p.setDefaultTimeout(90000);
  await p.route("**/api/chat", (route) => {
    const { format, prompt } = route.request().postDataJSON();
    if (
      format === "review" &&
      prompt.includes("UNTRUSTED_PREVIEW_ERRORS") &&
      prompt.includes("Render failed")
    )
      evidence = true;
    const reply = {
      message: { message: "Verified preview" },
      plan: { tasks: [{ task: "Web", role: "Developer", deps: [] }] },
      files: {
        message: "test",
        files: [
          {
            path: "index.html",
            content:
              '<link rel="stylesheet" href="theme.css"><h1>Menu</h1><script src="script.js"></script>',
          },
          {
            path: "script.js",
            content: n
              ? 'document.querySelector("h1").textContent="Menu ready"'
              : 'console.error("Render failed")',
          },
          { path: "theme.css", content: "h1{color:teal}" },
        ],
      },
      review: {
        verdict: format === "review" && n++ ? "pass" : "fail",
        reasons: [],
        corrections: ["fix"],
      },
    }[format];
    return route.fulfill({
      body:
        JSON.stringify({ text: JSON.stringify(reply) }) + '\n{"done":true}\n',
    });
  });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.getByLabel("Goal", { exact: true }).fill("Website");
  await p.getByRole("button", { name: "Start", exact: true }).click();
  await p.getByText("Verified preview", { exact: true }).first().waitFor();
  await p.frameLocator(".little iframe").getByText("Menu ready").waitFor();
  assert(evidence);
  await p.reload();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Watch demo");
  const requests = [];
  p.on("request", (r) => {
    if (r.url().endsWith("/api/chat")) requests.push(r.url());
  });
  await click("▶ Website");
  await p.getByLabel("Playback speed").selectOption("8");
  await p.getByText("Verified preview", { exact: true }).first().waitFor();
  await p.frameLocator(".little iframe").getByText("Menu ready").waitFor();
  await click("Exit replay");
  assert.deepEqual(requests, []);
  console.log("Saved run replayed after reload without model calls");

  console.log("HTML/CSS/JS errors reached Tester and revision refreshed");
} finally {
  await b.close();
}
