import assert from "node:assert/strict";
import { toolTrial } from "./interactions/tools.mjs";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
const maximum = g.jumpSpeed ** 2 / (2 * g.gravity);
function race(test) {
  const scene = g.river(undefined, undefined, undefined, g.courseBounds, 1);
  try {
    scene.lineUp();
    scene.startRace();
    const run = (ticks, move = () => ({})) => {
      for (let t = 0; t < ticks; t++)
        scene.race(idle.map((keys, i) => ({ ...keys, ...move(i, t) })));
    };
    run(16);
    test(scene, run);
  } finally {
    scene.dispose();
  }
}
const p = (r) => r.body.translation();
function checkArc(s, run, dir, hold = false) {
  const base = s.racers.map((r) => p(r).y);
  const peak = base.map(() => 0);
  const launches = base.map(() => 0);
  const prior = base.map(() => 0);
  run(320, (i, t) => {
    const r = s.racers[i];
    const y = base[i] - p(r).y;
    const vy = r.body.linvel().y;
    peak[i] = Math.max(peak[i], y);
    if (vy < -300 && vy < prior[i] - 300) {
      assert(y < 4.5, `P${i + 1} accelerated in air at height ${y}`);
      launches[i]++;
    }
    prior[i] = vy;
    assert(!r.gripping && !r.chalkGrip, "Wall grip via jump");
    assert(y < maximum + 1, `P${i + 1} gained ${y} beyond a single ${maximum} jump`);
    return { direction: dir, jump: hold || !t || (i > 0 && t % (i + 1) === 0), vertical: -1 };
  });
  for (const [i, count] of launches.entries()) {
    assert(peak[i] > maximum - 3, `P${i + 1} jump swallowed ${peak[i]}`);
    if (hold || i === 0) assert.equal(count, 1, "held jump repeated");
    else assert(count >= 2, "landing failed to rearm jump");
  }
  return peak;
}
try {
  for (const [seat, [word, role, action]] of [
    ["equip gloves", "climb", "drift"],
    ["rope gun", "line", "normal"],
    ["ice axe", "climb", "drop"],
    ["equip steps", "step", "gap"],
    ["equip drone", "drone", "normal"],
    ["pitons", "climb", "grace"],
  ].entries()) {
    const { checks } = toolTrial(g, word, role, seat, seat % 2 === 1, action);
    assert.deepEqual(
      checks.filter((check) => !check.ok),
      [],
      word,
    );
  }
  const { cpuCourse } = await g.server.ssrLoadModule("/src/games/edition/cpuCourses.ts");
  for (const seed of [242, 243, 244, 146]) {
    const scene = g.river(undefined, undefined, undefined, g.courseBounds, seed);
    try {
      assert(g.openRace(scene, cpuCourse(scene.terrain).hash));
      scene.startRace();
      for (let t = 0; t < 16; t++) scene.race(idle);
      const right = idle.map((input) => ({ ...input, direction: 1 }));
      for (let tick = 0; tick < 140; tick++) {
        const before = scene.racers.map((r) => p(r).y);
        scene.race(right);
        for (const [i, r] of scene.racers.entries()) {
          const delta = before[i] - p(r).y;
          assert(
            delta <= g.jumpSpeed / 120 + 0.1,
            `Demo ${seed} P${i + 1} walked up ${delta} px in tick ${tick}`,
          );
        }
      }
    } finally {
      scene.dispose();
    }
  }
  race((scene, run) => {
    run(170, () => ({ direction: 1 }));
    assert(scene.buildCrossing(0, "stairs", false));
    run(4);
    const r = scene.racers[0];
    const before = p(r);
    run(1, () => ({ direction: 1, use: true }));
    assert(
      Math.abs(p(r).x - before.x) <= g.walkSpeed / 120 + 0.1,
      "Wall contact snapped player onto a distant stair",
    );
    assert(!r.mode);
  });
  race((scene, run) => checkArc(scene, run, 0, true));
  race((scene, run) => {
    run(170, () => ({ direction: 1 }));
    checkArc(scene, run, 1);
  });
  for (const dir of [-1, 1]) {
    // A low deck is reachable with one jump. Try another on the first
    // six ticks after the feet leave its far edge, one offset per seat.
    for (const h of [48, 64, 76]) {
      race((s, run) => {
        const { x, y } = p(s.racers[0]);
        s.drop(
          { ...g.coursePiece("plank"), oneWay: false, fixed: true, w: 150, h },
          { x: x + dir * 140, y: y + 24 - h / 2 },
          0,
        );
        const left = s.racers.map(() => -1);
        run(205, (i, t) => {
          const at = p(s.racers[i]);
          if ((at.x - x) * dir > 215 && left[i] < 0) {
            assert(Math.abs(y - at.y - h) < 1, "must walk off the deck");
            left[i] = t;
          }
          if (left[i] >= 0) assert(y - at.y < h + 1, "jump after leaving deck");
          return { direction: dir, jump: t === 10 || (left[i] >= 0 && t === left[i] + i) };
        });
        assert(left.every((tick) => tick > 10 && tick < 150));
      });
    }
    // Re-entering contact at speed used to project horizontal input into
    // another ascent. Test one turn away every 3–8 ticks across the room.
    for (const degrees of [65, 55, 42.0001, 43, 45, 48, 60, 80, 89, 90, 0]) {
      race((s, run) => {
        const { x, y } = p(s.racers[0]);
        const a = (degrees * Math.PI) / 180;
        const wall = { ...g.coursePiece("plank"), fixed: true };
        if (degrees) {
          s.drop(
            { ...wall, w: 360, h: 12 },
            { x: x + dir * (65 + 135 * Math.cos(a)), y: y + 24 - 135 * Math.sin(a) },
            -dir * a,
          );
        } else {
          s.drop(
            { ...wall, oneWay: false, w: 100, h: 83 },
            { x: x + dir * 115, y: y + 24 - 41.5 },
            0,
          );
        }
        const peaks = s.racers.map(() => 0);
        run(260, (i, t) => {
          const r = s.racers[i];
          const rise = y - p(r).y;
          const tag = `${degrees ? `${degrees}°` : "83px lip"} P${i + 1} tick ${t}`;
          assert(rise < (t <= 70 ? 1 : maximum + 1), `${tag} rose ${rise}`);
          if (t === 200) assert(rise < 1, `${tag} clung to wall ${rise}`);
          peaks[i] = Math.max(peaks[i], rise);
          return {
            direction: t % (i + 3) === 0 && (degrees || i) ? -dir : dir,
            jump: t === 70 || (t > 200 && t % 3 === 0),
          };
        });
        for (const peak of peaks) assert(peak > maximum - 3, `missed normal jump at ${degrees}`);
      });
    }
    for (const degrees of [90, 89, 80, 65, 48]) {
      race((s, run) => {
        const a = (degrees * Math.PI) / 180;
        const { x, y } = p(s.racers[0]);
        s.drop(
          { ...g.coursePiece("plank"), fixed: true, w: 360, h: 12 },
          { x: x + dir * (65 + 135 * Math.cos(a)), y: y + 24 - 135 * Math.sin(a) },
          -dir * a,
        );
        run(70, () => ({ direction: dir }));
        const rise = y - p(s.racers[0]).y;
        assert(rise < 1, `${degrees} degree wall converted walking into ${rise} px of lift`);
        assert(Math.abs(p(s.racers[0]).x - x) < 70, "wall missing");
        checkArc(s, run, dir);
      });
    }
  }
  for (const kit of [
    ["climbing chalk"],
    ["equip gloves", "equip steps", "equip wheel", "equip jetpack", "equip fan", "equip wing"],
    ["equip helicopter", "equip drone", "equip balloon", "equip pole", "equip ball"],
    ["equip spring"],
  ]) {
    race((s, run) => {
      kit.forEach((word, i) => {
        assert(s.buildCrossing(i, word, false), word);
      });
      run(170, () => ({ direction: 1 }));
      checkArc(s, run, 1);
      assert(
        s.racers.every((r) => !r.solved.size),
        "Jump granted cliff credit",
      );
    });
  }
  race((s, run) => {
    s.racers.forEach((runner) => {
      runner.fuel.push(100, 200, 300);
    });
    checkArc(s, run, 0);
    assert.equal(s.racers[1].fuel.length, 3, "Jump spent stored fuel in the air");
  });
  console.log(
    "J01/J07 single jump, gear, fuel, 36 edge departures and mirrored steering above 42° passed",
  );
} finally {
  await g.server.close();
}
