import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4181, strictPort: true },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 625 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/peerjs/, () => {});
  await page.goto(site.href);
  const room = page.locator("#raceRoom");
  await room.waitFor();
  // Simulate queued clicks in the same turn. No connection leaves this page.
  await room.evaluate((el) => {
    el.querySelector("form button").click();
    el.querySelector("#soloRace").click();
  });
  assert.ok(await room.isVisible(), "Solo replaced an opening room");
  assert.ok(await room.locator("form").isHidden());
  for (const action of ["host", "join", "watch"]) {
    await page.goto(new URL(`?online&action=${action}&code=abcdEF`, site).href);
    await room.waitFor();
    assert.ok(await room.locator("form").isHidden(), action);
    assert.match(await room.innerText(), /Connecting/);
  }
  for (const code of ["", "0012"]) {
    await page.goto(new URL(`?online&action=watch&code=${code}`, site).href);
    await room.getByText(/Enter the six letters/).waitFor();
    await page.locator("#soloRace").click();
    assert.match(
      await page.locator("h1").textContent(),
      /P1$/,
      "Invalid Watch left Solo spectating",
    );
    await page.locator("#raceScores").waitFor();
  }
  for (const direct of [false, true]) {
    await page.goto(direct ? new URL("?online&action=demo", site).href : site.href);
    if (!direct) {
      const intro = await room.locator(".raceChoices").innerText();
      for (const word of ["different", "own", "25", "places", "time alone"])
        assert.ok(intro.includes(word), word);
      await page.locator("#demo").click();
    }
    const framed = page.locator("#standings article[data-camera]");
    await framed.nth(2).waitFor();
    assert.equal(await framed.count(), 3);
    for (const card of await framed.all()) {
      assert.match(await card.getAttribute("title"), /Camera · P[1-6]/);
      assert.notEqual(
        await card.evaluate((el) => getComputedStyle(el, "::before").content),
        "none",
      );
    }
    assert.equal(await page.locator("#standings article").count(), 6);
  }
  await page.goto(new URL("?online&action=solo", site).href);
  await page.locator("#raceScores").waitFor();
  assert.equal(await page.locator("[data-camera]").count(), 0);
  assert.deepEqual(errors, []);
  console.log("H05", sha, "lobby, direct links, Demo group and Solo passed");
} finally {
  await browser.close();
  await server?.close();
}
