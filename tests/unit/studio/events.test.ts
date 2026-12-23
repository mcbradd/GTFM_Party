import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  type EventBinding,
  type EventFrame,
  eventReceiver,
  eventSender,
  validMask,
} from "../../../src/games/edition/online/events.ts";

const binding: EventBinding = {
  game: "ABCDEF",
  mode: "Race",
  shareItems: true,
  epoch: 2,
  membership: 3,
  seat: 2,
};
const frame: EventFrame = {
  round: 1,
  phase: "race",
  seed: 36,
  tick: 20,
  bounds: { left: -2000, right: 4000, ceiling: -2200, riverbed: 510 },
};
const keys = ["keys", 1, 1, 20, 19, 3.75];
const build = ["buildCrossing", 1, "floating drum"];
const send = (packet: unknown[] = keys) => {
  const wire = eventSender(binding)(frame, packet);
  assert(wire);
  return wire;
};

test("G02a C01 tick 2399 routes a Quick claim to seat 2 and replays its original decision once", () => {
  const examples = JSON.parse(readFileSync("docs/studio/fixtures/v1.json", "utf8")).cases;
  const row = examples.find((item: { id: string }) => item.id === "new-claim").example;
  const session = { ...binding, mode: row.mode, seat: row.seat, epoch: row.currentEpoch };
  const clock = { ...frame, tick: row.tick };
  const packet = [row.action, frame.round, row.target];
  const encode = eventSender(session, row.last);
  const wire = encode(clock, packet);
  assert(wire);
  const accept = eventReceiver<string>(session, row.last);
  const applied: unknown[] = [];
  const sink = (seat: number, request: unknown[]) => {
    applied.push([seat, request]);
    return "accepted";
  };
  const original = { seq: row.seq, decision: "accepted", duplicate: false };
  assert.deepEqual(accept(clock, wire, sink), original);
  assert.deepEqual(accept(clock, structuredClone(wire), sink), { ...original, duplicate: true });
  wire[13] = ["claim", frame.round, "another"];
  assert.equal(accept(clock, wire, sink), undefined);
  assert.deepEqual(applied, [[row.seat, packet]]);
  assert.equal(encode({ ...clock, tick: 2400 }, packet), undefined);
});

test("G02a forged headers, unbound guest roles, clock skew and control lookalikes cannot spend sequence", () => {
  const receive = eventReceiver(binding);
  const edits: [number, unknown][] = [
    [0, "Event"],
    [1, "1"],
    [1, 2],
    [2, "OTHER"],
    [3, "Sandbox"],
    [4, 1],
    [4, false],
    [5, 1],
    [6, 2],
    [7, 1],
    [7, 0],
    [8, 0],
    [9, "ready"],
    [10, 37],
    [11, 21],
    [11, -1],
    [11, 19],
    [12, 0],
    [12, 1.25],
    [12, 2 ** 32],
    [12, NaN],
  ];
  const valid = send();
  const malformed: unknown[] = [
    null,
    {},
    [...valid, 0],
    valid.slice(0, -1),
    ...edits.map(([index, value]) => valid.with(index, value)),
  ];
  for (const invalid of [
    ["keys", 1, NaN, 20, 0, 0],
    ["keys", 1, 512, 20, 20, 1],
    ["keys", 1, 0, 20, 21, 0],
    ["keys", 1, 3, 20, 19, Infinity],
    ["keys", 1, 1, 20, 18, -1],
    ["keys", 1, 1, 19, 18, 0],
    ["keys", 1, 1, 20, 0],
    [...keys, 3],
    ["keys", 0, 0, 20, 0, 0],
    ["step", 1, []],
    ["claim", 1, "drum"],
    ["seat", 2],
    ["depart"],
    ["echo", 1, 123, 1, 1],
    ["buildCrossing", 1, "log", 1],
    ["buildCrossing", 1, ""],
    ["buildCrossing", 1, "x".repeat(65)],
    ["buildCrossing", 1, "log", [0, 0]],
    ["buildCrossing", 1, { text: "log" }],
  ]) {
    malformed.push(valid.with(13, invalid));
    assert.equal(eventSender(binding)(frame, invalid), undefined);
  }
  for (const event of malformed)
    assert.equal(
      receive(frame, event, () => assert.fail("invalid command applied")),
      undefined,
    );
  assert.equal(receive(frame, valid, () => {})?.seq, 1);
  assert.equal(
    eventReceiver({ ...binding, membership: 4 })(frame, valid, () => assert.fail()),
    undefined,
  );
  for (const seat of [-1, 0, 6, 1.5])
    assert.equal(eventSender({ ...binding, seat })(frame, keys), undefined);
  assert(validMask(0x3ff001ff));
  assert(!validMask(0x40000000));
});

