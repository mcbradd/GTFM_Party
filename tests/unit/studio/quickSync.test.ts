import assert from "node:assert/strict";
import test from "node:test";
import { pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickOrders } from "../../../src/games/edition/maker/orders.ts";
import { quickLog, quickReplica } from "../../../src/games/edition/online/quickSync.ts";

const head = {
  game: "ABCDEF",
  seed: 11,
  epoch: 3,
  match: 1,
  members: [1, 2, 3, 4, 5, 6],
  build: "build1",
};
const stage = await pinFerry();

test("G27d2 a late Watch replays the same public spring and exits without the rejected draft", async () => {
  const log = quickLog(head);
  const host = quickOrders(stage, head.seed, [0], 100);
  const watch = quickReplica(stage, head);
  try {
    for (let i = 0; i < 3600; i++) {
      const frame = host.frame();
      if (frame?.phase === "make" && i < 3) {
        const action =
          i === 2
            ? "go"
            : { phrase: i ? "spring" : "my-secret-draft", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
        assert.equal(
          host.submit(
            frame,
            { seat: 0, seq: i + 1, tick: i, input: { axis: 0, jump: false }, action },
            100 + ((i + 12) * 1000) / 60,
          ),
          "pending",
        );
      }
      const step = await host.advance(host.due());
      assert(step);
      log.record(step);
      if (host.read().phase === "result") break;
    }
    let pages = 0;
    while (watch.length < log.length) {
      const page = log.page(watch.length);
      assert(page);
      assert(!JSON.stringify(page).includes("my-secret-draft"));
      assert(Buffer.byteLength(JSON.stringify(page)) < 12000);
      await watch.consume(JSON.parse(JSON.stringify(page)));
      pages++;
    }
    assert(pages > 1);
    assert.equal(watch.digest, log.digest);
    assert.equal(watch.read().phase, "result");
    assert.deepEqual(watch.read().ledger, host.read().ledger);
    assert.deepEqual(watch.read().run, host.read().run);
    assert.equal(watch.read().ledger.receipts[0].points[0], -5);
  } finally {
    host.dispose();
    watch.dispose();
  }
});
test("G27d2 any gap, altered command, wrong room or corrupt digest stops before application", async () => {
  const log = quickLog(head);
  const host = quickOrders(stage, head.seed, [0], 100);
  for (let i = 0; i < 4; i++) {
    const step = await host.advance(host.due());
    assert(step);
    log.record(step);
  }
  host.dispose();
  const first = log.page(0, 2);
  const next = log.page(2, 2);
  assert(first && next);
  const guest = quickReplica(stage, head);
  try {
    await assert.rejects(guest.consume(next));
    await assert.rejects(guest.consume({ ...first, digest: first.digest ^ 1 }));
    const changed = structuredClone(first);
    changed.rows[0] = [0, 1, 2, []];
    await assert.rejects(guest.consume(changed));
    assert.equal(guest.length, 0);
    await guest.consume(first);
    await assert.rejects(guest.consume(first));
    assert.equal(guest.length, 2);
    await guest.consume(next);
    assert.equal(guest.length, 4);
  } finally {
    guest.dispose();
  }
  for (const h of [
    { epoch: 4 },
    { build: "other" },
    { game: "ZZZZZZ" },
    { seed: 12 },
    { match: 2 },
    { members: [1, 2, 3, 4, 5, 7] },
  ]) {
    const other = quickReplica(stage, { ...head, ...h });
    try {
      await assert.rejects(other.consume(first));
      assert.equal(other.length, 0);
    } finally {
      other.dispose();
    }
  }
});
