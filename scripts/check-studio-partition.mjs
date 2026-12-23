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

// A test-owned fourth human stays connected through the provisional finish.
// Hold the real finish acknowledgement until the other two guests and host
// agree. From that instant, return only historical liveness responses.
function delayFourthSeat() {
  let first;
  const trace = { slow: 0, stale: 0, cut: false };
  window.partition = trace;
  const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (bytes) {
    const packet = JSON.parse(new TextDecoder().decode(bytes));
    if (packet[0] === "present") {
      first ??= bytes;
      if (trace.cut) {
        trace.stale++;
        return send.call(this, first);
      }
      setTimeout(() => {
        if (!trace.cut && this.readyState === "open") {
          trace.slow++;
          send.call(this, bytes);
        }
      }, 750);
      return;
    }
    if (packet[0] === "finishAck") {
      window.cutPartition = () => {
        trace.cut = true;
        send.call(this, bytes);
        delete window.cutPartition;
      };
      return;
    }
    return send.call(this, bytes);
  };
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const errors = [];
  async function player(index) {
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", (e) => errors.push(e.name));
    if (index === 3) await page.addInitScript(delayFourthSeat);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    return page;
  }
  const [host, ...guests] = await Promise.all(Array.from({ length: 6 }, (_, i) => player(i)));
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  await Promise.all(
    guests.map(async (page) => {
      await page.getByLabel("Room code").fill(code);
      await page.getByRole("button", { name: "Join", exact: true }).click();
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
    }),
  );
  const [left, right, slow, ...lost] = guests;
  const survivors = [host, left, right, slow];
  await Promise.all(lost.map((page) => page.close()));
  await expect(host.locator("section article").filter({ hasText: "CPU" })).toHaveCount(2);
  await slow.waitForFunction(() => typeof window.cutPartition === "function", null, {
    timeout: 115000,
  });
  await Promise.all(
    survivors.map((page) => expect(page.locator("p[role=status]")).toContainText("Provisional")),
  );
  await expect(host.locator("#go")).toBeDisabled();
  const start = performance.now();
  await slow.evaluate(() => window.cutPartition());
  await Promise.all(
    survivors.map(async (page) => {
      await page.waitForFunction(
        () =>
          document.querySelector("#raceRecap") ||
          document.querySelector("p[role=status]")?.textContent.includes("Settled"),
        null,
        { timeout: 13000 },
      );
      assert(performance.now() - start <= 13000);
      assert.equal(
        await page.locator("#raceRecap").count(),
        1,
        "A minority must stop without settling",
      );
      await expect(page.locator("#raceRecap")).toContainText("No settled rounds");
      assert(!(await page.getByRole("button", { name: "Copy match" }).isVisible()));
    }),
  );
  const trace = await slow.evaluate(() => window.partition);
  assert(trace.slow > 0 && trace.stale > 0 && trace.cut);
  assert.deepEqual(errors, []);
  console.log(
    "G06c2",
    sha,
    "two lost, one silent after delayed receipt, no settlement, stopped in",
    Math.round(performance.now() - start),
    "ms",
  );
} finally {
  await browser.close();
  await server?.close();
}
