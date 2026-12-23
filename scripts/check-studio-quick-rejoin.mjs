import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4192),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const session = (p) => p.locator(".quickSession");
const canvas = (p) => p.locator(".quickRun canvas");
const x = (p) => canvas(p).evaluate((c) => Number(c.dataset.x));
const clock = (p) => p.locator(".quickDock time");
const wait = { timeout: 20000 };
async function identity(p, sha) {
  await expect(session(p)).toHaveAttribute("data-revision", sha, { timeout: 10000 });
}
async function open(sha, query) {
  const p = await browser.newPage({ viewport: { width: 1000, height: 660 } });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(new URL(query, site).href);
  await identity(p, sha);
  return p;
}
async function room(sha) {
  const host = await open(sha, "?quick=1");
  await host.locator(".makerHost").click();
  await expect(host.locator(".quickReady")).toBeEnabled(wait);
  const code = await host.locator(".quickCode").innerText();
  assert.match(code, /^[A-Z]{6}$/);
  const guests = await Promise.all(Array.from({ length: 5 }, () => open(sha, `?quick=${code}`)));
  const seats = await Promise.all(
    [host, ...guests].map(async (p) => {
      const ready = p.locator(".quickReady");
      await expect(ready).toBeEnabled(wait);
      const seat = await session(p).getAttribute("data-local");
      assert.match(seat, /^[0-5]$/);
      await ready.click();
      return { seat: Number(seat), p };
    }),
  );
  seats.sort((a, b) => a.seat - b.seat);
  assert.deepEqual(
    seats.map((s) => s.seat),
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal(seats[0].p, host);
  await expect(host.locator('.quickSeats li[data-state="ready"]')).toHaveCount(6, wait);
  await host.locator(".quickStart").click();
  const players = seats.map((s) => s.p);
  await Promise.all(
    players.map((p, i) =>
      expect(p.locator(".quickPage .quickTop span")).toContainText(`You · P${i + 1}`, wait),
    ),
  );
  await host.locator('.ferryTools [data-op="go"]').click();
  await Promise.all(
    players.map((p) => expect(p.locator(".quickMove button").first()).toBeEnabled(wait)),
  );
  return { players, code };
}

// Steer P1 down the visible switchback. A nonzero result distinguishes a
// recovered ledger from a blank scorecard or an all-miss fallback.
async function road(p) {
  await canvas(p).focus();
  await p.keyboard.down("ArrowRight");
  const below = (y) =>
    p.waitForFunction(
      (limit) => Number(document.querySelector(".quickRun canvas")?.dataset.y) < limit,
      y,
      { timeout: 17000 },
    );
  await below(17);
  await p.keyboard.up("ArrowRight");
  await p.keyboard.down("ArrowLeft");
  await below(11);
  await p.keyboard.up("ArrowLeft");
  await p.keyboard.down("ArrowRight");
  await p.locator(".ferryObserver").waitFor({ timeout: 21000 });
  await p.keyboard.up("ArrowRight");
}
async function rejoin(players, code, sha) {
  const host = players[0],
    guest = players[5];
  const watch = await open(sha, `?quick=${code}&watch=1`);
  await watch.locator(".ferryObserver").waitFor();
  await expect(session(watch)).toHaveAttribute("data-local", "watch");
  await expect(watch.locator(".quickRun form")).toHaveCount(0);
  const follow = watch.getByRole("combobox", { name: "Follow", exact: true });
  await follow.selectOption("5");
  await canvas(guest).focus();
  await guest.keyboard.down("ArrowRight");
  await expect.poll(() => x(guest)).toBeGreaterThan(4);
  const before = await x(guest);
  // Leave the key physically held across a real navigation. The restored
  // tab must wait for explicit Resume and a fresh movement command.
  await guest.reload();
  await identity(guest, sha);
  const resume = guest.locator(".quickReady");
  await expect(session(host)).toHaveAttribute("data-cover", "6", wait);
  await expect(session(guest)).toHaveAttribute("data-local", "5", wait);
  await expect(resume).toHaveText("Resume", wait);
  await expect(resume).toBeEnabled(wait);
  await expect(session(watch)).toHaveAttribute("data-cover", "6", wait);
  await expect.poll(() => x(watch)).toBeGreaterThan(before + 2);
  const covered = await x(watch);
  const at = await clock(host).innerText();
  await expect(clock(host)).not.toHaveText(at);
  await expect.poll(() => x(watch)).toBeGreaterThan(covered + 1);
  await resume.click();
  await expect(session(host)).not.toHaveAttribute("data-cover", "6", wait);
  await expect(guest.locator(".quickPage .quickTop span")).toContainText("You · P6", wait);
  await expect(guest.locator(".quickMove button").first()).toBeEnabled(wait);
  const tick = await clock(guest).innerText();
  await expect(clock(guest)).not.toHaveText(tick);
  const rest = await x(guest);
  assert(rest >= covered, "Resume rewound the racer");
  await expect(clock(guest)).not.toHaveText(await clock(guest).innerText());
  assert(Math.abs((await x(guest)) - rest) < 0.1, "Held input crossed the handback");
  await guest.keyboard.up("ArrowRight");
  await guest.keyboard.down("ArrowLeft");
  await expect.poll(() => x(guest)).toBeLessThan(rest - 1);
  await guest.keyboard.up("ArrowLeft");
  const word = guest.getByLabel("Your word", { exact: true });
  const privateWord = "violet-pearl";
  await word.fill(privateWord);
  await word.press("Enter");
  await expect(guest.locator('.quickDock [role="status"]')).toHaveText("Try spring");
  await expect(word).toHaveValue(privateWord);
  await expect(guest.locator(".quickBank")).toHaveText("3/3 stamps");
  await Promise.all(
    [...players.slice(0, 5), watch].map(async (p) => {
      await expect(p.locator(".quickPage")).not.toContainText(privateWord);
      await expect(p.locator(".quickDock")).not.toContainText("Try spring");
      if (p !== watch) await expect(p.getByLabel("Your word", { exact: true })).toHaveValue("");
    }),
  );
  console.log(
    "P6 rejoined after CPU movement, stopped, moved left and privately recovered a refused stamp",
    { before, covered, rest },
  );
  return watch;
}

async function settled(p) {
  await expect(p.locator(".quickVerdict [role=status]")).toHaveText("Agreed", { timeout: 60000 });
  await expect(p.locator(".quickScores h2")).toContainText("Turn 1");
  const rows = await p
    .locator(".quickScores li")
    .evaluateAll((els) =>
      els.map((el) => ({
        seat: Number(el.dataset.seat),
        tick: el.dataset.finishTick,
        sum: el.querySelector("b").textContent.replaceAll("−", "-"),
      })),
    );
  assert.deepEqual(
    rows.map((r) => r.seat),
    [0, 1, 2, 3, 4, 5],
  );
  assert.match(rows[0].tick, /^\d+$/);
  assert(Number(rows[0].tick) < 2400);
  assert(rows.slice(1).every((r) => r.tick === "miss"));
  assert.deepEqual(
    rows.map((r) => r.sum),
    ["0 +6 = 6", ...Array(5).fill("0 +0 = 0")],
  );
  return rows;
}
async function stopped(p, time, points) {
  const recap = p.locator(".quickStopped");
  await recap.waitFor({ timeout: 13000 });
  const elapsed = performance.now() - time;
  assert(elapsed <= 13000, "Quick recap exceeded 13 seconds");
  await expect(recap.locator("tbody tr")).toHaveCount(1);
  await expect(recap.locator("tbody th")).toContainText("1");
  const values = async (selector) =>
    (await recap.locator(selector).allInnerTexts()).map((text) => {
      const s = text.trim().replaceAll("−", "-");
      assert.match(s, /^[+-]?\d+$/);
      return Number(s);
    });
  assert.deepEqual(await values("tbody td"), points);
  assert.deepEqual(await values("tfoot td"), points);
  await expect(p.locator(".quickPage")).toHaveCount(0);
  return Math.ceil(elapsed);
}
try {
  const metadata = await fetch(new URL("build.json", site), { cache: "no-store" });
  assert(metadata.ok);
  const { sha } = await metadata.json();
  assert.match(sha, /^[a-f0-9]{40}$/);
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  console.log("G27d production Quick recovery", site.href, sha);
  const { players, code } = await room(sha);
  const [watch] = await Promise.all([rejoin(players, code, sha), road(players[0])]);
  const pages = [...players, watch];
  const journals = await Promise.all(pages.map(settled));
  for (const rows of journals) assert.deepEqual(rows, journals[0]);
  await Promise.all(
    pages.map((p) =>
      expect(p.locator(".quickPage .quickTop span")).toContainText("Turn 2/6", wait),
    ),
  );
  const points = journals[0].map((row) => Number(row.sum.split(" = ")[1]));
  const time = performance.now();
  await players[0].close();
  const delays = await Promise.all(pages.slice(1).map((p) => stopped(p, time, points)));
  assert.deepEqual(errors, []);
  console.log("G27d", sha, "six identical confirmed recaps after host loss", points, "ms", delays);
} finally {
  await browser.close();
  await server?.close();
}
