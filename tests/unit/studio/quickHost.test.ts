import assert from "node:assert/strict";
import test from "node:test";
import { pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickHost } from "../../../src/games/edition/online/quickHost.ts";
import type { QuickPeersView } from "../../../src/games/edition/online/quickPeers.ts";
import { quickSender } from "../../../src/games/edition/online/quickWire.ts";

const stage = await pinFerry();
const active = [1, 2, 3, 4, 5, 6];
const room: QuickPeersView = {
  seat: 0,
  host: true,
  review: false,
  membership: 1,
  code: "ABCDEF",
  game: "ABCDEF",
  build: "test",
  connected: true,
  seed: 1,
  epoch: 1,
  ready: active.map(Boolean),
  members: active,
  controllers: active.slice(),
  started: true,
  watchers: 0,
  canResume: false,
};
test("G27d3a only the current controller can spend an order. Stop at minority", async () => {
  let now = 0;
  const v = structuredClone(room);
  const reply: string[] = [];
  const messages: string[] = [];
  const host = quickHost(stage, {
    now: () => now,
    room: () => v,
    send: (_, m) => {
      messages.push(JSON.stringify(m));
      return true;
    },
    admit: () => true,
    reply: (m) => reply.push(m),
  });
  try {
    host.connect(null, 7);
    await host.pump();
    const fake = quickSender(v)(
      { match: 1, phase: "make", contest: 0, seed: 1, startMs: 0 },
      0,
      { axis: 0, jump: false },
      "go",
    );
    host.receive(0, 7, fake);
    host.receive(1, 2, fake);
    now = 350;
    await host.pump();
    assert.equal(host.read().phase, "make");
    assert(
      host.input({ axis: 0, jump: false }, { phrase: "never-share", x: 50176, y: 26112, turn: 0 }),
    );
    now += 340;
    await host.pump();
    assert.equal(reply.length, 1);
    assert(!messages.join("").includes("never-share"));
    v.controllers[5] = 0;
    await host.pump();
    v.controllers[4] = v.controllers[3] = 0;
    await assert.rejects(host.pump());
    assert.equal(host.input({ axis: 0, jump: false }, "go"), false);
    assert.equal(host.recap().receipts.length, 0);
  } finally {
    host.dispose();
  }
});
test("G27d3a Solo has no remote quorum. Six makers, 300 visible result ticks and rematch", async () => {
  let now = 0;
  const members = [1, 0, 0, 0, 0, 0];
  const host = quickHost(stage, {
    now: () => now,
    room: () => ({ ...room, members, controllers: members }),
    send: () => false,
    admit: () => false,
    reply: () => {},
  });
  try {
    await host.pump();
    assert(host.input({ axis: 0, jump: false }, "go"));
    for (let i = 0; i < 2900 && host.read().phase !== "complete"; i++) {
      now += 180;
      await host.pump();
    }
    assert.equal(host.read().phase, "complete");
    assert.equal(host.recap().receipts.length, 6);
    assert(host.rematch());
    assert.equal(host.read().match, 2);
    assert.equal(host.read().ledger.receipts.length, 0);
    assert.equal(host.recap().receipts.length, 0);
  } finally {
    host.dispose();
  }
});
