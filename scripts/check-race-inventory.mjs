import assert from "node:assert/strict";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
try {
  const load = (name) => g.server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { cpuCourse } = await load("cpuCourses");
  const { landscapePlans, landscapeMove } = await load("landscapeRoute");
  const course = (seed, prior, remaining) => {
    const s = g.river(undefined, undefined, undefined, g.courseBounds, seed, false, undefined, {
      prior,
      remaining,
    });
    s.lineUp();
    assert(g.openRace(s, cpuCourse(s.terrain).hash));
    s.startRace();
    return s;
  };
  const first = course(878, undefined, 5);
  assert(first.buildCrossing(2, "equip bike", true));
  assert(!first.buildCrossing(5, "equip bicycle", false));
  const second = course(878, first.words.nextCourse(), 4);
  for (const seat of [2, 0, 5]) {
    for (const phrase of ["equip bike", "equip cycle", "bicycle", "red bikes"]) {
      assert.equal(second.buildCrossing(seat, phrase, true), false, "Round two reissued " + phrase);
    }
  }
  assert.equal(second.words.conflicts(g.creationWords(g.crossingPiece("equip bike")))[0].seat, 2);
  assert(second.buildCrossing(0, "equip wheel", true));
  assert.equal(second.buildsBySeat[2].length, 0);
  first.dispose();
  second.dispose();
  const spent = new Set();
  let prior;
  for (const [round, seed] of [878, 815, 736, 54, 497, 294339].entries()) {
    const s = course(seed, prior, 5 - round);
    try {
      const { racers } = s;
      for (let phase = 0; phase < 3; phase++) {
        for (let i = 0; i < 6; i++) {
          const seat = (i + phase + round) % 6;
          const phrase = landscapePlans(s, seat)
            .next()
            .value?.find((p) => s.buildCrossing(seat, p, round % 2 === 0));
          assert(phrase, "No fresh solution for P" + (seat + 1) + " in round " + (round + 1));
          const keys = g.creationWords(g.crossingPiece(phrase), phrase);
          for (const k of keys.keys())
            if (k.startsWith("noun:")) {
              assert(!spent.has(k), "Reissued " + k);
              spent.add(k);
            }
          assert(!s.buildCrossing((seat + 1) % 6, phrase, true));
        }
        s.race(idle);
      }
      const last = idle.map((x) => ({ ...x, up: false }));
      for (let t = 0; t < 7200 && racers.some((r) => !r.finished); t++) {
        s.race(
          racers.map((_, i) => {
            const prev = last[i];
            const move = landscapeMove(s, i, prev, t);
            last[i] = move;
            return {
              ...idle[i],
              ...move,
              vertical: Number(move.down) - Number(move.up),
              jump: move.up && !prev.up,
              dropPressed: move.down && !prev.down,
              use: move.use && !prev.use,
              nextDevice: move.nextDevice && !prev.nextDevice,
            };
          }),
        );
      }
      for (const [i, r] of racers.entries()) {
        assert(
          r.finished,
          JSON.stringify({
            round,
            seat: i,
            pos: r.body.translation(),
            solved: [...r.solved],
            gear: s.buildsBySeat[i].map((item) => item.name),
          }),
        );
        assert.equal(r.solutions.size, 3);
      }
      prior = s.words.nextCourse();
      console.log("Round", round + 1, seed, "six finishes", spent.size, "reserved keys");
    } finally {
      s.dispose();
    }
  }
  const rematch = course(878, undefined, 5);
  assert(rematch.buildCrossing(5, "equip bike", false));
  rematch.dispose();
} finally {
  await g.server.close();
}
