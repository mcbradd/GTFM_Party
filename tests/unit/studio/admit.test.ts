import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { routes } from "../../../src/chibinauts/product/routes.ts";
import type { Invitation } from "../../../src/games/edition/admission.ts";
import { admitStart, lobbyCount } from "../../../src/games/edition/online/admit.ts";

const examples = JSON.parse(readFileSync("docs/studio/fixtures/v1.json", "utf8")).cases;
const fixture = (id: string) => examples.find((row: { id: string }) => row.id === id).example;
const facts: Invitation = {
  mode: "Race",
  watching: false,
  seats: 3,
  shareItems: true,
  build: "build",
  policy: "Draw",
  seed: null,
};
const code = fixture("six-letter").code;
const room = parseInt(code, 36) % 65536;
const guest = { facts, code, routes, role: 3, count: 6, returning: false };
const roster = fixture("six-seats").seats;
const rules = { shareItems: true, mapSeed: 156 };
const start = ["begin", roster, rules, 26, 0];

test("G01 all six bind one Atlas profile, a partial lobby may fill unoccupied seats with CPUs", () => {
  assert.deepEqual(admitStart(start, guest), {
    humans: roster,
    settings: rules,
    route: 0,
    recovering: false,
  });
  const cpu = ["begin", [0, 5, 3], { ...rules, mapSeed: 393215 }, room, -1];
  assert(admitStart(cpu, { ...guest, count: 3 }));
  assert.equal(admitStart(cpu, guest), undefined);
  for (const [index, preset] of routes.entries()) {
    const begin = ["begin", roster, { ...rules, mapSeed: preset.seed * 6 }, preset.seed, index];
    assert(admitStart(begin, guest));
    assert.equal(
      admitStart([...begin.slice(0, 2), rules, preset.seed + 1, index], guest),
      undefined,
    );
  }
});

test("G01 leading zero Sandbox uses the host-only replay baseline and shared settings", () => {
  const sandbox = {
    ...guest,
    code: fixture("sandbox-zero").code,
    facts: { ...facts, mode: "Sandbox" as const, policy: "Room" as const },
    count: undefined,
  };
  assert.equal(sandbox.code, "0021");
  const open = ["begin", [0], { shareItems: true }];
  assert(admitStart(open, sandbox));
  for (const packet of [
    start,
    [...open, "recover"],
    ["begin", [0, 3], open[2]],
    ["begin", [0], rules],
    ["begin", [0], { shareItems: false }],
  ]) {
    assert.equal(admitStart(packet, sandbox), undefined);
  }
  assert.equal(admitStart(open, { ...sandbox, code: "21" }), undefined);
  assert.equal(admitStart(open, { ...sandbox, code }), undefined);
  assert.equal(admitStart(start, { ...guest, code: "0021" }), undefined);
});

test("G01 malformed starts, stale assignments, seventh and duplicate seats never reach Ready", () => {
  for (const packet of [
    null,
    {},
    [],
    ["go", ...start.slice(1)],
    start.slice(0, 4),
    [...start, "recover", "extra"],
    [...start, "unknown"],
    ...[
      null,
      {},
      [0],
      [1, 0, 2, 3, 4, 5],
      [...roster, 6],
      fixture("missing-member").seats,
      [0, 3, 4, 1, 2, 6],
      [0, 3, 1, 4, -1, 2],
      [0, 1, 2, 3, "4", 5],
      [0, 1, 2, 3, 4, 5.5],
    ].map((list) => ["begin", list, rules, 26, 0]),
    ...[
      null,
      [],
      { shareItems: true },
      { ...rules, shareItems: false },
      { ...rules, host: true },
      { ...rules, mapSeed: 0 },
      { ...rules, mapSeed: "156" },
      { ...rules, mapSeed: 393216 },
    ].map((settings) => ["begin", roster, settings, 26, 0]),
    ...[
      [room + 1, -1],
      [26, -2],
      [26, 3],
      [26, 0.5],
      [26, "0"],
      [65536, 0],
      [87, 1],
      [26, undefined],
    ].map((pair) => ["begin", roster, rules, ...pair]),
  ])
    assert.equal(admitStart(packet, guest), undefined, JSON.stringify(packet));
  for (const role of [6, 0, 2.5, -1, "watch" as const])
    assert.equal(admitStart(start, { ...guest, role }), undefined);
  assert.equal(admitStart(["begin", [0, 1, 2], rules, 26, 0], { ...guest, count: 3 }), undefined);
  assert.equal(admitStart(start, { ...guest, count: undefined }), undefined);
});

test("G01 only a returning player recovers, a late Watch takes no seat", () => {
  const late = { ...guest, count: undefined };
  const watch = { ...late, role: "watch" as const, facts: { ...facts, watching: true } };
  const recover = [...start, "recover"];
  assert(admitStart(start, watch));
  assert.equal(admitStart(recover, watch), undefined);
  assert.equal(admitStart(recover, late), undefined);
  assert.equal(admitStart(recover, { ...guest, returning: true }), undefined);
  assert.equal(admitStart(recover, { ...late, returning: true })?.recovering, true);
});

test("G01 advertised zero, replay and one-shot map take precedence over an Atlas vote", () => {
  for (const policy of ["Locked", "Next", "Replay"] as const) {
    const locked = { ...guest, facts: { ...facts, policy, seed: 0 } };
    assert(admitStart(["begin", roster, { ...rules, mapSeed: 0 }, 26, 0], locked));
    assert.equal(admitStart(start, locked), undefined);
  }
  assert(admitStart(start, { ...guest, facts: { ...facts, policy: "Locked", seed: null } }));
});

test("G01 only valid lobby counts can end the initial connection timeout", () => {
  assert.equal(lobbyCount(["count", 6, 0], facts), 6);
  assert.equal(lobbyCount(["count", 1, 1], { ...facts, watching: true }), 1);
  for (const packet of [
    ["count", 1, 0],
    ["count", 7, 0],
    ["count", 2, 7],
    ["count", 2, -1],
    ["count", 2.1, 0],
    ["count", 3],
    ["count", 2, 0, 1],
    ["seat", 2, 0],
  ]) {
    assert.equal(lobbyCount(packet, facts), undefined);
  }
});
