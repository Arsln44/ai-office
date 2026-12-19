import { readFileSync } from "node:fs";
import sharp from "sharp";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const phase = Number(process.argv[2] || 0);
try {
  const p = await b.newPage({
    locale: phase === 3 ? "tr-TR" : "en-US",
    viewport: { width: 1400, height: 940 },
  });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
  const shot = async (name) => {
    await p.waitForTimeout(1200);
    await p.screenshot({ path: name + ".png" });
  };
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator(".starter").waitFor();
  if (phase === 3) {
    let calls = 0;
    await p.route("**/api/chat", (route) => {
      calls++;
      return route.fulfill({
        body: '{"text":"Context received"}\n{"input":9,"output":2,"done":true}\n',
      });
    });
    await tab("Team");
    await p.locator(".team-card").filter({ hasText: "Milo" }).first().click();
    await click("Ne yapıyorsun?");
    await p
      .locator(".activity-card")
      .getByText(/Sıradaki görevimi/)
      .waitFor();
    await shot("agent-activity");
    await click("Detaylı sor");
    await p.getByLabel("Follow-up").fill("Neyi bekliyorsun?");
    await p.getByText(/Tahmini maliyet/).waitFor();
    assert.equal(calls, 0);
    await click("Onayla ve gönder");
    await p.getByText("Context received").waitFor();
    assert.equal(calls, 1);
  }
  if (phase === 1) {
    await tab("Settings");
    await p.getByText("Office settings", { exact: true }).click();
    const themes = JSON.parse(readFileSync("themes/catalog.json"));
    assert.equal(themes.length, 10);
    const canvas = p.locator("section canvas").first();
    await canvas.waitFor();
    for (const t of themes) {
      await p.getByLabel("Office theme").selectOption(t.id);
      await p.waitForTimeout(850);
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
          ),
      );
      const image = await canvas.screenshot({ timeout: 40000 });
      await sharp(image)
        .resize(480)
        .webp()
        .toFile("public/offices/" + t.id + ".webp");
      console.log(t.title);
    }
    await click("Ofis seç");
    await button("Choose Zen studio").hover();
    await shot("office-gallery");
    await click("Choose Zen studio");
    await click("Open layout editor");
    await click("Milo · 0");
    await p.getByLabel("Assigned agent").selectOption("0");
    for (const t of themes) {
      await click("Ofis seç");
      await click("Choose " + t.title);
      await button(t.special).waitFor();
      await button("Milo · -4").waitFor();
    }
    await shot("office-specials");
  }
  if (phase === 2 || phase === 4) {
    await p.locator("section canvas").first().waitFor();
    await p.waitForTimeout(1900);
    await shot("desk-monitors");
    const rect = await p.locator("section canvas").first().boundingBox();
    await p.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.315);
    await click("View screen · Milo");
    await button("Close screen").waitFor({ timeout: 15000 });
    await click("Close screen");
    await click("Watch demo");
    await p.locator(".reel button").first().click();
    await p.waitForTimeout(3400);
    await shot(phase === 4 ? "replay-display" : "monitor-replay");
  }
  if (!phase) {
    assert.equal(await p.locator(".starter svg").count(), 3);
    await shot("quick-start");
    await click("Browse templates");
    assert.ok((await p.locator("dialog[open] .art svg").count()) >= 8);
    await shot("template-icons");
  }
  assert.deepEqual(errors, []);
  console.log("Office life stage passed", phase);
} finally {
  await b.close();
}
