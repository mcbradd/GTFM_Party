import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const site = new URL(
  process.env.SITE || process.env.LIVE_URL || "https://mcbradd.github.io/GTFM_Party/",
);
const response = await fetch(new URL(`build.json?run=${Date.now()}`, site), {
  signal: AbortSignal.timeout(15000),
});
assert.ok(response.ok, "Unable to read published build");
const { sha } = await response.json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA, "Unexpected live build");
site.searchParams.set("rev", sha);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const crate = "red tiny light crate";

async function client(hasTouch = false) {
  const page = await browser.newPage({ viewport: { width: 1120, height: 680 }, hasTouch });
  page.on("pageerror", (error) => errors.push(error.message));
  // Verify the JavaScript each player actually loaded as well as the Pages manifest.
  const scripts = [];
  page.on("response", (res) => {
    if (res.request().resourceType() === "script") scripts.push(res);
  });
  await page.goto(site.href);
  await page.locator("#sandbox").waitFor();
  const bodies = await Promise.all(scripts.map((script) => script.body()));
  assert.ok(
    bodies.some((body) => body.includes(sha)),
    "Stale game bundle",
  );
  return page;
}

async function join(page, code) {
  await page.getByLabel("Room code").fill(code);
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await page.locator("main.sandbox #crossing input").waitFor();
  await expect(page.locator("#sandboxCode")).toHaveText(code);
}

async function check(pages, builds) {
  const cards = builds.flatMap((n, i) =>
    n === null ? [] : [new RegExp(`^P${i + 1} · ${n} made`)],
  );
  const seats = await Promise.all(
    pages.map(async (page) => {
      await expect(page.locator("#sandboxCount")).toHaveText(`${cards.length}/6`);
      await expect(page.locator("section article:visible")).toHaveText(cards);
      await expect(page.locator("#standings")).not.toContainText("CPU");
      await expect(page.locator("main.sandbox time")).toBeHidden();
      await expect(page.locator("#invitationRules")).toContainText("All players · Room");
      await expect(page.locator("#sandboxCode")).toBeInViewport();
      await expect(page.locator("#exitSandbox")).toBeInViewport();
      await expect(page.locator("#endRace")).toBeHidden();
      return (await page.locator("article.mine:visible").innerText()).slice(0, 2);
    }),
  );
  assert.equal(new Set(seats).size, cards.length, "Missing or duplicate online seat");
}

async function build(page, phrase) {
  const input = page.locator("#crossing input");
  await input.fill(phrase);
  await input.press("Enter");
  await expect(input, `Host rejected ${phrase}`).toHaveValue("");
}

async function exit(page) {
  await page.click("#exitSandbox");
  await page.locator("#roomExit button[value=leave]").click();
  await page.locator("#raceRoom #sandbox").waitFor();
}

try {
  console.log("Six sandbox clients on", sha);
  const host = await client(true);
  // Match limits must not follow the host into free creation.
  await host.click("#devPanel summary");
  await host.locator("#itemSharing").selectOption("creator");
  await host.locator("#devPanel input[type=number]").fill("1");
  await host.locator("#devPanel input[type=checkbox]").check();
  await host.click("#devPanel summary");
  await host.click("#sandbox");
  await host.locator("main.sandbox #crossing input").waitFor();
  const code = await host.innerText("#sandboxCode");
  assert.match(code, /^\d{4}$/);
  await check([host], [0]);
  await build(host, crate);
  await check([host], [1]);
  console.log("Host started alone, created a crate and shared a four-digit code");

  const guest = await client();
  await guest.getByRole("button", { name: "Join", exact: true }).click();
  await expect(guest.getByLabel("Room code")).toBeFocused();
  await join(guest, code);
  await check([host, guest], [1, 0]);
  await expect(guest.locator("article.mine small")).toContainText("F Grab");
  await guest.keyboard.press("f", { delay: 90 });
  await expect(host.locator("article").nth(1)).toContainText("Holding");
  await build(host, crate);
  await host.locator("#crossing input").fill("fixed tiny triggered bell");
  await host.touchscreen.tap(750, 300);
  await expect(host.locator("#crossing input")).toHaveValue("");
  await check([host, guest], [3, 0]);
  console.log(
    "P2 grabbed the pre-join crate. P1 repeated the phrase and created a maker instrument",
  );

  const newcomers = await Promise.all(Array.from({ length: 4 }, () => client()));
  await Promise.all(newcomers.map((p) => join(p, code)));
  const pages = [host, guest, ...newcomers];
  await check(pages, [3, 0, 0, 0, 0, 0]);
  await Promise.all(
    newcomers.map((p) => expect(p.locator("article").nth(1)).toContainText("Holding")),
  );
  await Promise.all(pages.map((p) => build(p, crate)));
  await check(pages, [4, 1, 1, 1, 1, 1]);
  console.log("All six agreed on the held item and six simultaneous duplicate creations");

  await exit(guest);
  await check([host, ...newcomers], [4, null, 1, 1, 1, 1]);
  await join(guest, code);
  await check(pages, [4, 0, 1, 1, 1, 1]);
  await build(guest, crate);
  await check(pages, [4, 1, 1, 1, 1, 1]);
  const list = "red tiny light crate, green tiny light crate, blue tiny light crate";
  for (let i = 0; i < 3; i++) await build(guest, list);
  await check(pages, [4, 10, 1, 1, 1, 1]);
  console.log("A replacement guest built three long lists, reusing nouns and adjectives");
  await guest.close();
  await expect(host.locator("#sandboxCount")).toHaveText("5/6", { timeout: 20000 });
  const replacement = await client();
  await join(replacement, code);
  pages[1] = replacement;
  await check(pages, [4, 0, 1, 1, 1, 1]);
  console.log("A closed tab freed its seat and another browser joined the running world");
  await exit(host);
  await Promise.all(
    pages
      .slice(1)
      .map((p) => expect(p.locator("#raceRoom output")).toContainText("Sandbox closed")),
  );
  await replacement.click("#retryRoom");
  await replacement.locator("#raceRoom #sandbox").waitFor();
  assert.deepEqual(errors, []);
  console.log("P2 exited and rejoined. Host exit closed the sandbox for all five guests");
} finally {
  await browser.close();
}
