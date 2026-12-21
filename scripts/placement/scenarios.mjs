import assert from "node:assert/strict";
import { runtime } from "../item-qa/catalog.mjs";
import { idle } from "../item-qa/simulation.mjs";

const game = await runtime();
const { bank, coursePiece, courseBounds, river } = game;
const results = [];
function scenario(name, run) {
  const s = river(undefined, undefined, undefined, courseBounds, 1);
  try {
    s.lineUp();
    assert.equal(s.racers.length, 6);
    const [r] = s.racers;
    const tick = (count = 1, move = {}, all = false) => {
      const controls = idle.map((v, seat) => (all || !seat ? { ...v, ...move } : v));
      for (let i = 0; i < count; i++) s.race(controls);
    };
    const place = (word, x, y) => {
      const idea = coursePiece(word);
      assert.ok(idea, word);
      s.drop(idea, { x, y });
      return s.props.at(-1);
    };
    const start = () => {
      s.startRace();
      tick(20);
    };
    const move = (x, y) => {
      r.body.setTranslation({ x, y }, true);
      r.body.setLinvel({ x: 0, y: 0 }, true);
    };
    results.push({ name, ...run({ s, r, tick, place, start, move }) });
  } catch (e) {
    throw Error(name, { cause: e });
  } finally {
    s.dispose();
  }
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 0.2, a + " vs " + b);
}
try {
  scenario("common countdown footing", ({ s }) => {
    assert.ok(s.buildCrossing(5, "small ladder", true));
    const p = s.buildsBySeat[5][0];
    near(p.body.translation().y + p.h / 2, bank);
    assert.equal(p.creator, 5);
  });
  for (const shared of [false, true]) {
    scenario("unsupported climb and cargo shared=" + shared, ({ s, r, start, move, tick }) => {
      start();
      move(135, 125);
      for (const word of [
        "small ladder",
        "fixed ladder",
        "stairs",
        "brick",
        "zip line",
        "platform",
      ]) {
        assert.equal(s.buildCrossing(0, word, shared), false, word);
      }
      assert.equal(s.buildsBySeat[0].length, 0);
      assert.equal(r.assists.size, 0);
      assert.ok(s.buildCrossing(0, "loose crate", shared));
      const cargo = s.buildsBySeat[0][0];
      const y = cargo.body.translation().y;
      tick(10);
      assert.ok(cargo.body.translation().y > y);
      move(135, bank - 24);
      tick(5);
      assert.ok(s.buildCrossing(0, "small ladder", shared));
      const p = s.buildsBySeat[0][1];
      near(p.body.translation().y + p.h / 2, bank);
    });
  }
  scenario("grounded cable", ({ s, start }) => {
    start();
    assert.ok(s.buildCrossing(0, "zip line", true));
  });
  scenario("shelf edge", ({ s, start, move, tick, r }) => {
    start();
    const shelf = s.terrain.shelves[0];
    const edge = shelf.x + shelf.width;
    move(edge - 1, shelf.y - 24);
    tick(3);
    r.facing = 1;
    assert.ok(s.buildCrossing(0, "small ladder", true));
    const p = s.buildsBySeat[0][0],
      at = p.body.translation();
    near(at.y + p.h / 2, shelf.y);
    assert.ok(edge - (at.x - p.w / 2) >= Math.min(12, p.w / 2) - 0.01);
    return { edge, foot: at.x };
  });
  scenario("channel pier", ({ s, start }) => {
    start();
    assert.ok(s.buildCrossing(0, "plank", true));
    const p = s.buildsBySeat[0][0],
      at = p.body.translation();
    near(at.y - p.h / 2, bank - 16);
    assert.ok(at.x < s.terrain.far && at.x > 340);
  });
  scenario("dry span", ({ s, start, move }) => {
    start();
    move(900, bank - 24);

    assert.ok(s.buildCrossing(0, "platform", true));
    const dry = s.buildsBySeat[0][0];
    near(dry.body.translation().y + dry.h / 2, bank);
  });
  scenario("simultaneous shared climb", ({ s, place, start, tick }) => {
    const ladder = place("ladder", 135, bank - 82);
    start();
    tick(1, { use: true }, true);
    tick(25, { vertical: -1 }, true);
    for (const seat of s.racers) {
      assert.ok(seat.mode?.item === ladder);
      assert.ok(seat.body.translation().y < bank - 48);
      assert.equal(seat.assists.size, 0);
    }
    return { climbers: s.racers.length };
  });
  for (const action of ["grace", "down", "drift", "land"]) {
    scenario("equipped step " + action, ({ s, r, start, move, tick }) => {
      start();
      assert.ok(s.buildCrossing(0, "equip steps", true));
      tick(4);
      assert.ok(r.tools.has("step"));
      if (action === "grace") {
        assert.ok(r.grace);
        move(135, 180);
        tick(1, { jump: true });
        assert.equal(r.rising, undefined);
        assert.equal(r.assists.size, 0);
        return;
      }
      // The left end of the first shelf requires a diagonal ascent.
      move(40, bank - 24);
      tick(4);
      tick(1, { jump: true });
      assert.equal(r.rising?.tool, "step");
      const { x, hook } = r.rising;
      assert.ok(hook.x > x);
      near(hook.y + 24, s.terrain.shelves[0].y);
      tick(7);
      assert.equal(r.rising.x, x);
      assert.deepEqual(r.rising.hook, hook);
      if (action === "land") {
        tick(160);
        near(r.body.translation().y, hook.y);
        near(r.rested, hook.y + 24);
        assert.equal(r.assists.size, 1);
        assert.ok(s.racers.slice(1).every((v) => v.assists.size === 0));
      } else if (action === "down") tick(1, { down: true });
      else for (let i = 0; i < 24 && r.rising; i++) tick(1, { direction: -1 });
      assert.equal(r.rising, undefined);
      assert.ok(r.body.linvel().y >= -1);
      assert.equal(r.jumpBuffer, 0);
      return { x, hook };
    });
  }
  for (const word of [
    "ice",
    "fixed crate",
    "stick",
    "apple",
    "bombs",
    "grenades",
    "landmine",
    "petard",
    "ammunition",
    "explosive",
    "nuke",
    "gunpowder",
  ]) {
    scenario("paired hearths " + word, ({ s, place, tick }) => {
      const p = place(word, 900, 170);
      const fires = [-1, 1].map((side) => place("fire", 900 + side * (p.w / 2 + 39), 170));
      s.startRace();
      tick(47);
      if (p.pickupOnly) {
        assert.equal(p.warmth ?? 0, 0);
        return;
      }
      assert.equal(p.warmth, 47);
      assert.equal(p.burstTicks, undefined);
      tick();
      assert.equal(p.warmth, 48);
      const charge = word !== "ice" && word !== "fixed crate";
      assert.equal(p.burstTicks, charge ? 36 : undefined);
      tick(40);
      assert.equal(p.burstTicks, charge ? 0 : undefined);
      assert.ok(s.props.includes(p) && p.body.isEnabled());
      for (const f of fires) f.body.setTranslation({ x: f.body.translation().x, y: 80 }, true);
      tick(1); // Propagate the moved fixtures to Rapier colliders.
      tick(48);
      assert.equal(p.warmth, 0);
      assert.ok(s.racers.every((v) => v.assists.size === 0));
      return { spent: p.burstTicks };
    });
  }
  scenario("private heat isolation", ({ s, start, tick, place }) => {
    start();
    assert.ok(s.buildCrossing(0, "ice", false));
    const p = s.buildsBySeat[0][0],
      at = p.body.translation();
    place("fire", at.x + p.w / 2 + 39, at.y);
    tick(52);
    assert.equal(p.warmth ?? 0, 0);
  });
  scenario("unpowered hearth", ({ s, place, tick }) => {
    const ice = place("ice", 900, 170);
    const fire = place("fire", 974, 170);
    s.startRace();
    fire.needsPower = true;
    fire.energized = false;
    tick(12);
    assert.equal(ice.warmth ?? 0, 0);
    fire.needsPower = false;
    fire.body.setEnabled(false);
    tick(12);
    assert.equal(ice.warmth ?? 0, 0);
    fire.body.setEnabled(true);
    tick(12);
    assert.ok(ice.warmth > 0);
  });
  scenario("cargo launch", ({ s, place, tick }) => {
    const pad = place("bomb", 900, 236);
    const ball = place("ball", 900, 140);
    s.startRace();
    tick(40);
    assert.ok(pad.burstTicks > 0);
    assert.ok(ball.body.linvel().y < 0);
    assert.ok(s.racers.every((v) => v.assists.size === 0));
  });
  scenario("six simultaneous pad contacts", ({ s, place, tick }) => {
    const pad = place("bomb", 135, 236);
    s.startRace();
    for (const expected of [36, 0]) {
      for (const seat of s.racers) {
        seat.body.setTranslation({ x: 135, y: 170 }, true);
        seat.body.setLinvel({ x: 0, y: 0 }, true);
      }
      for (let i = 0; i < 50 && s.racers[0].body.linvel().y >= 0; i++) tick();
      assert.ok(s.racers.every((v) => v.body.linvel().y < 0));
      assert.equal(pad.burstTicks, expected);
      tick(40);
      assert.equal(pad.burstTicks, 0);
    }
  });
  console.log(JSON.stringify({ seed: 1, seats: 6, results }, null, 2));
} finally {
  await game.server.close();
}
