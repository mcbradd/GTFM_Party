import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { observeSandbox, sandboxWorld } from "./observe-sandbox.ts";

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
  await page.addInitScript(observeSandbox);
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

// Each client reports its own camera and cards. The fixed bell cannot be
// carried and does not receive a carryable number.
async function compareWorld(pages, count, expected = []) {
  await expect(async () => {
    const screens = await Promise.all(
      pages.map(async (page) => {
        // Read rendered line breaks between seat, count and pickup in one snapshot.
        const { markers, cards } = await page.evaluate(() => ({
          markers: window.sandboxPaint,
          cards: Array.from(
            document.querySelectorAll("section article:not([hidden])"),
            (card) => card.innerText,
          ),
        }));
        return sandboxWorld(markers, cards, count);
      }),
    );
    for (const pickups of screens) assert.deepEqual(pickups, expected);
  }).toPass({ timeout: 10000, intervals: [100, 250, 500] });
  console.log(
    "Sandbox",
    pages.length,
    "views agreed on carryable count",
    count,
    "and pickups",
    expected,
  );
}

async function build(page, phrase) {
  const input = page.locator("#crossing input");
  await input.fill(phrase);
  await input.press("Enter");
  await expect(input, `Host rejected ${phrase}`).toHaveValue("");
}

const conflict = (p) =>
  p.locator("p[role=status]").filter({ hasText: /has already created|share a class/ });
async function refuse(page, phrase, reason) {
  const input = page.locator("#crossing input");
  await input.fill(phrase);
  await input.press("Enter");
  await expect(conflict(page)).toContainText(reason);
  await expect(input).toHaveValue(phrase);
}

// The guest array can be in any order. Read the winner's seat from its
// own card and require all six worlds to agree on just one new object.
async function contestBuild(pages) {
  const phrase = "tiny light bucket";
  const inputs = pages.map((p) => p.locator("#crossing input"));
  await Promise.all(inputs.map((input) => input.fill(phrase)));
  await Promise.all(inputs.map((input) => input.press("Enter")));
  await expect(async () => {
    const results = await Promise.all(
      pages.map(async (p, i) =>
        (await inputs[i].inputValue()) === ""
          ? "built"
          : (await conflict(p)
                .filter({ hasText: /Bucket/i })
                .isVisible())
            ? "refused"
            : "pending",
      ),
    );
    assert.deepEqual(results.sort(), ["built", ...Array(5).fill("refused")]);
  }).toPass({ timeout: 10000, intervals: [100, 250] });
  const winner = (await Promise.all(inputs.map((input) => input.inputValue()))).indexOf("");
  const seat = Number((await pages[winner].locator("article.mine").innerText())[1]);
  const counts = [3, 0, 0, 0, 0, 0];
  counts[seat - 1]++;
  for (const [i, input] of inputs.entries())
    await expect(input).toHaveValue(i === winner ? "" : phrase);
  await check(pages, counts);
  await compareWorld(pages, 3, [[2, 1]]);
  console.log("One bucket across six requests, won by P" + seat);
  return counts;
}

async function exit(page) {
  await page.click("#exitSandbox");
  await page.locator("#roomExit button[value=leave]").click();
  await page.locator("#raceRoom #sandbox").waitFor();
}

async function contest() {
  // Start with the same accessible crate and no held body between the
  // newcomers and their target. Page order is independent of seat order.
  const host = await client();
  await host.click("#sandbox");
  await host.locator("main.sandbox #crossing input").waitFor();
  const code = await host.innerText("#sandboxCode");
  await build(host, crate);
  const guests = await Promise.all(Array.from({ length: 5 }, () => client()));
  await Promise.all(guests.map((p) => join(p, code)));
  const pages = [host, ...guests];
  await check(pages, [1, 0, 0, 0, 0, 0]);
  await Promise.all(
    guests.map((p) => expect(p.locator("article.mine small")).toContainText("F Grab")),
  );
  await Promise.all(guests.map((p) => p.keyboard.press("f", { delay: 90 })));
  const winner = host.locator("section article").filter({ hasText: "Holding item" });
  // Equal reaches accepted on the same tick leave the crate loose.
  // If packets straddle ticks the first successful pickup stays exclusive.
  const tie = (p) => p.locator("p[role=status]").filter({ hasText: `Tied reach for ${crate}` });
  await winner.or(tie(host)).first().waitFor({ timeout: 10000 });
  if (!(await winner.count())) {
    await Promise.all(pages.map((p) => expect(tie(p)).toBeVisible()));
    await compareWorld(pages, 1);
    console.log("All six saw the tied reach. One player retries.");
    await guests[0].keyboard.press("f", { delay: 90 });
  }
  await expect(winner).toHaveCount(1);
  const seat = Number((await winner.innerText())[1]);
  assert.ok(seat >= 2 && seat <= 6);
  await compareWorld(pages, 1, [[seat, 1]]);
  await refuse(host, "blue tiny light box", "has already created");
  await build(host, "blue tiny light drum");
  await compareWorld(pages, 2, [[seat, 1]]);
  const winningPage = (
    await Promise.all(guests.map((p) => p.locator("article.mine").innerText()))
  ).findIndex((card) => card.startsWith(`P${seat}`));
  assert.notEqual(winningPage, -1);
  await guests[winningPage].keyboard.press("f", { delay: 90 });
  await compareWorld(pages, 2);
  await exit(host);
  await Promise.all(
    guests.map((p) => expect(p.locator("#raceRoom output")).toContainText("Sandbox closed")),
  );
  console.log("Five concurrent grabs, one shared winner and two distinct released items");
}

