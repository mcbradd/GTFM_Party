import assert from "node:assert/strict";
import { chromium } from "playwright";

// Exercise the published editor through its course input, pointer and copy button.
export async function checkEditor(cases) {
  const site = new URL(process.env.LIVE_URL ?? "https://mcbradd.github.io/GTFM_Party/");
  const build = await (await fetch(new URL("build.json?english=" + Date.now(), site))).json();
  assert.equal(build.sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", build.sha);
  site.hash = "race=4." + encodeURIComponent(JSON.stringify([0, null, [], false, 0]));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText(s) {
            window.lastCopy = s;
          },
        },
      });
    });
    await page.goto(site.href);
    await page.locator("#copyCourse").waitFor();
    for (let i = 0; i < cases.length; i += 25) {
      // A course link uses the standalone build clock. Start a fresh course
      // before expiry so slower renderers also exercise every entry.
      if (i && i % 300 === 0) {
        await page.reload();
        await page.locator("#copyCourse").waitFor();
      }
      const failures = await page.evaluate(
        async (batch) => {
          const input = document.querySelector('[aria-label="Course piece"]');
          const canvas = document.querySelector("#worldView");
          const rect = document.querySelector(".arena").getBoundingClientRect();
          const failures = [];
          for (const [phrase, expected] of batch) {
            input.value = phrase;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            for (const type of ["pointerdown", "pointerup"])
              canvas.dispatchEvent(
                new PointerEvent(type, {
                  pointerId: 1,
                  pointerType: "mouse",
                  isPrimary: true,
                  button: 0,
                  clientX: rect.left + rect.width * 0.5,
                  clientY: rect.top + rect.height * 0.4,
                  bubbles: true,
                }),
              );
            window.lastCopy = "";
            document.querySelector("#copyCourse").click();
            const rows = JSON.parse(decodeURIComponent(new URL(window.lastCopy).hash.slice(8)))[2];
            if (rows.length !== 1 || rows[0][0] !== expected)
              failures.push({ phrase, expected, rows });
            await new Promise(requestAnimationFrame);
            document.querySelector("#undo").click();
          }
          return failures;
        },
        cases.slice(i, i + 25),
      );
      assert.deepEqual(failures, []);
      assert.deepEqual(errors, []);
      if (i % 250 === 0) console.log("Editor", i, cases.length);
    }
    console.log(build.sha, "editor round trips passed", cases.length);
  } finally {
    await browser.close();
  }
}
