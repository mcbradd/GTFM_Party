import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4195),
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

// Only damage traffic on this test's own newly recovering connections.
// No identifiers, tokens or words are copied to the report.
function observe() {
  const log = {
    resumes: 0,
    completed: 0,
    events: 0,
    premature: 0,
    fault: "",
    damaged: false,
  };
  window.recovery = log;
  const targets = new WeakMap();
  const p2Builds = new Set();
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (bytes) {
    const packet = JSON.parse(new TextDecoder().decode(bytes));
    const kind = packet[0];
    if (kind === "checkpoint" && packet[4]) {
      targets.set(this, log.fault);
      if (log.fault === "header") {
        packet[3].version++;
        bytes = new TextEncoder().encode(JSON.stringify(packet));
        log.damaged = true;
      }
      log.fault = "";
    }
    const fault = targets.get(this);
    if (kind === "diff" && packet[2][0] === "step" && fault) {
      targets.delete(this);
      log.damaged = true;
      if (fault === "gap") return;
      if (fault === "bare") bytes = new TextEncoder().encode(JSON.stringify(packet[2]));
      if (fault === "digest") {
        packet[1].digest ^= 1;
        bytes = new TextEncoder().encode(JSON.stringify(packet));
      }
    }
    if (kind === "diff" && packet[2][0] === "buildCrossing" && packet[2][3] === 1) {
      p2Builds.add(packet[1].sequence);
      log.builds = p2Builds.size;
      if (packet[2][2] === "equip wheel" && targets.has(this)) log.restored = true;
    }
    if (kind === "resume") log.resumes++;
    if (kind === "caught-up" && packet[1]?.version === 1) {
      log.completed++;
      if (log.fault === "receipt") {
        packet[1].sequence++;
        bytes = new TextEncoder().encode(JSON.stringify(packet));
      }
    }
    if (kind === "event") {
      if (log.returning && !log.events) {
        // A recovered seat still cannot submit an unbound action.
        send.call(this, new TextEncoder().encode(JSON.stringify(["buildCrossing", 0, "trophy"])));
      }
      log.events++;
      if (log.returning && !log.completed) log.premature++;
    }
    return send.call(this, bytes);
  };
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const open = async (chibi = false) => {
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(observe);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    if (chibi) {
      await page.click("#homeSettings");
      await page.locator("#displaySettings [name=presentation]").selectOption("Chibinauts");
      await page.getByRole("button", { name: "Apply", exact: true }).click();
    }
    return page;
  };
  const [host, guest] = await Promise.all([open(), open(true)]);
  await host.getByLabel("Atlas route").selectOption({ label: "The Hanging Line" });
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  const join = async (page, name) => {
    await page.getByLabel("Room code").fill(code);
    await page.getByRole("button", { name, exact: true }).click();
  };
  await join(guest, "Join");
  await output.filter({ hasText: "2/6" }).waitFor();
  await host.click("#startRoom");
  const race = async (page) => {
    await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
    await expect(page.locator("#raceRoom")).toBeHidden();
    await expect(page.locator("#inspectTerrain")).toContainText("Seed 522");
  };
  await race(guest);
  const field = guest.getByLabel("Your crossing");
  await field.fill("equip wheel");
  await field.press("Enter");
  await expect(field).toHaveValue("");
  await guest.addInitScript(() => {
    window.addEventListener("DOMContentLoaded", () => {
      window.recovery.returning = true;
    });
  });
  await guest.reload();
  await guest.waitForFunction(() => window.recovery.completed === 1, null, { timeout: 15000 });
  const resume = guest.getByRole("button", { name: "Resume", exact: true });
  await expect(resume).toBeVisible();
  await expect(guest.locator("#raceRoom output")).toContainText(/P2.*CPU/);
  await expect(guest.locator("#roomHelp")).toContainText("equip wheel");
  await expect(field).toBeHidden();
  await guest.keyboard.press("ArrowLeft");
  assert.equal(await guest.evaluate(() => window.recovery.events), 0);
  await guest.evaluate((code) => {
    const k = `gtfm.match-seat.${code}`;
    const original = sessionStorage.getItem(k);
    window.rotated = () =>
      !!original && !!sessionStorage.getItem(k) && original !== sessionStorage.getItem(k);
  }, code);
  await resume.press("Enter");
  await guest.waitForFunction(() => window.rotated());
  await race(guest);
  await expect(guest.locator("h1")).toContainText("P2");
  // Include any legal builds submitted by the CPU during the reconnect.
  const builds = await host.evaluate(() => window.recovery.builds);
  assert(builds >= 1 && (await host.evaluate(() => window.recovery.restored)));
  await expect(guest.locator("#raceGoal")).toContainText(`Made ${builds} ·`);
  await field.fill("trophy");
  await field.press("Enter");
  await expect(field).toHaveValue("");
  await expect(guest.locator("#raceGoal")).toContainText(`Made ${builds + 1} ·`);
  assert.equal(await guest.evaluate(() => window.recovery.premature), 0);
  const watcher = await open();
  await join(watcher, "Watch");
  await watcher.waitForFunction(() => window.recovery.completed === 1);
  await race(watcher);
  await expect(watcher.locator("h1")).toContainText("Watch");
  assert.equal(await watcher.evaluate(() => window.recovery.events), 0);
  assert.equal(await host.evaluate(() => window.recovery.resumes), 2);
  for (const fault of ["header", "gap", "digest", "bare", "receipt"]) {
    const broken = await open(fault === "digest" || fault === "receipt");
    if (fault === "receipt")
      await broken.evaluate(() => {
        window.recovery.fault = "receipt";
      });
    else
      await host.evaluate((f) => {
        window.recovery.fault = f;
        window.recovery.damaged = false;
      }, fault);
    await join(broken, "Watch");
    await broken
      .locator("#raceRoom output")
      .filter({ hasText: /recover|replay/i })
      .waitFor();
    await expect(broken.locator("#retryRoom")).toBeVisible();
    if (fault !== "receipt") assert(await host.evaluate(() => window.recovery.damaged));
    assert.equal(await broken.evaluate(() => window.recovery.events), 0);
    await broken.close();
  }
  assert.equal(await host.evaluate(() => window.recovery.resumes), 2);
  await expect(host.locator("#raceRoom")).toBeHidden();
  await expect(guest.locator("#raceRoom")).toBeHidden();
  assert.deepEqual(errors, []);
  console.log(
    "G04b",
    sha,
    "P2 reclaimed, Watch caught up, refused bad header, gap, digest, bare commands and invalid receipt",
  );
} finally {
  await browser.close();
  await server?.close();
}
