import assert from "node:assert/strict";
import test from "node:test";
import { pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickGuest } from "../../../src/games/edition/online/quickGuest.ts";
import { quickHost } from "../../../src/games/edition/online/quickHost.ts";
import type { QuickPeersView } from "../../../src/games/edition/online/quickPeers.ts";
import { type QuickFrame, quickSample } from "../../../src/games/edition/online/quickWire.ts";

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

// G28b reaches the spring site on foot. Consecutive ticks exercise both
// directions of the private channel with a different G09 winner.
for (const tick of [485, 486]) {
  test(`H31a six equal spring claims at tick ${tick} reveal only the winning seat`, async () => {
    let now = 0;
    let frame: QuickFrame | undefined;
    const replies = Array.from({ length: 7 }, () => [] as string[]);
    const adapter = (seat: number | null) => ({
      room: () => view(seat),
      now: () => now,
      reply: (reason: string) => replies[seat ?? 6].push(reason),
    });
    const remote: ReturnType<typeof quickGuest>[] = [];
    const host = quickHost(stage, {
      ...adapter(0),
      admit: () => false,
      send(m, data) {
        if (data && typeof data === "object" && "kind" in data) {
          if (data.kind === "quickClock" && "frame" in data) frame = data.frame as QuickFrame;
          if (data.kind === "quickReply") {
            assert.notEqual(m, 7);
            assert.deepEqual(Object.keys(data).sort(), ["kind", "match", "offset", "reason"]);
          } else assert(!JSON.stringify(data).includes("claimed:"));
        }
        remote[m - 2].receive(structuredClone(data));
        return true;
      },
    });
    try {
      for (const seat of [1, 2, 3, 4, 5, null]) {
        const m = view(seat).membership;
        host.connect(seat, m);
        remote.push(
          quickGuest(stage, {
            ...adapter(seat),
            send(data) {
              assert(seat !== null);
              host.receive(seat, m, data);
            },
          }),
        );
      }
      const racers = [host, ...remote.slice(0, 5)];
      const input = { axis: 1, jump: false };
      let submitted = false;
      for (; now < 13000; now += 16) {
        await host.pump();
        for (const peer of remote) await peer.pump();
        if (!now) assert(host.input(input, "go"));
        if (frame?.phase !== "run") continue;
        const claim: boolean = !submitted && quickSample(frame, now) === tick;
        if (claim) {
          submitted = true;
          for (const row of replies) row.length = 0;
        }
        for (const racer of racers) {
          const sent: boolean = racer.input(
            input,
            claim ? { phrase: "spring", x: 50176, y: 26112, turn: 0 } : undefined,
          );
          if (claim) assert(sent);
        }
        if (host.read().tick > tick && remote[5].read()?.tick === host.read().tick) break;
      }
      assert(submitted);
      const state = host.read();
      assert(state.run);
      const winner = tick % 6;
      assert.equal(state.run.edits.length, 1);
      assert.deepEqual(
        state.run.seats.map((s) => s.spent),
        active.map((_, s) => Number(s === winner)),
      );
      for (const peer of remote) assert.deepEqual(peer.read(), state);
      assert.deepEqual(replies[6], []);
      assert.deepEqual(
        replies.slice(0, 6),
        active.map((_, s) => [s === winner ? "accepted" : `claimed:P${winner + 1}`]),
      );
    } finally {
      host.dispose();
      for (const peer of remote) peer.dispose();
    }
  });
}
