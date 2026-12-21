import assert from "node:assert/strict";
import { runtime } from "../item-qa/catalog.mjs";
import { idle } from "../item-qa/simulation.mjs";

// Drop six runners above known caps in the generated field. No calls to
// internal landing or placement helpers. All observations follow race ticks.
const g = await runtime();
const zero = { x: 0, y: 0 };
const observations = [];
const feet = (r) => r.body.translation().y + 24;
const near = (a, b) => Math.abs(a - b) < 1;
const press = (changes) => idle.map((m) => ({ ...m, ...changes }));
function race(test, stage, seed = 0) {
  const s = g.river(undefined, undefined, undefined, g.courseBounds, seed);
  try {
    s.lineUp();
    assert.equal(s.racers.length, 6);
    stage?.(s);
    s.startRace();
    test(s);
  } finally {
    s.dispose();
  }
}
function drop(s, x, y) {
  for (const r of s.racers) {
    r.body.setTranslation({ x, y: y - 24 - 28 }, true);
    r.body.setLinvel(zero, true);
    // The fixture starts one short fall from the local ground. Normal
    // course progression from the starting bank is covered by match:online.
    r.rested = y + 28;
  }
}
function land(s, kind, x, y, layer = 0) {
  const marks = new Set();
  for (let i = 0; i < 160; i++) {
    s.race(idle);
    for (const m of s.impacts)
      if (Math.abs(m.x - x) < 15) {
        if (m.kind === "splash" && near(m.y, g.water)) marks.add("splash");
        if (m.kind === "solid" && Math.abs(m.y - y) < 3) marks.add("solid");
      }
    if (
      s.racers.every(
        (r) => near(feet(r), y) && r.layer === layer && r.grace && Math.abs(r.body.linvel().y) < 2,
      )
    )
      break;
  }
  assert(
    s.racers.every(
      (r) => near(feet(r), y) && r.layer === layer && r.grace && Math.abs(r.body.linvel().y) < 2,
    ),
    `${kind} missed ${y} ${JSON.stringify(s.racers.map((r) => [feet(r), r.layer, r.grace]))}`,
  );
  assert(marks.has("solid"), `${kind} impact`);
  observations.push({ kind, x, y, layer, marks: [...marks] });
  return marks;
}
try {
  // Check both halves of arches and stepping stones, paired trusses, and
  // every actual cap across the six terrain profiles. Unknown kinds fail.
  const known = new Set(["crag", "pine", "stones", "arch", "left", "viaduct", "mill"]);
  for (let seed = 0; seed < 6; seed++) {
    race(
      (s) => {
        const { shelves, path } = s.terrain;
        for (const p of path.solids) assert(["log", "rock"].includes(p.kind), p.kind);
        for (const p of shelves) {
          assert(known.has(p.kind), p.kind);
          assert(p.width > 0 && p.bearings.length);
          for (const foot of p.bearings) {
            assert(foot.floor > p.y);
            if (foot.foot === "bank" || foot.foot === "bed") {
              assert.equal(foot.floor, foot.foot === "bank" ? g.bank : g.riverbed);
            } else {
              assert(
                shelves.some(
                  (q) =>
                    q.kind === foot.foot &&
                    q.y === foot.floor &&
                    q.x <= foot.x - foot.half &&
                    q.x + q.width >= foot.x + foot.half,
                ),
              );
            }
          }
          race(
            (field) => {
              const x = p.x + p.width / 2;
              drop(field, x, p.y);
              land(field, seed + " " + p.kind, x, p.y);
            },
            undefined,
            seed,
          );
        }
      },
      undefined,
      seed,
    );
  }
  for (const kind of [
    "bank",
    "log",
    "rock",
    "crag",
    "pine",
    "stones",
    "arch",
    "left",
    "viaduct",
    "mill",
  ]) {
    race((s) => {
      const t = s.terrain;
      const p = [...t.shelves, ...t.path.solids]
        .filter((q) => q.kind === kind)
        .sort((a, b) => a.y - b.y)[0];
      const x = kind === "bank" ? t.start.x : p.x + p.width / 2;
      const y = kind === "bank" ? g.bank : p.y;
      drop(s, x, y);
      land(s, kind, x, y);
      if (p?.bearings) {
        // A single drop command must leave the other five on the cap.
        s.race(idle.map((m, i) => (i ? m : { ...m, down: true, dropPressed: true })));
        for (let i = 0; i < 14; i++) s.race(idle);
        assert(feet(s.racers[0]) > y + 4 && s.racers.slice(1).every((r) => near(feet(r), y)), kind);
      }
    });
  }
  race((s) => {
    const t = s.terrain,
      x = t.flag.x;
    drop(s, x, t.base);
    land(s, "mill approach", x, t.base);
    for (const p of t.ledges) {
      s.race(press({ jump: true }));
      land(s, t.biome.layers[p.layer].name, x, p.y, p.layer);
    }
    s.race(press({ dropPressed: true, down: true }));
    land(s, "down", x, t.ledges[1].y, 2);
  });
  for (const kind of ["river", "creek"])
    race((s) => {
      const t = s.terrain,
        x = kind === "river" ? (t.near + t.far) / 2 : (t.path.creek.left + t.path.creek.right) / 2;
      drop(s, x, g.bank);
      const marks = land(s, kind, x, g.riverbed);
      assert(marks.has("splash"), kind);
      s.race(press({ jump: true }));
      for (let i = 0; i < 28; i++) s.race(idle);
      assert(
        s.racers.every((r) => feet(r) < g.water),
        `${kind} failed recovery`,
      );
    });
  // Check the same race-time creation path used by the room. The failed
  // requests must leave the word available to use after landing.
  for (const word of ["small ladder", "fixed ladder", "stairs", "zip line", "block", "platform"]) {
    race((s) => {
      const x = s.terrain.start.x;
      drop(s, x, g.bank - 200);
      assert.equal(s.buildCrossing(0, word, true), false, `mid-air ${word}`);
      assert.equal(s.buildsBySeat[0].length, 0);
      land(s, word, x, g.bank);
      assert(s.buildCrossing(0, word, true), `on bank ${word}`);
      const p = s.buildsBySeat[0][0];
      assert(s.props.includes(p));
      if (p.climbPath !== "cable" && !p.oneWay)
        assert(near(p.body.translation().y + p.h / 2, g.bank), word);
    });
  }
  for (const word of ["small ladder", "long zip line", "plank"])
    race(
      (s) => {
        assert.equal(s.props.length, 1);
        assert(s.racers.every((r) => r.body.translation().x === s.terrain.start.x));
      },
      (s) => assert(s.buildCrossing(2, word, true), `countdown ${word}`),
    );

  for (const kind of ["river", "creek"])
    for (const word of ["plank", "magnet"])
      race((s) => {
        const t = s.terrain;
        const left = kind === "river" ? t.near : t.path.creek.left;
        const right = kind === "river" ? t.far : t.path.creek.right;
        drop(s, left - 40, g.bank);
        land(s, `${kind} approach`, left - 40, g.bank);
        assert(s.buildCrossing(0, word, true), `${kind} ${word}`);
        const p = s.props[0],
          at = p.body.translation();
        assert(at.x > left && at.x < right && near(at.y - p.h / 2, g.bank - 16), `${kind} pier`);
        if (word === "plank") {
          drop(s, at.x, g.bank - 16);
          land(s, `${kind} span`, at.x, g.bank - 16);
          for (let i = 0; i < 5; i++) s.race(idle);
          assert(
            s.racers.every((r, i) => r.standing === p && r.assists.has(p.useKey) === (i === 0)),
            `${kind} owner`,
          );
        }
      });
  // Facing past the rim, the nearest legal ladder still needs half a
  // small ladder's footprint on the stone. The opposite rim faces left.
  for (const facing of [-1, 1])
    race((s) => {
      const p = s.terrain.shelves.find((q) => q.kind === "stones");
      const x = facing > 0 ? p.x + p.width - 1 : p.x + 1;
      drop(s, x, p.y);
      land(s, "stone rim", x, p.y);
      const r = s.racers[0];
      r.facing = facing;
      assert(s.buildCrossing(0, "small ladder", true));
      const item = s.props[0],
        at = item.body.translation(),
        w = item.w / 2;
      const overlap = Math.min(at.x + w, p.x + p.width) - Math.max(at.x - w, p.x);
      assert(overlap >= Math.min(12, w) - 0.01 && near(at.y + item.h / 2, p.y));
    });
  // A dry bank cannot supply a remote midair pier.
  race((s) => {
    const x = s.terrain.path.creek.right + 450;
    drop(s, x, g.bank - 200);
    assert(!s.buildCrossing(0, "plank", true));
  });

  // A real kit pickup and neutral jump should plant one rail to the nearest
  // eligible shelf. Steering off that rail must relinquish upward momentum.
  for (const exit of ["land", "drift", "down", "grace"])
    race((s) => {
      const x = s.terrain.start.x;
      for (let i = 0; i < 24; i++) s.race(idle);
      assert(s.buildCrossing(3, "equip steps"));
      for (let i = 0; i < 5; i++) s.race(idle);
      const r = s.racers[3];
      assert(r.tools.has("step"));
      if (exit === "grace") {
        assert(r.grace);
        r.body.setTranslation({ x, y: g.bank - 32 }, true);
      }
      s.race(idle.map((m, i) => (i === 3 ? { ...m, jump: true } : m)));
      if (exit === "grace") {
        assert(!r.rising);
        return;
      }
      assert.equal(r.rising?.tool, "step");
      const { hook } = r.rising;
      assert(
        s.terrain.shelves.some(
          (p) => hook.x >= p.x && hook.x <= p.x + p.width && near(hook.y + 24, p.y),
        ),
      );
      for (let i = 0; i < 20; i++) s.race(idle);
      assert.equal(r.rising?.x, x);
      assert(!s.buildCrossing(3, "small ladder"), "air ladder while ascending");
      const key = exit === "drift" ? { direction: 1 } : exit === "down" ? { down: true } : {};
      for (let i = 0; r.rising && i < 320; i++)
        s.race(idle.map((m, i) => (i === 3 ? { ...m, ...key } : m)));
      assert(!r.rising);
      if (exit === "land") {
        for (let i = 0; i < 60; i++) s.race(idle);
        assert(near(feet(r), hook.y + 24) && r.grace);
      } else {
        assert(r.body.linvel().y >= 0 && !r.jumpBuffer && feet(r) > hook.y + 24, exit);
      }
      assert(s.racers.every((q, i) => i === 3 || near(feet(q), g.bank)));
    });
  console.log(
    JSON.stringify({
      seed: 0,
      seats: 6,
      landings: observations,
      step: ["land", "drift", "down", "grace"],
    }),
  );
} finally {
  await g.server.close();
}
