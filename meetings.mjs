import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const scenario of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["plan", "reject", "limit"]) {
    const p = await browser.newPage({
      viewport:
        scenario === "plan"
          ? { width: 1440, height: 960 }
          : { width: 390, height: 844 },
    });
    p.setDefaultTimeout(75000);
    const errors = [],
      calls = [];
    let release;
    const speaking = new Promise((resolve) => {
      release = resolve;
    });
    let reviews = 0,
      interruption = false;
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript((mode) => {
      localStorage.setItem("ollama-connected", "true");
      localStorage.setItem("discover", "false");
      localStorage.setItem("deliver", "false");
      localStorage.setItem("auto", String(mode === "reject"));
      localStorage.setItem(
        "meeting-policy",
        JSON.stringify({
          plan: mode !== "reject",
          limit: mode === "limit" ? 1 : 8,
        }),
      );
    }, scenario);
    await p.route("**/api/chat", async (route) => {
      const { format, prompt, name } = route.request().postDataJSON();
      if (prompt.startsWith("MEETING")) {
        calls.push(format);
        if (format === "opinion" && scenario === "plan" && calls.length <= 3)
          await speaking;
        if (format === "synthesis" && prompt.includes("Keep data offline"))
          interruption = true;
      }
      const result = {
        message: {
          message: prompt.startsWith("Summarize")
            ? "Report complete"
            : "Offline access is required.",
        },
        plan: {
          tasks: [
            {
              stage: "Build",
              task: "Implement storage",
              role: "Researcher",
              deps: [],
            },
          ],
        },
        files: {
          message: "Implemented",
          files: [{ path: "store.js", content: "export const local = true" }],
        },
        review: {
          verdict: scenario === "reject" && reviews < 2 ? "fail" : "pass",
          reasons: ["Verify persistence"],
          corrections: [],
        },
        agenda: {
          question: "Where should we store project data?",
          context: "Offline access is required.",
          options: ["IndexedDB", "Cloud"],
          participants: [1, 2],
        },
        opinion: {
          position: name === "Milo" ? "Use IndexedDB" : "Keep storage local",
          reasoning: "Works offline",
          risks: "No sync",
          recommendation: "IndexedDB",
          evidence: "Research findings",
          pass: false,
        },
        synthesis: {
          summary: "Local data remains available offline.",
          conflict: "",
          responders: [],
          recommendation: "IndexedDB",
          options: ["IndexedDB", "Cloud"].map((title) => ({
            title,
            pros: title === "Cloud" ? "Sync" : "Offline",
            cons: title === "Cloud" ? "Network dependency" : "No sync",
            time: "1 day",
            cost: "Low",
            risk: "Low",
          })),
          changesScope: false,
          changesBudget: false,
          changesDelivery: false,
        },
        minutes: {
          digest: "Experts prefer local persistence.",
          actions: [
            { owner: 2, task: "Verify storage persistence", update: -1 },
          ],
          questions: [],
        },
      }[format];
      if (format === "review") reviews++;
      await route.fulfill({
        body:
          JSON.stringify({ text: JSON.stringify(result) }) +
          '\n{"input":30,"output":12,"done":true}\n',
      });
    });
    const click = (name, role = "button") =>
      p.getByRole(role, { name, exact: true }).click();
    try {
      await p.goto(process.env.URL || "http://localhost:3000");
      await p
        .getByLabel("Goal", { exact: true })
        .fill("Implement offline storage");
      await click("Start");
      if (scenario !== "reject") {
        await click("Start meeting");
        if (scenario === "plan") {
          await p.getByText("Expert views", { exact: false }).first().waitFor();
          await p.getByPlaceholder("Take the floor").fill("Keep data offline");
          await click("Send");
          release();
          await p
            .getByRole("button", { name: /IndexedDB/ })
            .first()
            .click();
          await p
            .locator('.council[data-seated="true"]')
            .waitFor({ timeout: 100000 });
          await p.waitForTimeout(1700);
          await p.screenshot({ path: "decision-meeting.png" });
        } else {
          await p.getByPlaceholder("Your decision").waitFor();
          assert.ok((await p.locator(".council").boundingBox()).height >= 840);
          await p.getByPlaceholder("Your decision").fill("IndexedDB");
          await p.getByPlaceholder("Rationale").fill("Offline access");
        }
        await click("Confirm decision");
        await p
          .locator(".talk")
          .getByText(/Expert review/)
          .first()
          .waitFor();
        await click("Approve and start");
      }
      await p
        .locator(".run-report article")
        .filter({ hasText: "Report complete" })
        .waitFor();
      if (scenario === "plan") assert.ok(interruption);
      if (scenario === "reject") {
        assert.ok(reviews >= 3);
        assert.equal(calls.filter((x) => x === "agenda").length, 1);
      }
      await p
        .locator(".run-column article")
        .filter({ hasText: "Verify storage persistence" })
        .waitFor();
      assert.ok(calls.length <= (scenario === "limit" ? 1 : 8));
      if (scenario === "limit") assert.deepEqual(calls, ["minutes"]);
      if (scenario === "plan")
        assert.equal(calls.filter((x) => x === "opinion").length, 3);
      await p.getByText("Minutes · meetings/1.md", { exact: true }).click();
      await click("View plan");
      await p.locator(".sheet.decision").filter({ hasText: "KARAR" }).waitFor();
      await click("Close plan");
      await click("Files", "tab");
      await click("Project files");
      await click("PROJECT.md");
      await p.locator("dialog pre").filter({ hasText: "K-001" }).waitFor();
      assert.match(
        await p.locator("dialog pre").first().innerText(),
        /IndexedDB/,
      );
      assert.deepEqual(errors, []);
      console.log(scenario, calls, "passed");
    } catch (e) {
      console.error(
        errors,
        calls,
        (await p.locator("body").innerText()).slice(-1100),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await browser.close();
}
