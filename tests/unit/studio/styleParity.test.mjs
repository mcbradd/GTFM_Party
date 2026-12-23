import assert from "node:assert/strict";
import test from "node:test";
import { compareReplay, compareRooms } from "../../../scripts/check-studio-style-parity.mjs";
import { terrainReceipt } from "../../../src/games/edition/courseInspector.ts";
import { bank, gap, generateTerrain } from "../../../src/games/edition/terrain.ts";

const seats = [0, 1, 2, 3, 4, 5];
const styles = ["GTFM_Party", "Chibinauts"];
const build = "a".repeat(40);

function room(reverse) {
  const players = seats.map((seat) => {
    const style = styles[(seat + Number(reverse)) % 2];
    const extension = style === styles[1];
    return {
      seat,
      style,
      site: `https://example.com/${style}/`,
      terrain: terrainReceipt(generateTerrain(1008, bank, gap)).id,
      product: style,
      sha: extension ? "b".repeat(40) : build,
      upstream: extension ? build : undefined,
    };
  });
  return {
    code: reverse ? "BBBBBB" : "AAAAAA",
    build,
    players,
    seed: 1008,
    ticks: [2000, 2020, null, null, null, null],
  };
}

test("H26 reverse every seat and both Race hosts at one shared revision and seed", () => {
  const a = room(false),
    b = room(true);
  compareRooms(a, b);
  for (const corrupt of [
    (r) => (r.players[2].style = r.players[1].style),
    (r) => (r.players[3].seat = 0),
    (r) => (r.players[4].upstream = "d".repeat(40)),
    (r) => (r.players[4].sha = "e".repeat(40)),
    (r) => (r.players[5].terrain = "v11-1008-deadbeef"),
    (r) => r.seed++,
    (r) => (r.ticks[1] = null),
    (r) => r.players.pop(),
  ]) {
    const changed = structuredClone(b);
    corrupt(changed);
    assert.throws(() => compareRooms(a, changed));
  }
  assert.throws(() => compareRooms(a, a));
});

function trace(reverse) {
  return {
    seed: 1008,
    seats: room(reverse).players.map(({ seat, style }) => ({
      seat,
      style,
      art: style,
      shape: [14, 24],
      controls: "right",
      contacts: "deck",
      camera: [{ x: seat * 10, y: 3 }],
      tick: 2000 + seat,
      points: null,
    })),
  };
}

test("H26 a distorted hit shape, controls, contact, camera or one crossing fails with unchanged totals", () => {
  const a = trace(false),
    b = trace(true);
  compareReplay(a, b);
  for (const corrupt of [
    (s) => (s.shape[0] += 0.001),
    (s) => (s.controls = "left"),
    (s) => (s.contacts = "miss"),
    (s) => (s.camera[0].x = 1),
    (s) => s.tick++,
    (s) => (s.points = 5),
    (s) => (s.art = a.seats[5].art),
  ]) {
    const changed = structuredClone(b);
    corrupt(changed.seats[5]);
    assert.throws(() => compareReplay(a, changed));
  }
  assert.throws(() => compareReplay(a, { ...b, seed: 1009 }));
  assert.throws(() => compareReplay(a, a));
});
