import assert from "node:assert/strict";
import test from "node:test";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickGuest } from "../../../src/games/edition/online/quickGuest.ts";
import { quickHost } from "../../../src/games/edition/online/quickHost.ts";
import type { QuickPeersView } from "../../../src/games/edition/online/quickPeers.ts";
import { quickResult } from "../../../src/games/edition/online/quickResult.ts";

const stage = await pinFerry();
const active = [1, 2, 3, 4, 5, 6];
function view(seat: number | null): QuickPeersView {
  return {
    seat,
    host: seat === 0,
    review: false,
    membership: seat === null ? 7 : seat + 1,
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
    watchers: 1,
    canResume: false,
  };
}
test("G27d3b fresh and late replay agree with host, next maker and lost heartbeat", async () => {
  let now = 0;
  const clocks = { now: () => now, reply: () => {} };
  const voters = [2, 3, 4, 5].map((i) => quickResult(view(i), 0));
  const out: Array<[number, unknown]> = [];
  const host = quickHost(stage, {
    ...clocks,
    room: () => view(0),
    send: (m, data) => {
      out.push([m, structuredClone(data)]);
      return true;
    },
    admit: () => false,
  });
  const guest = quickGuest(stage, {
    ...clocks,
    room: () => view(1),
    send: (data) => host.receive(1, 2, data),
  });
  const watch = quickGuest(stage, {
    ...clocks,
    now: () => Math.max(now, 41000),
    room: () => view(null),
    send: () => assert.fail("Watch spoke"),
  });
  for (let i = 1; i <= 5; i++) host.connect(i, i + 1);
  let last = 0;
  let sawPending = false;
  try {
    for (let i = 0; i < 540; i++) {
      now = i * 100;
      if (i === 410) host.connect(null, 7);
      await host.pump();
      for (const [m, data] of out.splice(0)) {
        if (m === 2) guest.receive(data);
        else if (m === 7) watch.receive(data);
        else {
          const vote = voters[m - 3];
          const row = host.read().ledger.receipts[0];
          if (row && !vote.read().pending && !vote.read().recap.receipts.length)
            vote.offer(1, row, now);
          const ack = vote.receive(0, data, now);
          if (ack) host.receive(m - 1, m, ack);
        }
      }
      await guest.pump();
      if (i >= 410) await watch.pump();
      if (i === 0) assert(host.input({ axis: 0, jump: false }, "go"));
      const current = guest.read();
      if (current?.phase === "run" && current.run)
        guest.input(ferryRoute(current.run.riders[1], false));
      if (host.read().phase === "result" && !host.settled()) {
        sawPending = true;
        assert.equal(host.read().tick, 0);
        assert.equal(host.recap().receipts.length, 0);
      }
      if (host.read().contest === 1) {
        last = i;
        break;
      }
    }
    assert(sawPending && last);
    assert.equal(host.recap().receipts.length, 1);
    assert.equal(host.recap().receipts[0].points[1], 5);
    assert.deepEqual(guest.recap(), host.recap());
    assert.deepEqual(watch.recap(), host.recap());
    assert.equal(guest.read()?.contest, 1);
    assert(!watch.input({ axis: 0, jump: false }, "go"));
    now += 5100;
    await assert.rejects(guest.pump());
    assert.deepEqual(guest.recap(), host.recap());
  } finally {
    host.dispose();
    guest.dispose();
    watch.dispose();
  }
});
test("G27d3b mismatched first clock fails and no commands leave review", async () => {
  const guest = quickGuest(stage, {
    now: () => 10,
    reply: () => {},
    room: () => ({ ...view(1), review: true, controllers: [1, 0, 3, 4, 5, 6] }),
    send: () => assert.fail("Review input"),
  });
  try {
    guest.receive({ kind: "quickBegin", match: 1 });
    assert(!guest.input({ axis: 1, jump: false }));
    await assert.rejects(async () => {
      guest.receive({ kind: "quickClock", match: 1, offset: 0, digest: -1, frame: null, now: 10 });
      await guest.pump();
    });
  } finally {
    guest.dispose();
  }
});

test("G28g all five guests see each sealed Run tick without a batching delay", async () => {
  let now = 0;
  const clocks = { now: () => now, reply: () => {} };
  const host = quickHost(stage, {
    ...clocks,
    room: () => view(0),
    send: (m, data) => {
      guests[m - 2].receive(structuredClone(data));
      return true;
    },
    admit: () => false,
  });
  const guests = [1, 2, 3, 4, 5].map((seat) =>
    quickGuest(stage, {
      ...clocks,
      room: () => view(seat),
      send: (data) => host.receive(seat, seat + 1, data),
    }),
  );
  try {
    for (let seat = 1; seat <= 5; seat++) host.connect(seat, seat + 1);
    let checked = 0;
    for (let i = 0; i < 240 && checked < 60; i++) {
      now = (i * 1000) / 60;
      await host.pump();
      for (const guest of guests) await guest.pump();
      if (!i) assert(host.input({ axis: 0, jump: false }, "go"));
      const state = host.read();
      if (state.phase !== "run") continue;
      for (const guest of guests) {
        assert.equal(guest.read()?.phase, "run");
        assert.equal(guest.read()?.tick, state.tick);
      }
      checked++;
    }
    assert.equal(checked, 60);
  } finally {
    for (const guest of guests) guest.dispose();
    host.dispose();
  }
});
