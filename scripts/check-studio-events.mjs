import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4196),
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
// Observe only our own test actions. Keep codes, tokens, words and peer IDs
// out of the evidence. Every data channel still sends the original bytes.
function observe() {
  const log = {
    frames: [],
    unwrapped: 0,
    movement: Array(6).fill(0),
    built: Array(6).fill(false),
  };
  window.actionTrace = log;
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (bytes) {
    const message = JSON.parse(new TextDecoder().decode(bytes));
    if (["step", "buildCrossing"].includes(message[0])) log.unwrapped++;
    const packet = message[0] === "diff" ? message[2] : message;
    if (Array.isArray(packet)) {
      const [kind] = packet;
      if (kind === "event") {
        const [
          ,
          version,
          ,
          mode,
          share,
          epoch,
          member,
          seat,
          round,
          phase,
          seed,
          tick,
          seq,
          action,
        ] = packet;
        log.frames.push({
          version,
          mode,
          share,
          epoch,
          member,
          seat,
          round,
          phase,
          seed,
          tick,
          seq,
          action: action[0],
        });
      } else if (kind === "step") {
        packet.slice(3).forEach(([mask], index) => {
          log.movement[index] |= mask & 3;
        });
      } else if (kind === "buildCrossing" && Number.isInteger(packet[3]))
        log.built[packet[3]] = true;
      else if (kind === "keys" || kind === "buildCrossing") log.unwrapped++;
    }
    return send.call(this, bytes);
  };
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const pages = await Promise.all(
    Array.from({ length: 6 }, async () => {
      const page = await browser.newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(observe);
      const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      await page.goto(new URL(`?online&rev=${sha}`, site).href);
      assert((await (await bundle).text()).includes(sha));
      return page;
    }),
  );
  const [host, ...guests] = pages;
  await host.getByLabel("Atlas route").selectOption({ label: "The Hanging Line" });
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(code));
  await Promise.all(
    guests.map(async (guest) => {
      await guest.getByLabel("Room code").fill(code);
      await guest.getByRole("button", { name: "Join", exact: true }).click();
    }),
  );
  const words = [
    "equip wheel",
    "equip sail",
    "equip bike",
    "equip skis",
    "equip shoe",
    "equip car",
  ];
  const seats = await Promise.all(
    pages.map(async (page, index) => {
      await page
        .locator("time")
        .filter({ hasText: /^Ready / })
        .waitFor();
      const seat = Number((await page.innerText("h1")).split(" · P").at(-1)) - 1;
      const key = index % 2 ? "ArrowLeft" : "ArrowRight";
      await page.keyboard.down(key);
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
      await page.keyboard.up(key);
      const input = page.getByLabel("Your crossing");
      await input.fill(words[index]);
      await input.press("Enter");
      await expect(input).toHaveValue("");
      return seat;
    }),
  );
  assert.deepEqual([...seats].sort(), [0, 1, 2, 3, 4, 5]);
  const logs = await Promise.all(pages.map((page) => page.evaluate(() => window.actionTrace)));
  const members = new Set();
  const epochs = new Set();
  for (const [index, trace] of logs.entries()) {
    assert.equal(trace.unwrapped, 0, "Unbound guest action");
    if (!index) continue;
    const next = { ready: 1, race: 1 };
    for (const event of trace.frames) {
      assert.deepEqual(
        [event.version, event.mode, event.share, event.seat, event.round, event.seed],
        [1, "Race", true, seats[index], 0, 522],
      );
      assert.equal(event.seq, next[event.phase]++);
      if (event.phase === "ready") assert.equal(event.tick, 0);
      members.add(event.member);
      epochs.add(event.epoch);
    }
    assert(next.ready > 1 && next.race > 1);
    assert.equal(trace.frames.filter((e) => e.action === "buildCrossing").length, 1);
  }
  assert.equal(members.size, 5);
  assert.equal(epochs.size, 1);
  assert(logs[0].built.every(Boolean));
  assert(logs[0].movement.every(Boolean));
  assert.deepEqual(errors, []);
  console.log(
    "G02b",
    sha,
    "six seats moved and built through Ready and Race, five bound guest streams",
  );
} finally {
  await browser.close();
  await server?.close();
}
