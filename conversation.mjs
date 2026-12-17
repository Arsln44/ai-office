import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const board = existsSync("app/PlanView.tsx");
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1420, height: 980 } });
  p.setDefaultTimeout(200000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => localStorage.setItem("ollama-connected", "true"));
  let social = false,
    plans = 0,
    working = 0;
  await p.route("**/api/chat", async (route) => {
    const { prompt, format } = route.request().postDataJSON();
    const tasks = [
      {
        stage: "01 • Strateji",
        task: social ? "Hedef kitleyi belirle" : "Sipariş akışını belirle",
        role: "Researcher",
        deps: [],
      },
      {
        stage: "02 • Üretim",
        task: social ? "İçerik takvimini hazırla" : "Mobil menüyü oluştur",
        role: "Developer",
        deps: [0],
      },
      {
        stage: "03 • Kontrol",
        task: social ? "Yayın tarihlerini kontrol et" : "Sepeti test et",
        role: "Tester",
        deps: [1],
      },
    ];
    const questions = [
      {
        id: "platform",
        text: social
          ? "Hangi kanallara odaklanalım?"
          : "Kahve siparişi için hangi platformları hedefleyelim?",
        type: "multiple",
        options: social
          ? ["Instagram", "LinkedIn", "TikTok"]
          : ["iOS", "Android", "Web"],
        allowDecision: true,
      },
      {
        id: "design",
        text: "Nasıl bir görsel dil tercih edersin?",
        type: "single",
        options: ["Sade", "Renkli"],
        allowDecision: true,
      },
    ];
    if (format === "plan") plans++;
    if (format === "files") {
      working++;
      assert.match(prompt, /Sade/);
      if (social) {
        assert.match(prompt, /Instagram/);
        assert.doesNotMatch(prompt, /Android/);
      }
      await new Promise((r) => setTimeout(r, board ? 4500 : 300));
    }
    const reply = {
      speaker: { role: "Researcher" },
      questions: { questions },
      plan: { tasks },
      files: {
        message: "Hazır",
        files: [
          { path: social ? "takvim.md" : "menu.ts", content: "// Kahve" },
        ],
      },
      review: { verdict: "pass", reasons: ["Uygun"], corrections: [] },
      message: {
        message: prompt.startsWith("DECIDE")
          ? "Sade bir tasarım seçtim. Okunması kolay olur."
          : prompt.startsWith("BRIEF")
            ? "Sade bir tasarımla başlayacağız."
            : prompt.startsWith("RESEARCH")
              ? "Sabah saatlerinde hızlı erişim öncelikli."
              : prompt.startsWith("EXPLAIN")
                ? "Üç aşamada ilerleyeceğiz."
                : "Çalışma tamamlandı.",
      },
    }[format];
    return route.fulfill({
      body:
        JSON.stringify({ text: JSON.stringify(reply) }) +
        '\n{"input":10,"output":3,"done":true}\n',
    });
  });
  await p.goto(process.env.URL);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  if (board) {
    const canvas = p.locator("canvas").first();
    await canvas.waitFor();
    const box = await canvas.boundingBox();
    const position = {
      x: box.width / 2,
      y: box.height / 2 - 8.4 * Math.min(box.width / 27.6, box.height / 23.6),
    };
    await canvas.hover({ position });
    await p
      .getByText("View plan", { exact: true })
      .filter({ visible: true })
      .last()
      .waitFor({ timeout: 20000 });
    await canvas.click({ position });
    await p.locator(".case .empty").waitFor({ timeout: 35000 });
    await click("Close plan");
  }
  for (const goal of [
    "Kahve siparişi için bir mobil uygulama",
    "Bir kahve dükkanı için 1 aylık sosyal medya planı",
  ]) {
    social = goal.startsWith("Bir");
    await p.getByLabel("Goal", { exact: true }).fill(goal);
    await click("Start");
    await click(social ? "Instagram" : "iOS");
    if (!social) {
      await click("Android");
      await click("Minimize");
      await p
        .getByText(/Waiting for your reply/)
        .first()
        .click();
      await p.screenshot({ path: "dialogue.png" });
      await p.addStyleTag({
        content:
          "section > div:has(canvas){width:160px!important;height:120px!important}",
      });
    }
    await click("Continue");
    await click("You decide");
    await p
      .getByText(/Sade bir tasarım seçtim/)
      .first()
      .waitFor();
    await click("Continue");
    await click("Approve");
    if (!social) await click("Add tests");
    await click("Approve and start");
    if (board) {
      await click("View plan");
      await p.locator(".case .active-pin").first().waitFor();
      if (!social) {
        await p.waitForTimeout(1100);
        await p.screenshot({ path: "plan-board.png" });
      }
      await p.locator(".case .complete").nth(2).waitFor();
      if (!social) {
        await p.locator(".case .task").nth(1).click();
        await p
          .locator(".evidence")
          .getByText("menu.ts")
          .waitFor({ timeout: 10000 });
        await click("Close details");
        const download = p.waitForEvent("download", { timeout: 20000 });
        await click("Export PNG");
        assert.equal(await (await download).failure(), null);
        const file = await (await download).path();
        const bytes = await readFile(file);
        if (process.env.EXPORT_PATH)
          await (await download).saveAs(process.env.EXPORT_PATH);
        assert(
          await p.evaluate(
            async (url) => {
              const img = new Image();
              img.src = url;
              await img.decode();
              const canvas = document.createElement("canvas");
              canvas.width = canvas.height = 32;
              const ctx = canvas.getContext("2d");
              ctx.drawImage(img, 0, 0, 32, 32);
              return [0, 31].every((x) =>
                [0, 31].every(
                  (y) => ctx.getImageData(x, y, 1, 1).data[3] === 255,
                ),
              );
            },
            "data:image/png;base64," + bytes.toString("base64"),
          ),
          "PNG must fill all four corners",
        );
      }
      await click("Close plan");
    }
    await p.getByRole("dialog").getByText("Çalışma tamamlandı.").waitFor();
    await click("Done");
    console.log(goal, "OK");
  }
  assert.equal(plans, 3);
  assert.equal(working, 6);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