test("G02a lost packets cannot advance the window or apply twice, old decisions expire", () => {
  const encode = eventSender(binding),
    accept = eventReceiver<number>(binding);
  const a = encode(frame, keys),
    b = encode(frame, build);
  assert(a && b);
  let calls = 0;
  const sink = () => ++calls;
  const refusals: string[] = [];
  assert.equal(
    accept(frame, b, sink, (r) => refusals.push(r)),
    undefined,
  );
  assert.deepEqual(refusals, ["gap"]);
  assert.equal(accept(frame, a, sink)?.decision, 1);
  assert.equal(accept(frame, b, sink)?.decision, 2);
  assert.equal(accept(frame, b, sink)?.decision, 2);
  for (let i = 0; i < 64; i++) assert(accept(frame, encode(frame, keys), sink));
  assert.equal(accept(frame, a, sink), undefined);
  assert.equal(calls, 66);
});

test("G02a Ready inputs tolerate fractional timestamps, release and rematch do not stall", () => {
  const ready: EventFrame = { ...frame, phase: "ready", tick: 0 };
  const encode = eventSender(binding),
    accept = eventReceiver(binding);
  const readyPacket = encode(ready, ["keys", 1, 16, 0, 0, 0]);
  const late = encode(ready, build);
  const log: unknown[] = [];
  const sink = (seat: number, packet: unknown[]) => {
    log.push([seat, packet]);
  };
  assert(accept(ready, readyPacket, sink));
  const refused: string[] = [];
  assert.equal(
    accept(frame, late, sink, (r) => refused.push(r)),
    undefined,
  );
  assert.deepEqual(refused, ["stale"]);
  assert.equal(accept(frame, encode(frame, keys), sink)?.seq, 1);
  const delayed = { ...frame, tick: 80 };
  assert.equal(accept(delayed, encode(frame, keys), sink), undefined);
  assert(accept(delayed, encode(frame, ["keys", 1, 0, 20, 20, 22.5]), sink));
  const rematch = { ...frame, round: 7 };
  assert.equal(accept(rematch, encode(rematch, ["buildCrossing", 7, "crate"]), sink)?.seq, 1);
  assert.equal(log.length, 4);
});

test("G02a Sandbox placement uses authoritative bounds with private refusals and no sequence loss", () => {
  const game = { ...binding, mode: "Sandbox" as const, game: "0021" };
  const encode = eventSender(game),
    accept = eventReceiver(game);
  const refused: string[] = [];
  for (const point of [[4001, 0], [0, 511], [0, -2201], [0, null], [NaN, 4], [7], [1, 2, 3]]) {
    assert.equal(
      encode(frame, [...build, point], (r) => refused.push(r)),
      undefined,
    );
  }
  assert.deepEqual(refused, Array(7).fill("invalid"));
  const packet = [...build, [4000, 510]];
  const wire = encode(frame, packet);
  assert(wire);
  assert.equal(
    accept(frame, wire.with(13, [...build, [4001, 0]]), () => assert.fail()),
    undefined,
  );
  let result: unknown;
  assert.equal(
    accept(frame, wire, (seat, payload) => {
      result = [seat, payload];
    })?.seq,
    1,
  );
  assert.deepEqual(result, [2, packet]);
});

test("G02a a retired connection and caller mutations cannot transplant a command to another seat", () => {
  const context = { ...binding };
  const encode = eventSender(context);
  const accept = eventReceiver(context);
  const packet = encode(frame, keys);
  assert(packet);
  context.seat = 4;
  context.membership = 5;
  assert.equal(
    eventReceiver(context)(frame, packet, () => assert.fail()),
    undefined,
  );
  const received: number[] = [];
  accept(frame, packet, (seat) => {
    received.push(seat);
  });
  assert.deepEqual(received, [2]);
  assert.deepEqual(encode(frame, keys)?.slice(6, 8), [3, 2]);
});

test("G02a expired builds are refused privately once without stalling fresh input", () => {
  const encode = eventSender(binding);
  const accept = eventReceiver(binding);
  const sent = encode(frame, build);
  const delayed = { ...frame, tick: 80 };
  const refused: unknown[] = [];
  for (let attempt = 0; attempt < 2; attempt++)
    assert.equal(
      accept(
        delayed,
        sent,
        () => assert.fail(),
        (why, round) => refused.push([why, round]),
      ),
      undefined,
    );
  assert.deepEqual(refused, [["stale", 1]]);
  assert.equal(accept(delayed, encode(delayed, build), () => {})?.seq, 2);
  assert.equal(eventSender(binding, 0xffff_ffff)(frame, keys), undefined);
});

test("G02b Sandbox accepts the 128-character list editor but Race retains its shorter limit", () => {
  const sandbox = { ...binding, mode: "Sandbox" as const, game: "0021" };
  const encode = eventSender(sandbox);
  const receive = eventReceiver(sandbox);
  const phrase = "red tiny light crate, green tiny light crate, blue tiny light crate";
  for (const word of [phrase, "a".repeat(128)]) {
    const request = ["buildCrossing", frame.round, word];
    const wire = encode(frame, request);
    assert(wire);
    assert(receive(frame, wire, (_seat, packet) => assert.deepEqual(packet, request)));
    assert.equal(eventSender(binding)(frame, request), undefined);
  }
  assert.equal(encode(frame, ["buildCrossing", frame.round, "a".repeat(129)]), undefined);
});
