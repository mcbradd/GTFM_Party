import assert from "node:assert/strict";
import { toolTrial } from "./interactions/tools.mjs";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
const maximum = g.jumpSpeed ** 2 / (2 * g.gravity);
function race(test, scene = g.river(undefined, undefined, undefined, g.courseBounds, 10)) {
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
function ride(seat, name, degrees, legal, spam = false) {
  race(
    (s, run) => {
      const rider = s.racers[seat];
      const { x, y } = p(rider);
      const floor = y + 24;
      const item = g.coursePiece(name);
      const at = { x: x + item.w / 2 + 25, y: floor - item.h / 2 - 1 };
      if (legal) assert(s.fits(item, at));
      s.drop(item, at, 0);
      const mount = s.props[0];
      const a = (degrees * Math.PI) / 180;
      const plank = g.coursePiece("fixed plank");
      const along = legal ? plank.w / 2 : 135;
      const wall = {
        x: x + item.w + (legal ? 38 : 50) + along * Math.cos(a),
        y: floor - along * Math.sin(a) - (legal ? (plank.h / 2) * Math.cos(a) + 0.2 : 0),
      };
      if (legal) assert(s.fits(plank, wall, undefined, -a));
      if (degrees) s.drop(plank, wall, -a);
      let peak = 0;
      const tag = `P${seat + 1} ${name} ${degrees}°`;
      run(550, (i, t) => {
        if (i !== seat) return {};
        if (t >= 15) {
          assert(rider.mode?.item === mount, tag);
          peak = Math.max(peak, floor - item.h / 2 - p(mount).y);
        }
        return {
          use: t === 3,
          direction: t < 15 ? 0 : spam && t % 13 === 0 ? -1 : 1,
          jump: legal && (t === 25 || (spam && t > 25 && t < 450 && t % 3 === 0)),
        };
      });
      if (degrees > 42) {
        const limit = legal ? item.riderJumpSpeed ** 2 / (2 * g.gravity) + 1 : 1;
        assert(peak < limit, `${tag} climbed ${peak} with limit ${limit}`);
        assert(floor - item.h / 2 - p(mount).y < 1, `${tag} hung on a wall`);
      } else if (!degrees) {
        assert(peak > 52 && peak < 57 && p(mount).x > at.x + 80, `${tag} flat jump ${peak}`);
      } else assert(peak > 50, `${tag} lost road traction`);
    },
    legal ? g.river() : undefined,
  );
}
function bridgeEdge(seat, height, distance, press) {
  race((s, run) => {
    const rider = s.racers[seat];
    const { x, y } = p(rider);
    const floor = y + 24;
    const board = g.coursePiece("skateboard");
    const start = { x: x + board.w / 2 + 25, y: floor - board.h / 2 - 1 };
    const plank = g.coursePiece("small fixed plank");
    const edge = x + board.w + 25 + distance;
    const deck = { x: edge + plank.w / 2, y: floor - height + plank.h / 2 };
    assert(s.fits(board, start));
    s.drop(board, start, 0);
    const mount = s.props[0];
    assert(s.fits(plank, deck));
    s.drop(plank, deck, 0);
    let peak = 0,
      landed = false;
    const limit = board.riderJumpSpeed ** 2 / (2 * g.gravity) + 1;
    const tag = `P${seat + 1} ${height}px bridge ${press}`;
    // At tick 48 the next wheel movement enters the 16 px road lip.
    const launch = press === "edge" ? 48 : 25;
    run(200, (i, t) => {
      if (i !== seat) return {};
      if (t >= 15) {
        assert(rider.mode?.item === mount, tag);
        const at = p(mount);
        const rise = floor - board.h / 2 - at.y;
        peak = Math.max(peak, rise);
        if (at.x > edge && Math.abs(height - rise) < 0.7 && Math.abs(mount.body.linvel().y) < 1)
          landed = true;
        if (press === "edge") {
          const gap = edge - at.x - board.w / 2;
          if (t === launch) assert(gap > 0.5, tag);
          if (t === launch + 1) assert(Math.abs(gap) <= 0.5, tag);
        }
        if (press !== "roll" && t === launch + 1) {
          assert(mount.body.linvel().y < -board.riderJumpSpeed + 15, tag);
          assert(rise > 0 && rise < 4, tag);
        }
        if (press !== "roll")
          assert(rise < limit, `${tag}: exceeded ${limit} at ${t} with ${rise}`);
      }
      return {
        use: t === 3,
        direction: t < 15 ? 0 : 1,
        jump:
          press !== "roll" &&
          (t === launch || (t > launch && (press === "hold" || (press === "tap" && t % 3 === 0)))),
      };
    });
    if (height <= limit) assert(landed, `${tag} missed reachable deck`);
    // The near face can interrupt the arc. The farther case must reach
    // the ordinary apex. Both must receive the same initial impulse.
    if (press !== "roll" && press !== "edge")
      assert(peak > (distance === 60 ? 48 : 52), `${tag} lost a normal jump`);
  }, g.river());
}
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
  // Vary descent speed independently on one shared plank. A fast
  // landing must not punch through, and Drop only releases its own seat.
  for (const height of [16, 68, 86]) {
    race((scene, run) => {
      const { x, y } = p(scene.racers[0]);
      scene.drop(
        { ...g.coursePiece("plank"), fixed: true, oneWay: true, h: 16, w: 180 },
        { x, y: y + 24 - height + 8 },
      );
      run(3);
      const taps = height === 16 ? [9, 10, 15, 17, 20, 21] : [29, 31, 33, 35, 37, 39];
      run(120, (i, t) => ({ jump: t === 0, down: t === taps[i] }));
      const heights = () => scene.racers.map((r) => Math.round(y - p(r).y) || 0);
      const expected = height === 86 ? 0 : height;
      assert.deepEqual(
        heights(),
        idle.map(() => expected),
        "landing at " + height,
      );
      if (height === 68) {
        run(45, (i, t) => ({ down: i % 2 === 0 && t === 0, dropPressed: i % 2 === 0 && t === 0 }));
        assert.deepEqual(heights(), [0, 68, 0, 68, 0, 68]);
      }
    });
  }
  console.log("J13 six-seat fast plank landings, separate drops and unreachable deck passed");
  for (const seat of idle.keys()) {
    bridgeEdge(seat, 72, 80, "once");
    bridgeEdge(seat, 64, 60, "hold");
    bridgeEdge(seat, 64, 80, "tap");
    bridgeEdge(seat, 40, 80, "once");
    bridgeEdge(seat, 16, 60, "roll");
    bridgeEdge(seat, 16, 60, "edge");
  }
  console.log("J14 six drivers retain grounded bridge access without airborne lift");
  ride(0, "skateboard", 43, true);
  ride(4, "fast skateboard", 45, true);
  ride(3, "fast skateboard", 45, true, true);
  ride(0, "skateboard", 42, false);
  ride(1, "bike", 43, false);
  ride(2, "skateboard", 42.01, true);
  ride(3, "bike", 30, false);
  ride(4, "skateboard", 65, false);
  ride(5, "skateboard", 0, true);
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
    run(220, () => ({ direction: 1 }));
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
    run(220, () => ({ direction: 1 }));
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
      run(220, () => ({ direction: 1 }));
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
    "J01/J07–09 single jump, gear, fuel, 36 edge departures, mirrored steering and mounted slopes passed",
  );
} finally {
  await g.server.close();
}
