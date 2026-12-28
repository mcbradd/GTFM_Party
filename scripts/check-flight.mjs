// Focused regression for the former direct-to-flag solution.

import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { river, courseBounds, bank, jumpSpeed } = await server.ssrLoadModule(
    "/src/games/edition/river.ts",
  );
  // This map has an open left margin, a quay grip and a midstream
  // trestle, the contacts used by the isolated aircraft and line tests.
  const start = (seed = 135, generation = 10) => {
    const s = river(undefined, undefined, undefined, courseBounds, seed, false, generation);
    s.lineUp();
    s.startRace();
    return s;
  };
  const idle = {
    direction: 0,
    vertical: 0,
    fly: false,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
    nextCargo: false,
    nextDevice: false,
  };
  // A gen-10 link must not translate ordinary Jump into gear actuation.
  // Compare each device with the same supported takeoff without equipment.
  {
    const s = start();
    const tools = ["equip fan", "grappling gun", "equip ball", "equip wing", "equip pole"];
    const tick = (action = {}) => s.race(s.racers.map(() => ({ ...idle, ...action })));
    for (const [i, r] of s.racers.entries()) {
      r.body.setTranslation({ x: s.terrain.mill + 350, y: bank - 24 }, true);
      if (tools[i]) assert(s.buildCrossing(i, tools[i]), tools[i]);
    }
    for (let i = 0; i < 12; i++) tick();
    assert(s.racers[0].tools.has("fan") && s.racers[1].rig);
    tick({ jump: true, vertical: -1 });
    assert(
      s.racers.every((r) => !r.rising && !r.tether),
      "Jump activated a device",
    );
    const control = s.racers[5];
    assert(control.body.linvel().y < 0);
    for (let i = 0; i < 24; i++) {
      tick({ fly: true, use: true, jump: i % 3 === 0, vertical: -1 });
      for (const r of s.racers) {
        assert(!r.rising && !r.tether && !r.assists.size, "Device started in midair");
        assert(Math.abs(r.body.translation().y - control.body.translation().y) < 0.01);
      }
    }
    s.dispose();
  }
  // A submerged tread can lift a capsule (274410) or bounce it clear
  // of the next tread while a jump travels from the guest (71118).
  for (const seed of [274410, 71118, 199831, 154707])
    for (const delay of [0, 10, 17, 24, 53, 60, 66, 90]) {
      const s = start(seed);
      const jumps = Array(6).fill(Infinity);
      const across = Array(6).fill(false);
      const { far } = s.terrain;
      for (const [i, tool] of [
        "plank",
        "wings",
        "key",
        "jetpack",
        "equip shoe",
        "equip bike",
      ].entries())
        assert.ok(s.buildCrossing(i, tool));
      for (let tick = 0; tick < 480 && !across.every(Boolean); tick++) {
        s.race(
          s.racers.map((r, i) => {
            const pos = r.body.translation();
            if (pos.x > far + 80) across[i] = true;
            if (jumps[i] === Infinity && far - pos.x < 110 && s.canRecover(r, pos))
              jumps[i] = tick + delay;
            // P1 must jump onto the raised plank before the delayed bank
            // check. Running into its vertical face no longer supplies lift.
            const approach = i === 0 && tick === 18;
            return {
              ...idle,
              direction: tick > 10 && !across[i] ? 1 : 0,
              jump: approach || tick === jumps[i],
            };
          }),
        );
      }
      assert.ok(
        across.every(Boolean),
        "Lost a bank jump on " + seed + " after " + delay + " ticks",
      );
      s.dispose();
    }
  // Recovery gets a bare runner out of both basins. Even with repeated
  // jumps and six timings the generated field must still require a launch.
  {
    const s = start(294336);
    for (let tick = 0; tick < 2200; tick++) {
      s.race(
        s.racers.map((_, seat) => ({
          ...idle,
          direction: 1,
          jump: tick % (12 + seat) === 0,
        })),
      );
      assert.ok(s.racers.every((r) => !r.finished && !r.assists.size && r.rested === bank));
    }
    assert.ok(
      s.racers.every((r) => r.body.translation().x > s.terrain.mill),
      "Reached the mill on foot",
    );
    s.dispose();
  }
  // Isolate final contact from pathfinding. Simulate a stale tally for
  // P5 and P6 so a future count-only finish check fails this regression.
  for (const shared of [true, false]) {
    const s = start(53);
    const plans = [
      ["wheel", "shoe", "car"],
      [],
      ["ski", "bike"],
      ["pump", "sail", "wing"],
      [],
      ["board", "paddle", "rocket"],
    ];
    const waiting = s.racers.map(() => idle);
    for (const [seat, items] of plans.entries()) {
      for (const item of items) {
        assert.ok(s.buildCrossing(seat, "equip " + item, shared));
        s.race(waiting);
      }
    }
    assert.ok(
      s.racers.every((r) => !r.assists.size),
      "Equipping alone cannot count as using tools",
    );
    for (let tick = 0; tick < 48; tick++) {
      s.race(s.racers.map((_, i) => (i === 0 || i === 2 ? { ...idle, direction: 1 } : idle)));
    }
    assert.deepEqual(
      s.racers.map((r) => r.assists.size),
      [3, 0, 2, 0, 0, 0],
    );
    const summit = s.terrain.ledges.at(-1);
    for (const [i, r] of s.racers.entries()) {
      r.body.setTranslation({ x: s.flag.x, y: summit.y - 24 }, true);
      r.body.setLinvel({ x: 0, y: 0 }, true);
      r.layer = summit.layer;
      r.rested = summit.y;
      if (i === 4 || i === 5) {
        for (const key of plans[i === 4 ? 0 : 5]) r.assists.add(key);
      }
    }
    s.syncPositions();
    s.race(waiting);
    assert.deepEqual(
      s.racers.map((r) => r.finished),
      [true, false, false, false, false, false],
      "Only P1 used three distinct accepted personal builds",
    );
    s.dispose();
  }
  console.log(
    "Six bare approaches and contested flag checks passed with shared and private builds.",
  );
  // Six simultaneous requests for a shared racer build. Ownership
  // survives dismount and cannot be reassigned to a closer rival.
  {
    const s = start();
    assert.ok(s.buildCrossing(5, "cargo bicycle", true));
    const bike = s.buildsBySeat[5][0];
    const tick = (use) => s.race(s.racers.map((_, i) => ({ ...idle, use: use(i) })));
    for (let i = 0; i < 5; i++) tick(() => false);
    assert.ok(s.racers[5].target === bike);
    assert.ok(s.racers.slice(0, 5).every((r) => r.target !== bike));
    tick(() => true);
    assert.ok(s.racers[5].mode?.item === bike);
    tick(() => false);
    tick((i) => i === 5);
    assert.ok(!s.racers[5].mode);
    tick((i) => i !== 5);
    assert.ok(s.racers.every((r) => !r.mode));
    s.dispose();
  }
  const { airspace, ascent } = await server.ssrLoadModule("/src/games/edition/airspace.ts");
  const { galleryStep } = await server.ssrLoadModule("/src/games/edition/millRoute.ts");
  const { coursePiece } = await server.ssrLoadModule("/src/games/edition/words.ts");
  // On seed 113910 P4 landed with the capsule supported just past the
  // lip after a jet launch. The center ray alone still reported the bank.
  for (const version of [8, 9, 10]) {
    const s = start(113910, version);
    const r = s.racers[3];
    const lip = s.terrain.shelves.find(
      (p) =>
        p.kind === "balcony" && (version === 8 ? p.x === 3107 && p.y === -151 : p.rigidity === 10),
    );
    r.body.setTranslation({ x: lip.x - 5, y: lip.y - 23.1 }, true);
    s.race(s.racers.map(() => idle));
    assert.equal(r.rested, lip.y, "Foot contact at a stone lip must register the correct floor");
    for (let n = 0; n < 120 && r.rested >= lip.y; n++) {
      const step = galleryStep(s, 3);
      assert.ok(step);
      s.race(
        s.racers.map((_, i) =>
          i !== 3 ? idle : { ...idle, direction: step.direction, jump: step.jump },
        ),
      );
    }
    assert.ok(r.rested < lip.y, "Recover from edge contact and land on the next stone");
    s.dispose();
  }
  // On this course the last timber projects beyond the next deck on
  // opposite sides of two galleries. A vertical jump alone lands back on it.
  for (const version of [8, 9, 10]) {
    const s = start(version === 10 ? 1 : 294336, version);
    const edges =
      version === 8
        ? [
            { seat: 0, x: 3188, timber: -314, cap: -376 },
            { seat: 5, x: 2769, timber: -1064, cap: -1126 },
          ]
        : [-1, 1].map((side, i) => {
            for (const cap of s.terrain.shelves.filter((p) => p.kind === "viaduct")) {
              const lip = side === -1 ? cap.x : cap.x + cap.width;
              const x = lip + side * 3;
              const timber = s.terrain.shelves.find(
                (p) =>
                  p.kind === "balcony" &&
                  p.rigidity === 8 &&
                  p.y > cap.y &&
                  p.y - cap.y <= 75 &&
                  x > p.x &&
                  x < p.x + p.width,
              );
              if (timber) return { seat: i * 5, x, timber: timber.y, cap: cap.y };
            }
            throw Error("Fixture needs an overhang on side " + side);
          });
    for (const { seat, x, timber, cap } of edges) {
      const deck = s.terrain.shelves.find((p) => p.kind === "viaduct" && p.y === cap);
      assert.ok(x < deck.x || x > deck.x + deck.width);
      const r = s.racers[seat];
      r.rested = deck.bearings[0].floor;
      r.body.setTranslation({ x, y: timber - 30 }, true);
    }
    for (let i = 0; i < 24; i++) s.race(s.racers.map(() => idle));
    for (const { seat, timber } of edges) assert.equal(s.racers[seat].rested, timber);
    for (let i = 0; i < 120; i++) {
      s.race(
        s.racers.map((r, seat) => {
          const edge = edges.find((e) => e.seat === seat);
          if (!edge || r.rested !== edge.timber) return idle;
          const { direction, jump } = galleryStep(s, seat);
          return { ...idle, direction, jump };
        }),
      );
    }
    assert.deepEqual(
      edges.map((e) => s.racers[e.seat].rested),
      edges.map((e) => e.cap),
      "Following the route from either overhang must land on the deck above",
    );
    s.dispose();
  }
  {
    const s = start();
    const { water, riverbed } = s.terrain;
    const { castLine } = airspace(s.terrain, courseBounds, bank, water);
    const from = { x: -180, y: 295 },
      to = { x: 26, y: 67 };
    assert.equal(castLine(from, to, [], false, 0), undefined);
    s.drop(coursePiece("fixed crate"), { x: -5, y: 100 });
    s.drop(coursePiece("fixed crate"), { x: -90, y: 190 });
    const nearest = s.props.at(-1);
    assert.ok(castLine(from, to, s.props, false, 0)?.item === nearest, "Near crate must win");
    const middle = (s.terrain.near + s.terrain.far) / 2;
    const above = { x: middle, y: water - 10 },
      below = { x: middle, y: riverbed + 10 };
    // The far shore also carries the submerged trestle. Cast on the open side.
    for (const tread of s.terrain.shoals.filter((p) => p.x < middle)) {
      const x = tread.x + tread.width / 2;
      const hit = castLine({ x, y: water }, { x, y: riverbed + 5 }, [], true, 0);
      assert.equal(Math.round(hit.point.y), tread.y, "Submerged step contact");
    }
    assert.equal(Math.round(castLine(above, below, [], false, 0)?.point.y), water);
    assert.equal(Math.round(castLine(above, below, [], true, 0)?.point.y), riverbed);
    const r = s.racers[0];
    r.body.setTranslation(from, true);
    assert.ok(s.buildCrossing(0, "grappling gun"));
    const tick = (action = {}) =>
      s.race(s.racers.map((_, i) => (i ? idle : { ...idle, ...action })));
    for (let i = 0; i < 12; i++) tick();
    tick({ fly: true });
    assert.ok(r.tether && !r.tether.hit, "Line must travel before attachment");
    for (let i = 0; i < 12 && !r.tether?.hit; i++) tick();
    assert.ok(r.tether?.hit?.item === nearest, "Line must attach to the first solid");
    tick({ down: true });
    assert.equal(r.tether, undefined);
    s.dispose();
  }
  // Open sky. A missed shot still spends the launcher, without any credit.
  {
    const s = start();
    const r = s.racers[0];
    r.body.setTranslation({ x: -425, y: bank - 24 }, true);
    const tick = (fly = false) => s.race(s.racers.map((_, i) => ({ ...idle, fly: !i && fly })));
    assert.ok(s.buildCrossing(0, "rope gun"));
    for (let i = 0; i < 12; i++) tick();
    tick(true);
    assert.ok(r.tether && !r.rig);
    for (let i = 0; i < 90; i++) tick();
    assert.ok(!r.tether && !s.ropes.length && !r.assists.size);
    tick(true);
    assert.ok(!r.tether, "A miss cannot reload the launcher");
    s.dispose();
  }
  {
    const s = start();
    const [a, b] = s.racers;
    // A solid requested at another runner must move to a free spot.
    b.body.setTranslation({ x: a.body.translation().x + 59, y: 296 }, true);
    assert.ok(s.buildCrossing(0, "loose crate", true));
    const crate = s.buildsBySeat[0][0];
    assert.ok(!b.shape.contactCollider(crate.body.collider(0), 0));
    // Private and shared gear, even when requested on the same tick.
    for (const [i, word] of [
      "equip ball",
      "equip fan",
      "equip stick",
      "equip shoe",
      "equip tube",
      "equip sail",
    ].entries())
      assert.ok(s.buildCrossing(i, word, i % 2 === 0));
    const items = s.buildsBySeat.flat();
    for (let i = 0; i < items.length; i++)
      for (const other of items.slice(0, i))
        assert.ok(!other.body.collider(0).contactCollider(items[i].body.collider(0), 0));
    a.body.setTranslation({ x: -150, y: 294 }, true);
    b.body.setTranslation({ x: -122, y: 294 }, true);
    s.race(s.racers.map((_, i) => ({ ...idle, direction: i === 0 ? 1 : i === 1 ? -1 : 0 })));
    assert.ok(s.impacts.some((m) => m.kind === "bump"));
    assert.ok(a.body.linvel().x < 280 && b.body.linvel().x > -280);
    for (let i = 0; i < 8; i++) s.race(s.racers.map(() => idle));
    assert.ok(s.impacts.some((m) => m.kind === "solid"));
    s.dispose();
  }
  {
    const s = start();
    const top = s.terrain.shelves.find((p) => p.kind === "viaduct").y;
    for (const r of s.racers)
      r.body.setTranslation({ x: s.terrain.mill + 298, y: bank - 24 }, true);
    const tick = (fly = false) => s.race(s.racers.map(() => ({ ...idle, fly })));
    assert.ok(s.buildCrossing(5, "grappling gun", true));
    for (let i = 0; i < 12; i++) tick();
    assert.deepEqual(
      s.racers.map((r) => !!r.rig),
      [false, false, false, false, false, true],
    );
    s.race(s.racers.map((_, i) => ({ ...idle, fly: i === 5 })));
    for (let i = 0; i < 240; i++) tick();
    assert.equal(s.ropes.length, 1);
    assert.ok(!s.racers[5].rig && !s.racers[5].tether);
    for (const alias of [
      "grappling hook",
      "grapnel",
      "climbing rope",
      "rope gun",
      "harpoon gun",
      "speargun",
    ])
      assert.equal(s.buildCrossing(0, alias, true), false, alias);
    s.race(s.racers.map((_, i) => ({ ...idle, fly: i !== 5 })));
    assert.ok(s.racers.slice(0, 5).every((r) => !r.tether && r.rested === bank));
    assert.ok(!s.racers[5].tether);
    for (let i = 0; i < 240; i++) tick();
    assert.equal(s.ropes.length, 1);
    assert.ok(s.racers.every((r, i) => r.rested === (i === 5 ? top : bank) && !r.tether));
    assert.deepEqual(
      s.racers.map((r) => r.assists.size),
      [0, 0, 0, 0, 0, 1],
    );
    // The shooter drops through the ledge and retries from the original launch point.
    s.race(s.racers.map(() => ({ ...idle, down: true, dropPressed: true })));
    for (let i = 0; i < 150; i++) tick();
    assert.ok(s.racers.every((r) => r.rested === bank && r.grace));
    tick(true);
    assert.ok(
      s.racers.every((r) => !r.tether),
      "The shot is spent for all six racers",
    );
    assert.equal(s.ropes.length, 1);
    s.dispose();
  }
  {
    const s = start();
    const bell = coursePiece("fixed tiny triggered gong");
    s.drop(bell, { x: 191, y: 246 });
    const tick = (use = false) => s.race(s.racers.map(() => ({ ...idle, use })));
    for (let i = 0; i < 12; i++) tick();
    const first = tick(true);
    assert.equal(first.events.length, 1);
    assert.equal(first.events[0].users.length, 1);
    assert.equal(tick(true).events.length, 0);
    for (let i = 0; i < 72; i++) tick();
    assert.ok(s.busy(s.props[0]));
    assert.equal(tick(true).events.length, 0, "Wait for the gong to finish");
    for (let i = 0; i < 5; i++) tick();
    assert.ok(!s.busy(s.props[0]));
    assert.equal(tick(true).events.length, 0, "Cooldown cannot refresh the gong");
    s.dispose();
  }
  {
    const s = start();
    const lift = coursePiece("triggered elevator");
    s.drop(lift, { x: 200, y: bank - lift.h / 2 });
    const tick = (action = {}) => s.race(s.racers.map(() => ({ ...idle, ...action })));
    for (let i = 0; i < 12; i++) tick();
    tick({ use: true });
    tick({ take: true });
    const car = s.props[0];
    for (let i = 0; i < 45; i++) tick({ vertical: 1 });
    tick({ take: true });
    assert.ok(!car.switchedOff && car.trip.direction === 1 && car.trip.progress > 0);
    tick({ use: true });
    tick({ use: true });
    assert.ok(
      s.racers.every((r) => !r.mode),
      "A moving car cannot be reboarded",
    );
    for (let i = 0; i < 120; i++) tick();
    assert.equal(car.trip.progress, 1);
    tick({ use: true });
    assert.equal(car.trip.direction, 0, "No return trip after dismount");
    s.dispose();
  }
  {
    const s = start();

    const r = s.racers[0];
    r.body.setTranslation({ x: s.terrain.mill + 298, y: bank - 24 }, true);
    const tick = (fly = false) => s.race(s.racers.map((_, i) => ({ ...idle, fly: !i && fly })));
    assert.ok(s.buildCrossing(0, "equip fan", true));
    for (let i = 0; i < 12; i++) tick();
    tick(true);
    assert.equal(r.rising.tool, "fan");
    assert.ok(!r.tools.has("fan"));
    for (let i = 0; i < 240; i++) tick();
    assert.ok(r.rested < bank && r.grace);
    tick(true);
    assert.ok(!r.rising, "Landing must not reload the fan");
    assert.equal(s.buildCrossing(0, "equip propeller"), false);
    s.dispose();
  }
  // Hold Up on the pier and in the opening right alongside it.
  {
    const s = start();
    const [pier, air] = s.racers;
    pier.body.setTranslation({ x: s.terrain.mill + 350, y: bank - 24 }, true);
    air.body.setTranslation({ x: s.terrain.mill + 298, y: bank - 24 }, true);
    for (let i = 0; i < 12; i++) s.race(s.racers.map(() => idle));
    for (let i = 0; i < 30; i++)
      s.race(s.racers.map(() => ({ ...idle, vertical: -1, jump: i === 0 })));
    assert.ok(
      !pier.rising && !air.rising && !air.tether && !pier.assists.size,
      "Bare hands cannot climb a pier or an opening",
    );
    for (let i = 0; i < 720; i++) {
      s.race(s.racers.map((_, seat) => ({ ...idle, vertical: -1, jump: i % 12 === seat })));
      assert.ok(s.racers.every((r) => !r.rising && !r.tether && r.rested === bank));
    }
    air.body.setTranslation({ x: s.terrain.mill + 350, y: bank - 24 }, true);
    assert.ok(s.buildCrossing(0, "equip gloves"));
    assert.ok(s.buildCrossing(1, "equip steps"));
    for (let i = 0; i < 120; i++) s.race(s.racers.map(() => idle));
    assert(pier.tools.has("climb") && air.tools.has("step"));
    for (let mask = 0; mask < 8; mask++) {
      for (let i = 0; i < 120; i++) {
        s.race(
          s.racers.map(() => ({
            ...idle,
            vertical: -1,
            jump: !!(mask & 1) && i % 12 === 0,
            fly: !!(mask & 2),
            use: !!(mask & 4) && i % 12 === 0,
          })),
        );
        for (const r of [pier, air])
          assert(
            !r.rising && !r.tether && !r.assists.size && r.rested === bank,
            "Gloves and steps cannot carry a racer up a wall",
          );
      }
    }
    assert.equal(
      s.buildCrossing(4, "climbing chalk", true),
      false,
      "Grip claim survives retirement",
    );
    s.dispose();
  }
  // All six touch a maker's bag at once. Exact ties stay open. Move
  // five people just out of contact, then back over the spent source.
  {
    const s = start();
    const x = s.terrain.mill + 350;
    const move = (seat, dx) =>
      s.racers[seat].body.setTranslation({ x: x + dx, y: bank - 24 }, true);
    for (let i = 0; i < 6; i++) move(i, 0);
    s.drop(coursePiece("climbing chalk"), { x, y: bank - 24 });
    const bag = s.props.at(-1);
    const tick = (action = {}) =>
      s.race(s.racers.map((_, i) => (i === 5 ? { ...idle, ...action } : idle)));
    for (let i = 0; i < 12; i++) tick();
    assert.ok(
      !bag.spent && s.racers.every((r) => !r.chalk),
      "A tie cannot award six uses or privilege P1",
    );
    for (let i = 0; i < 5; i++) move(i, 45);
    tick();
    const winner = s.racers[5];
    assert.ok(bag.spent && winner.chalk?.item === bag && winner.chalk.doses === 1);
    for (let i = 0; i < 5; i++) move(i, 0);
    for (let i = 0; i < 360; i++) {
      tick({ jump: i % 24 === 0, vertical: -1, fly: i % 2 === 1, use: i % 12 === 1 });
      assert(
        !winner.rising && !winner.assists.size && winner.rested === bank,
        "Maker gear cannot give wall lift or personal credit",
      );
    }
    assert(winner.chalk?.item === bag && bag.spent);
    assert.ok(s.racers.slice(0, 5).every((r) => !r.chalk && !r.usedPickups.has(bag)));
    s.dispose();
  }
  // Carrying private chalk grants no new action on a pier or in free air.
  {
    const s = start();
    const r = s.racers[0];
    const x = s.terrain.mill + 350;
    const tick = (action = {}) =>
      s.race(s.racers.map((_, i) => (i ? idle : { ...idle, ...action })));
    r.body.setTranslation({ x, y: bank - 24 }, true);
    for (let i = 0; i < 12; i++) tick();
    assert.ok(s.buildCrossing(0, "climbing chalk", false));
    const bag = s.buildsBySeat[0][0];
    tick();
    assert.ok(r.chalk?.item === bag && bag.spent && !r.assists.size);
    const jump = { jump: true, vertical: -1 };
    r.body.setTranslation({ x: x - 52, y: bank - 24 }, true);
    tick(jump);
    assert.ok(!r.rising && r.chalk, "Open air gives no grip");
    for (let i = 0; i < 120; i++) tick();
    r.body.setTranslation({ x, y: bank - 24 }, true);
    for (const action of [jump, { fly: true, vertical: -1 }, { use: true, vertical: -1 }]) {
      tick(action);
      assert(!r.rising && r.chalk?.item === bag && !r.assists.size);
      for (let i = 0; i < 120; i++) tick({ vertical: -1 });
      assert(!r.rising && r.rested === bank && s.launchReady(r, r.body.translation()));
    }
    s.dispose();
  }
  // An owner within ordinary action reach does not outrank actual contact.
  {
    const s = start();
    const x = s.terrain.mill + 350;
    const [owner, other] = s.racers;
    owner.body.setTranslation({ x, y: bank - 24 }, true);
    assert.ok(s.buildCrossing(0, "climbing chalk", true));
    const bag = s.buildsBySeat[0][0];
    owner.body.setTranslation({ x: x + 45, y: bank - 24 }, true);
    other.body.setTranslation({ x, y: bank - 24 }, true);
    s.race(s.racers.map((_, i) => (i ? idle : { ...idle, use: true, requestedDevice: bag })));
    assert.ok(other.chalk?.item === bag && !owner.chalk && bag.spent);
    s.dispose();
  }
  // Neither early presses nor a real landing revive chalk after a fan ride.
  {
    const s = start(0);
    const r = s.racers[0];
    const x = s.terrain.mill + s.terrain.upperOffset + 350;
    r.body.setTranslation({ x, y: bank - 24 }, true);
    s.drop(coursePiece("climbing chalk"), { x, y: bank - 24 });
    assert.ok(s.buildCrossing(0, "equip fan"));
    const tick = (action = {}) =>
      s.race(s.racers.map((_, i) => (i ? idle : { ...idle, ...action })));
    for (let i = 0; i < 12; i++) tick();
    assert.ok(r.chalk && r.tools.has("fan"));
    tick({ fly: true });
    assert.equal(r.rising?.tool, "fan");
    const deck = s.terrain.shelves.find((p) => p.kind === "viaduct").y;
    const gap = () => deck - (r.body.translation().y + 24);
    for (let i = 0; i < 240 && (r.rising || r.body.linvel().y <= 0 || gap() > 5); i++) tick();
    assert(
      gap() > 2 && gap() <= 5 && !s.launchReady(r, r.body.translation()),
      "The feet must still be above the next deck when the press arrives",
    );
    tick({ jump: true, vertical: -1 });
    assert.ok(!r.rising && r.chalk, "An early press cannot spend chalk in midair");
    let jumped = false;
    for (let i = 0; i < 120; i++) {
      const clearance = gap();
      tick({ vertical: -1, fly: true });
      assert(!r.rising && r.chalk && !r.tools.has("fan"));
      if (!jumped && r.body.linvel().y < 0) {
        assert(Math.abs(clearance) < 1, "The ordinary jump buffer fired above the deck");
        assert(r.body.linvel().y >= -jumpSpeed);
        jumped = true;
      }
    }
    assert(jumped, "Expected a single ordinary jump on touchdown");
    s.dispose();
  }
  // Press at the first possible grace tick, including the few frames
  // where the downward ray sees a deck but the feet are still in the air.
  {
    const s = start(68346);
    const tools = ["fan", "balloon", "wing", "pole", "ball", "rocket"];
    const launches = tools.map(() => 0);
    for (const [i, r] of s.racers.entries()) {
      r.body.setTranslation({ x: s.terrain.mill + 350, y: bank - 24 }, true);
      assert.ok(s.buildCrossing(i, "equip " + tools[i]));
    }
    for (let tick = 0; tick < 480; tick++) {
      const floors = s.racers.map((r) => r.rested);
      s.race(
        s.racers.map((r) => ({
          ...idle,
          vertical: tick >= 12 && r.rested > s.terrain.base ? -1 : 0,
          fly: tick >= 12 && !!r.grace && !r.rising && r.body.translation().y > s.terrain.base,
        })),
      );
      for (const [i, r] of s.racers.entries()) {
        if (r.rising?.tick !== 1) continue;
        assert.equal(r.rising.item.word, tools[i]);
        launches[i]++;
        assert.equal(r.rested, floors[i], tools[i] + " refreshed lift during takeoff");
        assert.ok(floors[i] - (r.rising.hook.y + 24) <= ascent, tools[i]);
      }
    }
    assert.deepEqual(
      launches,
      tools.map(() => 1),
      "Each kit gives exactly one launch",
    );
    const landing = s.terrain.shelves.find((p) => p.kind === "viaduct").y;
    assert.ok(s.racers.every((r) => r.assists.size === 1 && r.rested <= landing));
    s.dispose();
  }
  // The unprefixed pickup stores fuel. Neither jumping from the bank
  // nor holding the device control in open air can spend it.
  {
    const s = start();
    const [r] = s.racers;
    const tick = (action = {}) =>
      s.race(s.racers.map((_, i) => (i ? idle : { ...idle, ...action })));
    r.body.setTranslation({ x: -425, y: bank - 24 }, true);
    assert(s.buildCrossing(0, "jetpack"));
    for (let i = 0; i < 12; i++) tick();
    assert.equal(r.fuel.length, 1);
    tick({ jump: true });
    assert(r.body.linvel().y < 0 && !r.exhaust);
    for (let i = 0; i < 25; i++) {
      tick({ fly: true, jump: i % 4 === 0 });
      assert.equal(r.fuel.length, 1, "Airborne fuel launch");
    }
    for (let i = 0; i < 120; i++) tick();
    assert(s.launchReady(r, r.body.translation()));
    tick({ fly: true });
    assert(r.exhaust && !r.fuel.length && r.body.linvel().y < -800);
    s.dispose();
  }
  // Isolate contact at the truss, then clear sky off the starting bank.
  // Use the same public builds, steering and collision masks as the race.
  for (const [name, outcome, x] of [
    ["plane", "Crash landing", 317],
    ["blimp", "Bounced off", 317],
    ["jet", "Engine blew", 317],
    ["flying horse", "Bounced off", 317],
    ["hot air balloon", "Balloon popped", 135],
    ["jetpack", "Boost stopped", 135],
    ["helicopter", "Lift spent", -160],
  ]) {
    const s = start();
    const r = s.racers[0];
    r.body.setTranslation({ x, y: 295 }, true);
    assert.ok(s.buildCrossing(0, name));
    const vehicle = s.buildsBySeat[0][0];
    let flew = false;
    for (let k = 0; k < 450 && !r.impactTicks; k++) {
      s.race(
        s.racers.map((_, i) =>
          i
            ? idle
            : {
                ...idle,
                use: k === 4,
                fly: k === 4 || k === 21,
                vertical: -1,
                direction: k > 4 && x === 317 ? 1 : 0,
              },
        ),
      );
      if (r.mode?.item === vehicle) flew = true;
      if (x === 317) assert.ok(vehicle.body.translation().x + vehicle.w / 2 <= 510);
      if (x === -160 && k === 220) assert.ok(r.mode && r.body.translation().y < 0);
    }
    assert.ok(flew || vehicle.pickupOnly);
    assert.match(r.impact, new RegExp(outcome), name);
    assert.ok(!r.mode && !r.liftTicks);
    if (name === "jet") assert.ok(vehicle.blast);
    if (outcome === "Bounced off") assert.ok(vehicle.body.linvel().x < 0);
    s.dispose();
  }
  const spans = ["plank", "equip wheel", "equip bike", "equip shoe", "equip ski", "equip brake"];
  const gear = [
    "equip paddle",
    "equip swimsuit",
    "equip boat",
    "equip pump",
    "equip mask",
    "equip tube",
  ];
  const craft = ["plane", "helicopter", "blimp", "drone", "magic carpet", "ufo"];
  // Helicopter and drone reserve the fan action. Use a launcher for
  // P1 on every run so ground and pilot routes face the same claims.
  const kits = [
    "grappling gun",
    "equip spring",
    "equip rocket",
    "equip wing",
    "equip pole",
    "equip balloon",
  ];

  const average = [];
  let finishes = 0;
  for (const fly of [false, true]) {
    const results = [];
    for (let seed = 0; seed < 6; seed++) {
      // One aircraft per race. Rotate the pilot through all seats on
      // each course, comparing each flight with that seat on foot.
      for (let pilotSeat = 0; pilotSeat < (fly ? 6 : 1); pilotSeat++) {
        const s = start(seed);
        const rests = s.racers.map(() => new Set());
        const times = Array(6).fill(null);
        const log = Array(6).fill("");
        for (let i = 0; i < 6; i++) assert(s.buildCrossing(i, spans[i], true));
        for (let k = 0; k < 120 * 60; k++) {
          const commands = s.racers.map((r, i) => {
            const { x, y } = r.body.translation(),
              v = r.body.linvel();
            const own = s.buildsBySeat[i];
            const pilot = fly && i === pilotSeat;
            if (r.finished) {
              times[i] ??= k;
              return idle;
            }
            if (r.rested < 0) rests[i].add(r.rested);
            if (x > s.terrain.far + 56 && own.length === 1) s.buildCrossing(i, gear[i]);
            if (x > s.terrain.far + 132 && own.length === 2)
              s.buildCrossing(i, pilot ? craft[i] : kits[i]);
            if (
              ["Crash landing", "Engine blew", "Bounced off", "Lift spent · find a ledge"].includes(
                r.impact,
              )
            )
              log[i] = r.impact;
            if (pilot && own.length >= 3 && !log[i]) {
              if (r.mode) return { ...idle, direction: x < s.flag.x ? 1 : 0, vertical: -1 };
              return { ...idle, use: !!r.target?.flying };
            }
            if (pilot && log[i] && own.length === 3) s.buildCrossing(i, kits[i]);
            if (r.tether || r.rising) return idle;
            const step = galleryStep(s, i);
            if (step) return { ...idle, direction: step.direction, jump: step.jump };
            // Land on the mill before turning toward the shorter summit ledges.
            if (y < s.terrain.base && r.rested > s.terrain.base) return idle;
            const aim = r.rested > s.terrain.base + 5 ? s.terrain.mill + 350 : s.flag.x;
            const near = Math.abs(aim - x) < 10;
            const creek = s.terrain.path.creek;
            const direction = near ? 0 : Math.sign(aim - x);
            // Do not hold Jump while the buoyant kit is still keeping
            // the feet off the bed. A held button generates no new edge.
            const jump =
              y > bank && Math.abs(x - creek.right) < 120
                ? s.canRecover(r, { x, y })
                : !!r.grace &&
                  (near ||
                    s.terrain.jumpAhead(x, y + 24, direction) ||
                    // The shared plank can start before x=270. A blocked
                    // grounded runner must hop onto it on every course.
                    (x > s.startPoint.x + 14 && Math.abs(v.x) < 10));
            const operate = jump && near && r.rested > s.terrain.base + 5;
            return {
              ...idle,
              direction,
              jump: jump && !operate,
              fly: operate,
              vertical: jump ? -1 : 0,
            };
          });
          s.race(commands);
          if (times.every(Boolean)) break;
        }
        assert.ok(
          times.every(Boolean),
          JSON.stringify([
            seed,
            fly,
            times,
            s.racers.map((r) => [r.body.translation(), [...r.assists]]),
          ]),
        );
        finishes += times.length;
        assert.ok(
          rests.every((landings) => landings.size >= 6),
          "A racer bypassed the terrain",
        );
        if (fly) {
          assert.ok(log[pilotSeat], "Expected every diagonal flight to hit a support");
          results.push(times[pilotSeat]);
        } else results.push(...times);
        s.dispose();
      }
    }
    const seconds = results.reduce((a, b) => a + b, 0) / results.length / 120;
    average.push(seconds);
    console.log(
      fly ? "Diagonal flight then recovery" : "Ground and equipment",
      results.length,
      "finishes, mean",
      seconds.toFixed(2),
      "seconds",
    );
  }
  assert.ok(average[1] >= average[0] * 0.95, "Direct flight gained more than five percent");
  assert.equal(finishes, 252);
  console.log(finishes, "six-seat legacy finishes");
} finally {
  await server.close();
}
