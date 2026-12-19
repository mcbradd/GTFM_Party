import assert from "node:assert/strict";
import test from "node:test";
import { act, advance, create } from "../../src/games/gtfm_party/match.ts";
import { path } from "../../src/games/gtfm_party/physics.ts";

for (let people = 0; people <= 6; people++) {
  test(`${people} humans can finish a full circuit`, () => {
    const s = create(Array.from({ length: 6 }, (_, i) => i < people));
    const turns = new Set<number>();
    let ticks = 0;
    while (s.phase !== "final" && ticks++ < 4100) {
      if (s.phase === "race") {
        turns.add(s.turn);
        for (let i = 0; i < people; i++) {
          const r = s.runners[i];
          if (!r.done && !r.wait) {
            const dir = path(s, r.cell)?.[0];
            assert.ok(dir);
            act(s, i, { kind: "move", dir });
          }
        }
      }
      if (s.phase === "score") for (let i = 0; i < people; i++) assert.ok(s.runners[i].done);
      advance(s);
    }
    assert.equal(s.phase, "final");
    assert.equal(turns.size, 6);
    assert.equal(s.scores.length, 6);
    assert.ok(s.scores.every((v) => Number.isInteger(v) && Math.abs(v) <= 5));
  });
}
test("solo route probes with and without a shortcut and a race disconnect", () => {
  for (const risky of [false, true]) {
    const s = create([true, true, false, false, false, false]);
    while (s.phase !== "build") advance(s);
    for (const cell of [0, 12]) assert.equal(act(s, 0, { kind: "place", cell, word: "" }), "");
    if (risky) assert.equal(act(s, 0, { kind: "place", cell: 1, word: "bouncy crate" }), "");
    assert.equal(act(s, 0, { kind: "go" }), "");
    while (String(s.phase) !== "race") advance(s);
    s.humans[1] = false;
    const route: number[] = [];
    while (String(s.phase) === "race") {
      const r = s.runners[0];
      if (!r.wait && !r.done) {
        const dir = risky && !route.length ? 1 : path(s, r.cell)?.[0];
        assert.ok(dir);
        act(s, 0, { kind: "move", dir });
        route.push(s.runners[0].cell);
      }
      advance(s);
    }
    const arrivals = s.runners.filter((r) => r.done).length;
    assert.equal(route.at(-1), 12);
    assert.equal(s.scores[0], 6 - arrivals);
    assert.equal(route.length, risky ? 10 : 12);
    assert.ok(s.runners[1].done);
    console.log({ risky, route, arrivals, score: s.scores[0] });
  }
});
