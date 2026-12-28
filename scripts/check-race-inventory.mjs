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
  function drive(s, done, only) {
    const { racers } = s;
    const last = idle.map((x) => ({ ...x, up: false }));
    for (let t = 0; t < 7200 && !done(); t++) {
      s.race(
        racers.map((_, i) => {
          if (only !== undefined && only !== i) return idle[i];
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
  }
  const { suitNames } = await load("raceSuits");
  const index = g.levelWords();
  for (const list of Object.values(suitNames)) {
    assert(list.length >= 36);
    for (const name of list) {
      const phrase = "equip " + name;
      assert(index.claim(4, g.creationWords(g.crossingPiece(phrase), phrase)), phrase);
      assert(
        index.conflicts(g.creationWords(g.coursePiece(name))).some((entry) => entry.word === name),
        name,
      );
    }
  }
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
  for (const shared of [false, true]) {
    const s = course(878, undefined, 5);
    try {
      const step = (count, keys = {}) => {
        for (let i = 0; i < count; i++) s.race(idle.map((x) => ({ ...x, ...keys })));
      };
      for (const wave of [
        ["helicopter", "drone", "fan", "wing", "balloon", "jetpack"],
        ["eagle", "hawk", "falcon", "owl", "raven", "crow"],
      ]) {
        for (const [i, name] of wave.entries()) assert(s.buildCrossing(i, "equip " + name, shared));
        step(120);
        step(12, { fly: true });
        step(120);
      }
      for (const r of s.racers) assert.equal(r.tools.size, 0);
      assert(
        !s.buildCrossing(0, "equip hummingbird", shared),
        "Keep enough kits for the next five courses",
      );
      assert(s.buildCrossing(5, "equip bike", shared), "Lost the last route after early releases");
      assert(s.buildCrossing(5, "equip dolphin", shared));
      assert(!s.buildCrossing(5, "equip crow", shared));
      const r = s.racers[5];
      assert(r.safetyDecks.length > 0);
      drive(s, () => r.safetyStage > 0, 5);
      assert.equal(r.safetyStage, 1);
      assert(r.standing?.landingKit);
      const floor = r.body.translation().y;
      // Hold vertically, then hammer the input without steering across.
      // Passing a wall or a higher platform never grants another jump.
      for (let tick = 0; tick < 240; tick++) {
        s.race(
          idle.map((keys, i) =>
            i === 5
              ? { ...keys, vertical: -1, jump: tick === 0 || (tick > 120 && tick % 3 === 0) }
              : keys,
          ),
        );
        assert(floor - r.body.translation().y <= g.jumpSpeed ** 2 / (2 * g.gravity) + 2);
        assert.equal(r.safetyStage, 1);
      }
      drive(s, () => r.finished, 5);
      assert(
        r.finished,
        JSON.stringify({
          shared,
          p: r.body.translation(),
          solved: [...r.solved],
          decks: r.safetyDecks,
        }),
      );
      assert.equal(r.solutions.size, 3);
    } finally {
      s.dispose();
    }
  }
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
      drive(s, () => racers.every((r) => r.finished));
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
