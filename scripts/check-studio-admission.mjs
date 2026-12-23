import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 4181, strictPort: true } });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const manifest = async (root) =>
  (await fetch(new URL("build.json", root), { cache: "no-store" })).json();
const { sha, upstream } = await manifest(site);
const source = upstream ?? sha;
const alternate = process.env.PEER_SITE ? new URL(process.env.PEER_SITE) : site;
const peer = await manifest(alternate);
assert.equal(peer.upstream ?? peer.sha, source, "Different source trees");
if (process.env.PEER_SITE) assert.notEqual(peer.sha, sha, "Missing secondary release");
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const pages = [];
async function open(query = "", root = site) {
  const page = await browser.newPage();
  pages.push(page);
  page.setDefaultTimeout(18000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.offers = [];
    new MutationObserver(() => {
      const panel = document.querySelector("#invitationRules");
      if (panel?.getClientRects().length && panel.textContent !== window.offers.at(-1))
        window.offers.push(panel.textContent);
    }).observe(document.body ?? document, { childList: true, attributes: true, subtree: true });
  });
  const target = new URL(query || root.href, root);
  const revision = root === site ? sha : peer.sha;
  target.searchParams.set("rev", revision);
  const response = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(target.href);
  assert((await (await response).text()).includes(revision), "Wrong loaded bundle");
  return page;
}
try {
  const host = await open();
  await host.locator("#devPanel summary").click();
  await host.locator("#itemSharing").selectOption("creator");
  await host.locator("#devPanel input[type=number]").fill("0");
  await host.locator("#devPanel input[type=checkbox]").check();
  await host.locator("#devPanel summary").click();
  await host.getByRole("button", { name: "Host a match" }).click();
  const status = host.locator("#raceRoom output");
  await status.filter({ hasText: "Share code" }).waitFor();
  const code = (await status.innerText()).split(" ")[2];
  const audience = await open(`?online&action=watch&code=${code}`, alternate);
  await status.filter({ hasText: "1 watching" }).waitFor();
  const returning = await open(`?online&action=join&code=${code.toLowerCase()}`, alternate);
  await status.filter({ hasText: "2/6" }).waitFor();
  await returning.reload();
  await returning.locator("#invitationRules").waitFor();
  assert.ok(await host.locator("#startRoom").isDisabled(), "Start could discard a returning seat");
  await status.filter({ hasText: "2/6" }).waitFor();
  // Simulate an unrelated same-origin editor. Its next seed must survive
  // this match and must not replace the existing invitation.
  await host.evaluate(() =>
    localStorage.setItem("gtfm.map-seed", JSON.stringify({ seed: 49, locked: true })),
  );
  const guests = await Promise.all(
    Array.from({ length: 5 }, async (_, index) => {
      if (!index) return returning;
      const page = await open("", index % 2 ? site : alternate);
      await page.getByLabel("Room code").fill(code);
      await page.getByRole("button", { name: "Join", exact: true }).click();
      return page;
    }),
  );
  const seats = await Promise.all(
    [host, ...guests, audience].map(async (p) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      const offers = await p.evaluate(() => window.offers);
      assert(offers.length > 0, "No visible rules before entry");
      for (const offer of offers) {
        assert.equal(await p.getByRole("button", { name: "Rewind scene" }).count(), 0);
        assert.match(offer, /Race · [1-6]\/6 seats/);
        assert.ok(offer.includes(source.slice(0, 8)));
        assert.ok(offer.includes("Creator only · Locked 0"));
      }
      assert.match(await p.innerText("#inspectTerrain"), /Seed 0$/);
      await p.click("#inspectTerrain");
      assert.equal(
        await p.innerText("#networkRules"),
        "Creator only · Seed 0 locked for this match",
      );
      assert.equal(await p.locator("#terrainSeedControls input:visible").count(), 0);
      assert.equal(await p.innerText("#terrainMapSeed"), "0");
      await p.locator("#terrainInspector button:text-is('Close')").click();
      return (await p.textContent("h1")).split(" · ").at(-1);
    }),
  );
  assert.deepEqual(seats.sort(), ["P1", "P2", "P3", "P4", "P5", "P6", "Watch"]);
  assert.equal(
    await host.evaluate(() => JSON.parse(localStorage.getItem("gtfm.map-seed")).seed),
    49,
  );
  assert.deepEqual(errors, []);
  console.log("H06b", sha, "six seats plus Watch saw room rules, matched P1 seed and entered Race");
} catch (error) {
  for (const page of pages)
    console.error(
      (await page.locator("#raceRoom output").allTextContents())
        .join(" ")
        .replace(/\b[A-Z]{6}\b/g, "[code]"),
    );
  throw error;
} finally {
  await browser.close();
  await server?.close();
}
