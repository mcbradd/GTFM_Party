// Optional network diagnostic. Uses real PeerJS signaling and independent WebRTC clients.
import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
const vite = await createServer({ server: { host: "127.0.0.1", port: 5197, strictPort: true } });
await vite.listen();
const browser = await chromium.launch({ args: ["--disable-background-timer-throttling"] });
try {
  async function connect(code, watch = false, page = null) {
    const client = page ?? (await browser.newPage());
    if (!page) {
      client.on("pageerror", (e) => console.error(e));
      client.on("console", (msg) => {
        if (msg.type() === "error") console.error(msg.text());
      });
      const blank = vite.resolvedUrls.local[0] + "network-diagnostic";
      await client.route(blank, (route) =>
        route.fulfill({ contentType: "text/html", body: '<link rel="icon" href="data:,">' }),
      );
      await client.goto(blank);
    }
    return [
      client,
      await client.evaluate(
        async ({ code, watch }) => {
          await import("/Chibinauts/@vite/env");
          const mod = await import("/Chibinauts/src/chibinauts/rooms.ts");
          return new Promise((resolve) => {
            window.events = [];
            window.roomErrors = [];
            const handlers = {
              ready: (id, seat) => resolve({ id, seat }),
              players: (seats, observers) => (window.roster = [seats, observers]),
              message: (seat, payload) => window.events.push([seat, payload]),
              error(reason) {
                window.roomErrors.push(reason);
                resolve({ reason });
              },
            };
            window.room = code ? mod.joinRoom(code, watch, handlers) : mod.hostRoom(handlers);
          });
        },
        { code, watch },
      ),
    ];
  }
  const [host, result] = await connect();
  assert.equal(result.seat, 0, JSON.stringify(result));
  const { id } = result;
  assert.match(id, /^[A-Z]{4}$/);
  const peers = await Promise.all([...Array(5)].map(() => connect(id)));
  console.log(
    "Joined",
    peers.map((p) => p[1].seat),
  );
  assert.deepEqual(peers.map((p) => p[1].seat).sort(), [1, 2, 3, 4, 5]);
  const [watcher, obs] = await connect(id, true);
  assert.equal(obs.seat, null);
  assert.match((await connect(id))[1].reason, /reserved/);
  await host.waitForFunction(() => window.roster[1] === 1);
  await watcher.evaluate(() => window.room.send("spoof"));
  await Promise.all(
    peers.map(([page, { seat }]) => page.evaluate((n) => window.room.send(n), seat)),
  );
  await host.waitForFunction(() => window.events.length >= 5);
  assert.deepEqual(
    await host.evaluate(() => window.events.sort()),
    [1, 2, 3, 4, 5].map((n) => [n, n]),
  );
  await host.evaluate(() => window.room.broadcast("w".repeat(32768)));
  for (const page of [watcher, ...peers.map(([p]) => p)]) {
    await page.waitForFunction(() => window.events.length > 0);
    assert.equal(await page.evaluate(() => window.events[0][1].length), 32768);
  }
  const [page, { seat }] = peers[2];
  await page.evaluate(() => window.room.close());
  await host.waitForFunction(() => window.roster[0].length === 5);
  assert.match((await connect(id))[1].reason, /reserved/);
  assert.equal((await connect(id, false, page))[1].seat, seat);
  await host.waitForFunction(() => window.roster[0].length === 6);
  console.log("Six seats, read-only Watch, full room, state delivery and rejoin passed");
} finally {
  await browser.close();
  await vite.close();
}