try {
  console.log("Six sandbox clients on", sha);
  const host = await client(true);
  // The room keeps shared pickups even if Race uses creator-only items.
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
  await compareWorld([host, guest], 1, [[2, 1]]);
  await refuse(host, crate, "has already created");
  await refuse(host, "tiny light drum, blue tiny light crate", "has already created");
  await expect(conflict(guest)).toHaveCount(0);
  await refuse(host, "red tiny light bucket, blue tiny light bucket", "share a class");
  await refuse(host, "chest with apple and red apple", "share a class");
  await refuse(host, "tiny light apple, tiny light pear", "share a class");
  await expect(conflict(guest)).toHaveCount(0);
  await build(host, "blue tiny light drum");
  await host.locator("#crossing input").fill("fixed tiny triggered bell");
  await host.touchscreen.tap(750, 300);
  await expect(host.locator("#crossing input")).toHaveValue("");
  await check([host, guest], [3, 0]);
  await compareWorld([host, guest], 2, [[2, 1]]);
  console.log("P2 holds the original crate. Rejected lists left the drum and bucket free");

  const newcomers = await Promise.all(Array.from({ length: 4 }, () => client()));
  await Promise.all(newcomers.map((p) => join(p, code)));
  const pages = [host, guest, ...newcomers];
  await check(pages, [3, 0, 0, 0, 0, 0]);
  await Promise.all(
    newcomers.map((p) => expect(p.locator("article").nth(1)).toContainText("Holding")),
  );
  await compareWorld(pages, 2, [[2, 1]]);
  await Promise.all(pages.map((p) => refuse(p, "green tiny light box", "has already created")));
  await compareWorld(pages, 2, [[2, 1]]);
  const counts = await contestBuild(pages);
  const unique = ["book", "brick", "vase", "bag", "mug", "suitcase"];
  await Promise.all(pages.map((p, i) => build(p, "tiny light " + unique[i])));
  const after = counts.map((n) => n + 1);
  await check(pages, after);
  await compareWorld(pages, 9, [[2, 1]]);
  await exit(guest);
  await check([host, ...newcomers], after.with(1, null));
  await compareWorld([host, ...newcomers], 9);
  await join(guest, code);
  after[1] = 0;
  await check(pages, after);
  await compareWorld(pages, 9);
  await refuse(guest, "red tiny light brick", "has already created");
  await refuse(guest, "red tiny light bucket", "has already created");
  for (const group of [
    ["rock", "coin", "feather"],
    ["flute", "horn", "whistle"],
    ["needle", "helmet", "ball"],
  ]) {
    const list = group
      .map((noun, i) => ["red", "green", "blue"][i] + " tiny light " + noun)
      .join(", ");
    await build(guest, list);
    after[1] += 3;
    await check(pages, after);
  }
  console.log("Rejoin preserved classes. Three long lists reused colors across distinct items");
  await compareWorld(pages, 18);
  await guest.close();
  await expect(host.locator("#sandboxCount")).toHaveText("5/6", { timeout: 20000 });
  await compareWorld([host, ...newcomers], 18);
  const replacement = await client();
  await join(replacement, code);
  pages[1] = replacement;
  await refuse(replacement, "tiny light helmet", "has already created");
  await refuse(replacement, "tiny light box", "has already created");
  await check(pages, after.with(1, 0));
  await compareWorld(pages, 18);
  console.log("A closed tab freed its seat and another browser joined the running world");
  await exit(host);
  await Promise.all(
    pages
      .slice(1)
      .map((p) => expect(p.locator("#raceRoom output")).toContainText("Sandbox closed")),
  );
  await replacement.click("#retryRoom");
  await replacement.locator("#raceRoom #sandbox").waitFor();
  await Promise.all(pages.map((p) => p.close()));
  await contest();
  assert.deepEqual(errors, []);
  console.log("P2 exited and rejoined. Host exit closed the sandbox for all five guests");
} finally {
  await browser.close();
}
