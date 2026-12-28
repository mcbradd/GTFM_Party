import assert from "node:assert/strict";
import { createServer } from "vite";

// Preserve module initialization order.

import R from "@dimforge/rapier2d-deterministic-compat";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const load = (name) => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { coursePiece, creationWords } = await load("words");
  const { river, courseBounds, crossingPiece, bank } = await load("river");
  const { firesLine, hooks } = await load("raceTools");
  for (const name of [
    "rope",
    "ropes",
    "climbing rope",
    "fixed climbing ropes",
    "giant tall long climbing rope",
    "rope with knots",
    "rope ladder",
    "chain ladder",
    "rope net",
    "climbing cord",
    "hemp rope",
    "grappling hook",
    "tether",
    "grappling line",
    "grapnel",
    "harpoon",
    "string",
    "wire",
    "rigid rope",
    "flying rope",
    "rope with wings",
    "rope with a ladder",
    "triggered climbing line",
  ]) {
    for (const piece of [crossingPiece(name), coursePiece(name)]) {
      assert.equal(piece?.attachmentPoint, "Multiple", name);
      assert.equal(piece.handling, "carry", name);
      assert.ok(
        !piece.fixed &&
          !piece.pickupOnly &&
          !piece.climbPath &&
          !piece.thrust &&
          !piece.flying &&
          !piece.launchSpeed &&
          !piece.bouncy &&
          piece.h <= 24,
        name,
      );
      assert.ok(piece.rigidity <= 3 && creationWords(piece, name).has("noun:effect/tether"), name);
    }
    assert.ok(!firesLine(name), name);
  }
  for (const kit of hooks) assert.equal(firesLine(kit), kit.endsWith("gun"), kit);
  const issued = coursePiece("climbing rope for everyone").perRacer;
  assert.ok(issued.attachmentPoint === "Multiple" && !issued.fixed && !issued.climbPath);
  const mounted = coursePiece("a tower with a climbing rope");
  assert.ok(mounted.fixed && mounted.attachedClimb && mounted.climbPath);
  for (const [name, mode] of Object.entries({
    ball: "Held",
    hook: "Single",
    "sticky ball": "Single",
    rope: "Multiple",
    ropes: "Multiple",
    chain: "Multiple",
    lasso: "Multiple",
  }))
    assert.equal(coursePiece(name)?.attachmentPoint, mode, name);
  for (const mode of [
    "drag",
    "reach",
    "wrap",
    "bridge",
    "pin",
    "contest",
    "switch",
    "held",
    "lasso",
  ]) {
    const s = river(undefined, undefined, undefined, courseBounds, 1);
    try {
      s.lineUp();
      const { x, y } = s.startPoint;
      const put = (name, dx, dy) => {
        s.drop(coursePiece(name), { x: x + dx, y: y + dy });
        return s.props.at(-1);
      };
      const tool = put(
        mode === "pin" ? "hook" : mode === "held" ? "ball" : mode === "lasso" ? "lasso" : "rope",
        36,
        mode === "held" ? -5 : 10,
      );
      const a =
        mode === "reach"
          ? put("platform", 0, -130)
          : mode === "switch"
            ? put("fixed tiny triggered bell", -42, 0)
            : mode === "lasso"
              ? put("dog", -62, -5)
              : put("ball", -51, -5);
      if (mode === "switch") s.requireSwitch = true;
      const b = mode === "bridge" ? put("box", 90, -10) : undefined;
      s.startRace();
      const r = s.racers[0];
      function tick(input = {}, n = 1, rival = {}) {
        while (n--)
          s.race(
            s.racers.map((_, i) => ({ direction: 0, ...(i === 0 ? input : i === 5 ? rival : {}) })),
          );
      }
      tick({}, 10);
      const grab = { take: true, requestedItem: tool };
      tick(grab, 1, grab);
      assert.ok(
        s.racers.every((p) => !p.cargo),
        "Equal reach must leave the item free",
      );
      tick(grab);
      assert.ok(r.cargo?.item === tool, mode + " grip");
      if (mode === "held") {
        tick({ direction: 1 }, 12);
        assert.ok(r.cargo?.item === tool);
        tick({ take: true });
        assert.ok(!r.cargo);
        continue;
      }
      const activate = { use: true, requestedDevice: a };
      if (mode === "reach") {
        tick(activate);
        assert.ok(
          !tool.binding && !r.tether,
          "A loose line cannot be cast to an overhead platform",
        );
        tick({ jump: true });
        tick({}, 20);
        assert.ok(r.deviceOptions.includes(a), "Jump within reach before tying");
        tick(activate);
        assert.ok(tool.binding?.first.item === a && !tool.binding.complete && !r.cargo);
        tick({}, 140);
        assert.ok(tool.body.translation().y > y && !r.tether, "The loose end falls under gravity");
        continue;
      }
      tick(activate, 1, mode === "contest" ? { take: true, requestedItem: a } : {});
      if (mode === "contest") {
        assert.ok(s.racers[5].cargo?.item === a && !tool.binding);
        continue;
      }
      assert.ok(tool.binding?.first.item === a, mode + " first end");
      if (mode === "pin" || mode === "lasso") {
        assert.ok(!r.cargo && tool.binding.complete);
        assert.equal(a.bound === tool, mode === "lasso");
        continue;
      }
      if (mode === "switch") {
        assert.ok(!r.cargo && !tool.binding.complete);
        tick(activate, 1, activate);
        assert.ok(!a.bound && s.racers[5].switched);
      } else if (mode === "bridge" || mode === "wrap") {
        assert.ok(r.cargo?.item === tool);
        tick({ use: true, requestedDevice: b ?? a });
        assert.ok(!r.cargo && tool.binding?.second.item === (b ?? a));
        if (b) {
          a.body.setLinvel({ x: -450, y: 0 }, true);
          tick({}, 30);
          const { anchorPosition } = await server.ssrLoadModule(
            "/src/games/edition/attachments.ts",
          );
          const p = anchorPosition(tool.binding.first),
            q = anchorPosition(tool.binding.second);
          assert.ok(Math.hypot(p.x - q.x, p.y - q.y) <= tool.binding.length + 2);
        } else assert.ok(a.bound === tool && s.racers.every((p) => !p.cargoOptions.includes(a)));
      } else {
        const before = a.body.translation().x;
        tick({ direction: 1 }, 45, { take: true, requestedItem: a });
        assert.ok(!s.racers[5].cargo);
        assert.ok(a.body.translation().x > before + 15);
        tick({ take: true });
        assert.ok(!r.cargo && !tool.binding);
      }
    } finally {
      s.dispose();
    }
  }
  // A switch press is resolved before grabs. A rival's equally timely grab
  // cannot take the same device or reserve it under another seat.
  function bellTrial(owner, held, required = false) {
    const s = river(undefined, undefined, undefined, courseBounds, 1);
    try {
      s.lineUp();
      const { x, y } = s.startPoint;
      s.drop(coursePiece("light triggered bell"), { x: x + 38, y: y - 5 });
      const bell = s.props.at(-1);
      s.requireSwitch = required;
      s.startRace();
      const user = s.racers[owner];
      const rival = s.racers[(owner + 1) % 6];
      const tick = (input = () => ({})) =>
        s.race(s.racers.map((r) => ({ direction: 0, ...input(r) })));
      for (let i = 0; i < 12; i++) tick();
      assert.ok(user.deviceOptions.includes(bell) && rival.cargoOptions.includes(bell));
      const use = { use: true, requestedDevice: bell };
      const take = { take: true, requestedItem: bell };
      if (held) {
        tick((r) => (r === rival ? take : {}));
        assert.equal(rival.cargo?.item, bell);
        assert.equal(user.deviceOptions.includes(bell), required);
        // A requested action can outlast the selection it came from.
        if (!required) user.deviceOptions.push(bell);
        tick((r) => (r === user ? use : {}));
        assert.equal(user.switched, required);
        assert.ok(!bell.usedParts?.length);
        if (required) return;
        assert.ok(rival.deviceOptions.includes(bell));
        tick((r) => (r === rival ? take : {}));
        assert.ok(user.deviceOptions.includes(bell), "Dropping an unused bell releases it");
      }
      tick((r) => (r === user ? use : r === rival ? take : {}));
      assert.ok(user.switched && !rival.cargo);
      assert.deepEqual(bell.usedParts, ["switch"]);
      for (let i = 0; i < 100; i++) tick();
      for (const r of s.racers) {
        assert.ok(!r.deviceOptions.includes(bell));
        if (r !== user) assert.ok(!r.cargoOptions.includes(bell));
      }
      tick(() => use);
      assert.deepEqual(bell.usedParts, ["switch"]);
    } finally {
      s.dispose();
    }
  }
  for (let owner = 0; owner < 6; owner++) {
    bellTrial(owner, false);
    bellTrial(owner, true);
    bellTrial(owner, true, true);
  }
  // A loose end belongs to its first operator, even beside five equally close rivals.
  for (const shared of [true, false])
    for (let seat = 0; seat < 6; seat++) {
      const s = river(undefined, undefined, undefined, courseBounds, 1, false, 10);
      try {
        s.lineUp();
        s.startRace();
        const x = s.terrain.mill + 350;
        const r = s.racers[seat];
        const rivals = s.racers.filter((p) => p !== r);
        const other = rivals[0];
        for (const p of s.racers) p.body.setTranslation({ x, y: bank - 24 }, true);
        const tick = (input = {}, n = 1) => {
          while (n--) s.race(s.racers.map((p) => ({ direction: 0, ...(p === r ? input : {}) })));
        };
        tick({}, 12);
        assert.ok(s.buildCrossing(seat, "climbing rope", shared));
        assert.equal(s.buildCrossing((seat + 3) % 6, "rope gun", shared), false);
        const coil = s.buildsBySeat[seat][0];
        tick({}, 40);
        const grab = { take: true, requestedItem: coil };
        tick(grab);
        assert.ok(r.tieGround && r.cargo?.item === coil);
        tick({ use: true });
        tick({}, 50);
        assert.ok(!r.cargo && coil.binding && !coil.binding.complete);
        assert.ok(coil.body.translation().y > r.body.translation().y && !s.ropes.length);
        assert.equal(s.ropeAt(r.body.translation(), r), undefined);
        assert.deepEqual(coil.usedParts, ["first"]);
        assert.ok(r.cargoOptions.includes(coil));
        for (const rival of rivals) {
          s.race(s.racers.map((p) => ({ direction: 0, ...(p === rival ? grab : {}) })));
          assert.notEqual(rival.cargo?.item, coil, "A rival grabbed the other end");
          assert.ok(!rival.cargoOptions.includes(coil) && rival.nearby !== coil);
          tick();
        }
        // Simulate a selection made before the first end was claimed.
        other.nearby = coil;
        other.cargoOptions.push(coil);
        s.race(s.racers.map(() => ({ direction: 0, ...grab })));
        assert.ok(r.cargo?.item === coil, "Only the owner can collect the free end");
        const start = r.body.translation();
        const up = { vertical: -1 };
        tick({ ...up, jump: true });
        assert.ok(!r.rising && !r.tether, "A single knot cannot start an ascent");
        tick(up, 180);
        assert.ok(!r.rising && !r.tether && r.rested === bank, "A loose end is not climbing gear");
        assert.ok(s.buildCrossing(seat, "equip fan", shared));
        tick({}, 18);
        const fan = s.buildsBySeat[seat][1];
        assert.ok(r.tools.get("fan") === fan);
        assert.ok(
          rivals.every((p) => !p.tools.has("fan") && !p.usedPickups.has(fan)),
          "The builder wins simultaneous contact, even for a shared fan",
        );
        assert.equal(r.assists.size, 1, "Collecting a fan alone gives no ascent credit");
        tick({ fly: true });
        assert.ok(r.rising?.item === fan && !r.tools.has("fan"));
        for (let n = 0; n < 315 && r.rising; n++) tick(up);
        tick({}, 60);
        assert.ok(
          r.cargo?.item === coil && r.tieGround && r.body.translation().y < start.y - 300,
          "Carry the free end up a real pier",
        );
        tick({ use: true });
        assert.ok(!r.cargo && coil.binding?.complete);
        assert.equal(s.buildCrossing((seat + 1) % 6, "grappling hook", shared), false);
        assert.ok(s.ropeAt(start, r));
        assert.deepEqual(coil.usedParts, ["first", "second"]);
        assert.equal(s.ropeAt(start, other), undefined);
        if (shared) {
          s.race(s.racers.map((p) => ({ direction: 0, fly: p !== r })));
          assert.ok(rivals.every((p) => !p.tether));
          tick({}, 220);
          assert.ok(rivals.every((p) => p.rested === bank));
          assert.ok(rivals.every((p) => !s.ropeAt(start, p) && !p.assists.size));
        }
        assert.equal(r.assists.size, 2);
      } finally {
        s.dispose();
      }
    }
  // Walk all six seats to the real hillside or cliff. Even visible lines
  // and anchored ropes never give five rivals a free climb.
  const { groundY } = await load("landform");
  function approach(seed, x) {
    const s = river(undefined, undefined, undefined, courseBounds, seed, false, 11);
    s.lineUp();
    s.startRace();
    const [r, rival] = s.racers;
    function step(input = {}, count = 1, other = {}) {
      while (count--) s.race(s.racers.map((_, i) => ({ direction: 0, ...(i ? other : input) })));
    }
    const right = { direction: 1 };
    for (let n = 0; n < 300 && r.body.translation().x < x; n++) step(right, 1, right);
    step({}, 160);
    assert.ok(s.racers.every((p) => p.grace && Math.abs(p.body.translation().x - x) < 5));
    return { s, r, rival, step };
  }
  const jump = { vertical: -1, jump: true };
  const operate = { use: true };
  for (const shared of [true, false]) {
    const { s, r, step } = approach(32, 140);
    try {
      assert.ok(s.buildCrossing(0, "climbing rope", shared));
      const coil = s.buildsBySeat[0][0];
      const grab = { take: true, requestedItem: coil };
      step({}, 28);
      step(grab);
      assert.ok(r.tieGround);
      step({ use: true });
      step({}, 25);
      assert.ok(coil.binding && !coil.binding.complete && !s.ropeAt(r.body.translation(), r));
      step(grab);
      assert.equal(r.cargo?.item, coil);
      step({ direction: 1 }, 150);
      step({}, 36);
      step({ use: true });
      assert.ok(coil.binding.complete && !r.cargo && !r.solved.size);
      const { first, second } = coil.binding;
      for (const knot of [first.local, second.local])
        assert.equal(knot.y, groundY(s.terrain.landscape, knot.x));
      assert.ok(first.local.y - second.local.y > 80);
      for (let n = 0; n < 200 && r.body.translation().x > first.local.x + 6; n++)
        step({ direction: -1 });
      step({}, 40);
      step(operate, 1, operate);
      assert.equal(r.tether?.tool, coil);
      assert.ok(s.racers.slice(1).every((p) => !p.tether));
      step({}, 220);
      assert.ok(r.solved.has("hill"));
      assert.ok(s.racers.slice(1).every((p) => !p.solved.size && !p.assists.size));
      for (const p of [r]) {
        assert.ok(p.ridden.has(coil) && !p.tether);
        assert.ok(Math.abs(p.body.translation().x - second.local.x) < 10);
      }
    } finally {
      s.dispose();
    }
  }
  // Empty sky spends the shot without attaching or awarding an obstacle.
  {
    const { s, r, step } = approach(10, -120);
    try {
      assert.ok(s.buildCrossing(0, "grappling gun", true));
      step({}, 10);
      step(operate);
      assert.ok(r.tether && !r.rig);
      step({}, 60);
      assert.ok(!r.tether && !s.ropes.length && !r.assists.size && !r.solved.size);
    } finally {
      s.dispose();
    }
  }
  for (const tool of ["grappling gun", "ice axe", "climbing chalk"]) {
    const gun = firesLine(tool);
    const { s, r, rival, step } = approach(10, gun ? 85 : 197);
    try {
      assert.ok(s.buildCrossing(0, tool, true));
      step({}, 28);
      assert.ok(!r.assists.size && !r.solved.size);
      const item = s.buildsBySeat[0][0];
      assert.ok(item.spent && s.racers.slice(1).every((p) => !p.usedPickups.has(item)));
      const start = r.body.translation();
      step(gun ? operate : jump, 1, gun ? {} : jump);
      if (gun) {
        assert.ok(r.tether && !r.tether.hit && !r.assists.size && !r.rig);
        step({}, 60);
        const hit = r.tether.hit;
        assert.ok(hit.collider && Math.abs(hit.point.x - 212) < 0.1 && hit.point.y < start.y - 400);
        step({}, 100);
        assert.ok(r.body.translation().y < start.y - 250);
        step({}, 1, operate);
        assert.ok(s.racers.slice(1).every((p) => !p.tether));
        step({}, 150);
        assert.ok(rival.body.translation().y > start.y - 90);
      } else {
        const hold = { vertical: -1 };
        step(hold, 60, hold);
        assert.ok(
          Math.abs(r.body.translation().y - rival.body.translation().y) < 1,
          "No grip advantage",
        );
        assert.ok(start.y - r.body.translation().y < 81 && !r.gripping);
        if (tool === "climbing chalk") assert.ok(r.chalk);
      }
      assert.equal(r.solved.has("cliff"), gun);
      assert.equal(r.assists.has(item.useKey), gun);
      assert.ok(s.racers.slice(1).every((p) => !p.solved.size && !p.assists.size));
    } finally {
      s.dispose();
    }
  }
  console.log("Six-seat attachment checks passed");
} finally {
  await server.close();
}
