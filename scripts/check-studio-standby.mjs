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

// Count real data channels in both directions. Keep all peer IDs, room
// details, credentials and game input out of browser and console evidence.
function observe() {
  const channels = new Set();
  let everOpened = 0;
  let gameplay = 0;
  let rosters = 0;
  let malformed = 0;
  function track(channel) {
    if (channel.label !== "race-standby-v1" || channels.has(channel)) return;
    channels.add(channel);
    if (channel.readyState === "open") everOpened++;
    else channel.addEventListener("open", () => everOpened++, { once: true });
  }
  const create = RTCPeerConnection.prototype.createDataChannel;
  RTCPeerConnection.prototype.createDataChannel = function (...args) {
    const channel = create.apply(this, args);
    track(channel);
    return channel;
  };
  const remote = RTCPeerConnection.prototype.setRemoteDescription;
  const listening = new WeakSet();
  RTCPeerConnection.prototype.setRemoteDescription = function (...args) {
    if (!listening.has(this)) {
      listening.add(this);
      this.addEventListener("datachannel", (e) => track(e.channel));
    }
    return remote.apply(this, args);
  };
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (bytes) {
    const msg = JSON.parse(new TextDecoder().decode(bytes));
    if (
      this.label === "race-standby-v1" &&
      ["event", "diff", "step", "buildCrossing", "finishAck"].includes(msg[0])
    )
      gameplay++;
    if (msg[0] === "standby") {
      rosters++;
      if (
        msg.length !== 5 ||
        msg[1] !== 1 ||
        !Array.isArray(msg[4]) ||
        msg[4].some(
          (entry) =>
            entry.length !== 3 ||
            entry[0] < 1 ||
            entry[0] > 5 ||
            !(entry[1] > 0) ||
            typeof entry[2] !== "string" ||
            /^[a-f0-9]{32}$/.test(entry[2]),
        )
      )
        malformed++;
    }
    return send.call(this, bytes);
  };
  window.links = () => ({
    open: [...channels].filter((c) => c.readyState === "open").length,
    everOpened,
    gameplay,
    rosters,
    malformed,
  });
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const errors = [];
  async function player() {
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", (e) => errors.push(e.name));
    await page.addInitScript(observe);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    return page;
  }
  const [host, ...guests] = await Promise.all(Array.from({ length: 6 }, player));
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  async function join(page, name) {
    await page.getByLabel("Room code").fill(code);
    await page.getByRole("button", { name, exact: true }).click();
  }
  async function count(page, n) {
    await page.waitForFunction((expected) => window.links().open === expected, n);
  }
  const snapshot = (page) => page.evaluate(() => window.links());
  await Promise.all(guests.map((p) => join(p, "Join")));
  await Promise.all(guests.map((p) => p.locator("time").filter({ hasText: /^↑/ }).waitFor()));
  await Promise.all(guests.map((p) => count(p, 4)));
  assert.equal((await snapshot(host)).everOpened, 0);
  assert.equal((await snapshot(host)).rosters, 5);

  const [returning, ...others] = guests;
  await returning.reload();
  const resume = returning.getByRole("button", { name: "Resume", exact: true });
  await resume.waitFor();
  await Promise.all(others.map((p) => count(p, 3)));
  assert.equal((await snapshot(returning)).everOpened, 0);
  await resume.click();
  await expect(returning.getByLabel("Your crossing")).toBeVisible();
  await Promise.all(guests.map((p) => count(p, 4)));
  await expect(host.locator("header strong")).not.toContainText(/CPU/);
  for (const guest of others) assert((await snapshot(guest)).everOpened >= 5);

  const watcher = await player();
  await join(watcher, "Watch");
  await watcher.locator("#raceRoom").waitFor({ state: "hidden" });
  const before = (await snapshot(host)).rosters;
  await returning.keyboard.press("Escape");
  await returning.locator("#roomExit button[value=leave]").click();
  await Promise.all(others.map((p) => count(p, 3)));
  assert.equal((await snapshot(host)).rosters - before, 4);
  assert.equal((await snapshot(watcher)).everOpened, 0);
  for (const page of [host, ...others, watcher]) {
    const { gameplay, malformed } = await snapshot(page);
    assert.equal(gameplay, 0);
    assert.equal(malformed, 0);
  }
  assert.deepEqual(errors, []);
  console.log("G06c1", sha, "five guests, ten standby links, handback, leave and Watch separation");
} finally {
  await browser.close();
  await server?.close();
}
