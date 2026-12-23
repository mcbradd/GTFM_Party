import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 4195, strictPort: true } });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error.message));

  // Step the browser clock between key events so a slow machine cannot hold
  // a movement key past a platform. The game still runs every animation frame.
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.clock.pauseAt(new Date(now + 60000));
  const advance = (ms) => page.clock.runFor(ms);
  const keys = page.keyboard;
  const input = page.getByLabel("Your crossing");
  const goal = () => page.locator("#raceGoal").innerText();
  const proof = () => page.evaluate(() => localStorage.getItem("chibinauts.fieldbook.2.proof0.0"));
  const fieldbook = new URL("?library=fieldbook", site).href;
  const flagRun = page.locator(".commissions .sample").filter({ hasText: "Flag run" });

  await page.goto(fieldbook);
  await expect(page.getByText(/^0 of 48 current challenges delivered/)).toBeVisible();
  await page.route("**/assets/party-*.js", (route) => route.continue());
  const [bundle] = await Promise.all([
    page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url())),
    flagRun.getByRole("link", { name: "Attempt challenge" }).click(),
  ]);
  assert((await bundle.text()).includes(sha), "Loaded game differs from build.json");
  const opening = new URL(page.url());
  assert.equal(opening.search, "?studio&commission=0.0");
  assert.equal(decodeURIComponent(opening.hash), "#race=7.[6,null,[],false,0]");
  assert.equal(await proof(), null);
  await page.locator("#go").click();
  await input.waitFor();

  async function tap(key, ms = 60) {
    await keys.down(key);
    await advance(ms);
    await keys.up(key);
  }

  async function build(word, ms = 160) {
    await input.fill(word);
    await input.press("Enter");
    await advance(ms);
  }

  async function move(key, reached, step, limit) {
    await keys.down(key);
    for (let i = 0; i < limit; i++) {
      const hint = await goal();
      if (reached(hint)) {
        await keys.up(key);
        return;
      }
      await advance(step);
    }
    assert.fail("Missed " + key + " movement target at " + (await goal()));
  }

  // Cross both waterways. Keep the rocket in reserve until stopped at the mill.
  for (const item of ["fins", "boots", "rocket", "bicycle"]) await build("equip " + item, 260);
  await keys.press("Escape");
  await keys.down("d");
  let lastJump = -10;
  for (let i = 0; i < 320; i++) {
    const hint = await goal();
    if (/← \d+ · Mill/.test(hint) || Number(hint.match(/→ (\d+) · Mill/)?.[1]) < 30) break;
    if (/↑ Bank|↑ Leap|Jump left/.test(hint) && i - lastJump > 6) {
      await tap("w", 80);
      lastJump = i;
    }
    await advance(40);
  }
  await keys.up("d");
  await advance(200);
  assert.match(await goal(), /Made 4 · Used 3\/3.*Mill.*Launch/);
  await tap("w");
  await advance(1880);
  assert.match(await goal(), /Heights.*Need climbing gear/);

  // Carry a fan for the roof. Brake early on the first deck so the carpet
  // clears the right pier while its exit stays within reach of each deck.
  await build("equip fan");
  await keys.press("Escape");
  const pastMill = (hint) => Number(hint.match(/← (\d+) · Mill/)?.[1]);
  await move("d", (hint) => pastMill(hint) > 139, 10, 70);
  await advance(240);
  await build("magic carpet");
  await keys.press("Escape");
  for (let deck = 0; deck < 5; deck++) {
    assert.match(await goal(), /E Drive/);
    await tap("e");
    await advance(80);
    assert.match(await goal(), /Lift left 5\d\d.*E Exit/);
    await move("w", (hint) => Number(hint.match(/Lift left (\d+)/)?.[1]) < 232, 32, 80);
    await advance(140);
    await tap("e", 40);
    await advance(650);
  }

  await move("a", (hint) => pastMill(hint) < 67, 8, 100);
  await advance(270);
  assert.match(await goal(), /Mill.*Launch/);
  assert.equal(await proof(), null);
  await tap("w");
  await advance(1680);
  for (const ledge of ["Mill roof", "Sluice", "Wheel deck"]) {
    assert((await goal()).includes(ledge), await goal());
    await tap("w");
    await advance(780);
  }
  const result = await goal();
  const finish = result.match(/P1 · Made 6 · Used 3\/3.*You finished #1 (\d+\.\d{3})s/);
  assert(finish, result);
  await expect.poll(proof).not.toBeNull();
  const ticks = JSON.parse(await proof());
  assert.equal(ticks.length, 1);
  assert(Number.isSafeInteger(ticks[0]) && ticks[0] > 0);
  assert.equal((ticks[0] / 120).toFixed(3), finish[1]);

  async function delivered() {
    await expect(page.getByText(/^1 of 48 current challenges delivered/)).toBeVisible();
    await expect(flagRun.locator("strong")).toHaveText("Delivered · " + finish[1] + "s");
    assert.deepEqual(JSON.parse(await proof()), ticks);
  }
  await page.goto(fieldbook);
  await delivered();
  await page.reload();
  await delivered();
  assert.deepEqual(errors, []);
  console.log("H21", sha, result, ticks[0], "ticks persisted after reload");
} finally {
  await browser.close();
  await server?.close();
}
