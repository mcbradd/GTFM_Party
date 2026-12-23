import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4181),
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
// Keep only the six public movement masks actually applied by the host.
// Never retain user input packets, drafts, invitation data or peer IDs.
function observe() {
  const send = RTCDataChannel.prototype.send;
  const masks = { ever: [0, 0, 0, 0, 0, 0], held: [], ticks: 0 };
  window.steering = masks;
  RTCDataChannel.prototype.send = function (bytes) {
    const frame = JSON.parse(new TextDecoder().decode(bytes));
    if (frame[0] === "diff" && frame[2][0] === "step") {
      masks.held = frame[2].slice(3).map((row) => row[0] & 255);
      for (let i = 0; i < 6; i++) masks.ever[i] |= masks.held[i];
      masks.ticks = frame[1].tick;
    }
    return send.call(this, bytes);
  };
}
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const moves = ["b", "c", "g", "h", "n", "ArrowRight"];
  const actions = ["m", "o", "p", "t", "u", "Home"];
  const pages = await Promise.all(
    moves.map(async (move, index) => {
      const p = await browser.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      if (!index) await p.addInitScript(observe);
      const bundle = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      await p.goto(new URL(`?online&rev=${sha}`, site).href);
      assert((await (await bundle).text()).includes(sha));
      await p.locator("#homeSettings").click();
      const options = p.locator("#displaySettings");
      if (index === 5) await options.getByLabel("Letter and number shortcuts").uncheck();
      else
        for (const [command, value] of [
          ["right", move],
          ["action", actions[index]],
          ["device", "1"],
        ]) {
          await options.getByLabel("Race command").selectOption(command);
          await options.getByLabel("Shortcut key").selectOption(value);
        }
      await options.getByRole("button", { name: "Apply", exact: true }).click();
      await expect(options).toHaveCount(0);
      await p.reload();
      await p.locator("#raceRoom").waitFor();
      return p;
    }),
  );
  const [host, ...guests] = pages;
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output").filter({ hasText: "Share code" });
  await output.waitFor();
  const code = (await output.innerText()).split(" ")[2];
  await Promise.all(
    guests.map(async (p) => {
      await p.getByLabel("Room code").fill(code);
      await p.getByRole("button", { name: "Join", exact: true }).click();
    }),
  );
  await Promise.all(
    pages.map(async (p, i) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      await expect(p.locator('button[title^="Next action ("]')).toHaveAttribute(
        "title",
        `Next action (${i === 5 ? "Page Down" : "1"}) · Previous action (Shift+Page Down)`,
      );
      await p.locator("#raceScores").click();
      await expect(p.locator("#personalBuilds")).toContainText(
        `${i === 5 ? "Home" : actions[i].toUpperCase()} activate`,
      );
      await p.locator("#raceScores").click();
      const field = p.getByLabel("Your crossing");
      await field.pressSequentially("bcdghnmoptue");
      await expect(field).toHaveValue("bcdghnmoptue");
      await field.press("Escape");
      await p.keyboard.press("d");
      await p.keyboard.press("e");
    }),
  );
  const settle = async () => {
    const tick = await host.evaluate(() => window.steering.ticks);
    await host.waitForFunction((t) => window.steering.ticks > t + 50, tick);
  };
  await settle();
  assert.deepEqual(await host.evaluate(() => window.steering.ever), Array(6).fill(0));
  await Promise.all(pages.map((p, i) => p.keyboard.down(moves[i])));
  await host.waitForFunction(
    () => window.steering.held.length === 6 && window.steering.held.every((n) => n === 2),
  );
  await Promise.all(
    pages.map(async (p, i) => {
      await p.keyboard.up(moves[i]);
      await p.keyboard.press(actions[i]);
    }),
  );
  await host.waitForFunction(() => window.steering.ever.every((n) => n === 18));
  await settle();
  assert.deepEqual(await host.evaluate(() => window.steering.held), Array(6).fill(0));
  assert.deepEqual(errors, []);
  console.log(
    "H15b",
    sha,
    "six independent key maps, prompts, private typing, movement, activation and neutral release",
  );
} finally {
  await browser.close();
  await server?.close();
}
