import { chromium } from "playwright";
import assert from "node:assert/strict";
const stage = Number(process.argv[2] || 1);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport:
      stage === 6 ? { width: 390, height: 844 } : { width: 1400, height: 950 },
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(60000);
  const click = (name, role = "button") =>
    p.getByRole(role, { name, exact: true }).click();
  const shot = async (name) => {
    await p.waitForTimeout(1700);
    await p.screenshot({ path: name + ".png" });
  };
  if (stage === 2) {
    await p.addInitScript(() =>
      localStorage.setItem("ollama-connected", "true"),
    );
    await p.route("**/api/chat", (route) =>
      route.fulfill({
        body:
          JSON.stringify({ text: JSON.stringify({ role: "Researcher" }) }) +
          '\n{"done":true}\n',
      }),
    );
  }
  if (stage === 3) {
    await p.addInitScript(() => {
      if (window === window.top) {
        localStorage.setItem("ollama-connected", "true");
        localStorage.setItem("auto", "true");
      }
    });

    await p.route("**/api/chat", (route) => {
      const { format, prompt } = route.request().postDataJSON();
      const content =
        'import React from "react"; export default function App(){const [n,set]=React.useState(0);return <div style={{padding:26,background:"#f9eee0",height:"100vh",color:"#4b2d21",fontFamily:"sans-serif"}}><h2>Roast & Co.</h2><div style={{fontSize:92,textAlign:"center",padding:40}}>☕</div><h1>Oat latte</h1><p>Double espresso · steamed oat milk</p><button style={{background:"#325c4b",color:"white",border:0,padding:16,borderRadius:22,width:"100%"}} onClick={()=>set(n+1)}>Add to cart · {n}</button></div>}';

      const reply = {
        message: { message: "Ready" },
        plan: { tasks: [{ task: "Code", role: "Developer", deps: [] }] },
        files: { message: "Built", files: [{ path: "App.tsx", content }] },
        review: { verdict: "pass", reasons: [], corrections: [] },
      }[format];
      return route.fulfill({
        body:
          JSON.stringify({ text: JSON.stringify(reply) }) + '\n{"done":true}\n',
      });
    });
  }
  let calls = 0;
  if (stage === 4)
    await p.route("**/api/chat", (route) => {
      calls++;
      return route.abort();
    });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.locator("canvas").first().waitFor();
  if (stage === 1) {
    await click("Team", "tab");
    await p.getByText("Agent store", { exact: false }).first().click();
    await p.getByPlaceholder("Search specialists").fill("Kai");
    await click("Add Kai");
    await p.getByPlaceholder("Search specialists").fill("");
    await click("Software");
    await shot("store");
    await click("Add Yuki");
    await click("Close");
    await p.reload();
    await click("Team", "tab");
    await p.getByRole("button", { name: /Yuki/ }).first().click();
    await p.getByLabel("Additional instructions").waitFor();
  }
  if (stage === 2) {
    await click("Browse templates");
    await shot("templates");
    await click("Start Mobile app prototype");
    await p.getByText("What is the project or brand?").waitFor();
    await click("Stop");
    await click("Team", "tab");
    await p.getByRole("button", { name: /Niko/ }).waitFor();
  }
  if (stage === 3) {
    await p
      .getByLabel("Goal", { exact: true })
      .fill("Mobile coffee ordering prototype");
    await click("Start");
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p
      .getByText(/Live preview/)
      .first()
      .waitFor();
    if (
      (await p.locator(".live-open").count()) &&
      !(await p.getByRole("button", { name: "Open live preview" }).count())
    ) {
      await p.waitForTimeout(4000);
      if (
        !(await p.getByRole("button", { name: "Open live preview" }).count())
      ) {
        await p.locator(".live-open").click();
        console.log(await p.locator(".theatre").innerText());
      }
    }
    await click("Open live preview");
    const frame = p.frameLocator(".theatre iframe");
    await frame.getByText(/Add to cart/).click();
    await frame.getByText("Add to cart · 1").waitFor();
    const locked = await frame.locator("body").evaluate(async () => {
      try {
        void parent.localStorage;
        return false;
      } catch {}
      try {
        await fetch("https://example.invalid");
        return false;
      } catch {
        return true;
      }
    });
    assert(locked);
    await shot("preview");
    await click("Desktop");
    await click("Close preview");
  }
  if (stage === 4) {
    await click("Watch demo");
    await p.getByRole("button", { name: /Coffee ordering app/ }).click();
    await click("Pause replay");
    await shot("replay");
    await p.getByLabel("Playback speed").selectOption("8");
    await click("Resume replay");
    await p
      .getByText("Ready for review in index.html.", { exact: true })
      .first()
      .waitFor();
    await click("Exit replay");
    assert.equal(calls, 0);
  }
  if (stage === 5) {
    await click("Settings", "tab");
    await p.getByText("Office settings", { exact: true }).click();
    const theme = p.getByLabel("Office theme");
    assert.equal(await theme.inputValue(), "winter");
    for (const t of ["beach", "library", "space"]) {
      await theme.selectOption(t);
      await p.waitForTimeout(2400);
      await shot(t);
    }
    await click("Team", "tab");
    await p.getByRole("button", { name: /Milo/ }).click();
    await p.getByText("Appearance", { exact: true }).click();
    await p.getByLabel("Beanie", { exact: true }).selectOption("on");
    await p.getByLabel("Outfit", { exact: true }).selectOption("#629887");
    await p
      .getByText("Appearance", { exact: true })
      .evaluate((el) =>
        el
          .closest("aside")
          .scrollTo(
            0,
            el.getBoundingClientRect().top -
              el.closest("aside").getBoundingClientRect().top +
              el.closest("aside").scrollTop -
              100,
          ),
      );
    await shot("appearance");
    await click("Save");
    await p.getByText("Saved", { exact: true }).waitFor();
    await p.reload();
    await click("Settings", "tab");
    await p.getByText("Office settings", { exact: true }).click();
    assert.equal(await theme.inputValue(), "space");
    await click("Team", "tab");
    await p.getByRole("button", { name: /Milo/ }).click();
    await p.getByText("Appearance", { exact: true }).click();
    assert.equal(
      await p.getByLabel("Beanie", { exact: true }).inputValue(),
      "on",
    );
  }
  assert.deepEqual(errors, []);
  console.log("Product stage passed", stage);
} finally {
  await browser.close();
}
