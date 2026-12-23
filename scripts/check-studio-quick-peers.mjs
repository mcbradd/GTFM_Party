import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { build, preview } from "vite";

const root = "test-results/quick-peers";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html>
<script type="module">
import {quickPeers} from "../../src/games/edition/online/quickPeers.ts";
window.openRoom=(options)=>{
  window.events=[];window.received=[];window.error="";window.lost=false;
  window.room=quickPeers({...options,change(v){window.view=v},data(...args){received.push(args)},
  fail(message){window.error=message},lost(){window.lost=true},connected(...args){events.push(args)}});
};
</script>`,
);
const config = { root, configFile: false, logLevel: "error", build: { target: "esnext" } };
const revision = "a".repeat(40);
for (const product of ["GTFM_Party", "Chibinauts"]) {
  const metadata =
    product === "GTFM_Party" ? { sha: revision } : { sha: "b".repeat(40), upstream: revision };
  await build({
    ...config,
    base: `/${product}/`,
    define: { __BUILD__: JSON.stringify({ ...metadata, product }) },
    build: { ...config.build, outDir: `dist/${product}` },
  });
}
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4192, strictPort: true },
});
const browser = await chromium.launch({ args: ["--disable-background-timer-throttling"] });
try {
  const errors = [];
  const pages = [];
  async function open(mode, code, extra = {}) {
    const page = await browser.newPage();
    pages.push(page);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      server.resolvedUrls.local[0] + (pages.length % 2 ? "GTFM_Party/" : "Chibinauts/"),
    );
    await page.evaluate((opts) => window.openRoom(opts), { mode, code, seed: 0, ...extra });
    await page.waitForFunction(() => window.view?.connected || window.error);
    return page;
  }
  const check = async (page) => {
    const error = await page.evaluate(() => window.error);
    assert(!error, error);
  };
  const read = (page) => page.evaluate(() => window.room.read());
  const host = await open("host");
  await check(host);
  const { code, epoch } = await read(host);
  assert.match(code, /^[A-Z]{6}$/);
  assert(epoch > 0);
  const wrong = await open("join", code, { build: "c".repeat(40) });
  assert.match(await wrong.evaluate(() => window.error), /build/i);
  const guests = await Promise.all(Array.from({ length: 5 }, () => open("join", code)));
  const watch = await open("watch", code);
  for (const page of [...guests, watch]) {
    await check(page);
    const view = await read(page);
    assert.equal(view.seed, 0);
    assert.equal(view.epoch, epoch);
    assert.equal(view.build, revision);
  }
  const extra = await open("join", code);
  assert.match(await extra.evaluate(() => window.error), /six|full/i);
  assert.equal(await host.evaluate(() => room.start()), false);
  assert.equal(await watch.evaluate(() => room.ready() || room.send(["fake"])), false);
  for (const page of [host, ...guests]) assert(await page.evaluate(() => room.ready()));
  await host.waitForFunction(() => view.ready.every(Boolean));
  assert(await host.evaluate(() => room.start()));
  for (const page of [...guests, watch]) await page.waitForFunction(() => view.started);
  const first = await read(host);
  assert.equal(first.watchers, 1);
  for (const page of guests)
    assert(await page.evaluate(() => room.send({ test: "guest", seat: 0 })));
  await host.waitForFunction(() => received.length === 5);
  const inbound = await host.evaluate(() => received);
  assert.deepEqual(inbound.map(([seat]) => seat).sort(), [1, 2, 3, 4, 5]);
  for (const [seat, member] of inbound) assert.equal(member, first.controllers[seat]);
  assert.equal(await host.evaluate(() => room.send("x".repeat(16500))), false);
  assert(await host.evaluate(() => room.send(["frame", "x".repeat(12000)])));
  for (const page of [...guests, watch])
    await page.waitForFunction(() => received[0]?.[2][0] === "frame");
  const back = guests[0];
  const { seat } = await read(back);
  await back.evaluate(() => room.close(false));
  await host.waitForFunction((i) => view.controllers[i] === 0, seat);
  await back.reload();
  await back.evaluate((c) => window.openRoom({ mode: "join", code: c }), code);
  await back.waitForFunction(() => window.view?.review || window.error);
  await check(back);
  assert.equal(await back.evaluate(() => room.ready() || room.send(["too early"])), false);
  const binding = await read(back);
  assert.equal(binding.seat, seat);
  assert(binding.membership > first.members[seat]);
  assert(
    await host.evaluate((m) => room.sendTo(m, ["replay"]) && room.admit(m), binding.membership),
  );
  await back.waitForFunction(() => view.canResume && received[0]?.[2][0] === "replay");
  assert(await back.evaluate(() => room.ready()));
  await back.waitForFunction(() => !view.review);
  await host.waitForFunction(([i, m]) => view.controllers[i] === m, [seat, binding.membership]);
  assert.deepEqual((await read(host)).members, first.members);
  assert(await back.evaluate(() => room.send(["again"])));
  await host.waitForFunction(() => received.length === 6);
  assert.deepEqual(await host.evaluate(() => received.at(-1)), [
    seat,
    binding.membership,
    ["again"],
  ]);
  await back.evaluate(() => room.close());
  await host.waitForFunction((i) => view.controllers[i] === 0, seat);
  await host.evaluate(() => room.close());
  for (const page of [...guests.slice(1), watch])
    await page.waitForFunction(() => window.lost, undefined, { timeout: 12500 });
  assert.deepEqual(errors, []);
  console.log(
    "Quick: six bound mixed-build clients, Watch, seventh and wrong-build denial, CPU cover, ordered private recovery, Resume and host loss",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
