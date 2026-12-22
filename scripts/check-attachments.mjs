import assert from "node:assert/strict";
import { createServer } from "vite";
import R from "@dimforge/rapier2d-deterministic-compat";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const load = name => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { coursePiece, creationWords } = await load("words");
  const { river, courseBounds, crossingPiece, bank } = await load("river");
  const { firesLine, hooks } = await load("raceTools");
  for (const name of [
    "rope", "ropes", "climbing rope", "fixed climbing ropes", "giant tall long climbing rope",
    "rope with knots", "rope ladder", "chain ladder", "rope net", "climbing cord", "hemp rope",
    "grappling hook", "tether", "grappling line", "grapnel", "harpoon", "string", "wire",
    "rigid rope", "flying rope", "rope with wings", "rope with a ladder", "triggered climbing line",
  ]) {
    for (const piece of [crossingPiece(name), coursePiece(name)]) {
      assert.equal(piece?.attachmentPoint, "Multiple", name);
      assert.equal(piece.handling, "carry", name);
      assert.ok(!piece.fixed && !piece.pickupOnly && !piece.climbPath && !piece.thrust &&
        !piece.flying && !piece.launchSpeed && !piece.bouncy && piece.h <= 24, name);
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
        assert.ok(!tool.binding && !r.tether, "A loose line cannot be cast to an overhead platform");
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
  for (const shared of [true, false]) {
    const s = river(undefined, undefined, undefined, courseBounds, 1);
    try {
      s.lineUp();
      s.startRace();
      const x = s.terrain.mill + 350;
      const [r, other] = s.racers;
      for (const p of s.racers) p.body.setTranslation({ x, y: bank - 24 }, true);
      const tick = (input = {}, n = 1) => {
        while (n--) s.race(s.racers.map((_, i) => ({ direction: 0, ...(i === 0 ? input : {}) })));
      };
      tick({}, 12);
      assert.ok(s.buildCrossing(0, "climbing rope", shared));
      assert.equal(s.buildCrossing(3, "rope gun", shared), false);
      const coil = s.buildsBySeat[0][0];
      tick({}, 40);
      const grab = { take: true, requestedItem: coil };
      tick(grab);
      assert.ok(r.tieGround && r.cargo?.item === coil);
      tick({ use: true });
      tick({}, 50);
      assert.ok(!r.cargo && coil.binding && !coil.binding.complete);
      assert.ok(coil.body.translation().y > r.body.translation().y && !s.ropes.length);
      assert.equal(s.ropeAt(r.body.translation(), r), undefined);
      tick(grab);
      assert.ok(r.cargo?.item === coil, "The tied coil still has a free end");
      const start = r.body.translation();
      const up = { vertical: -1 };
      tick({ ...up, jump: true });
      assert.ok(!r.rising && !r.tether, "A single knot cannot start an ascent");
      tick(up, 180);
      assert.ok(!r.rising && !r.tether && r.rested === bank, "A loose end is not climbing gear");
      assert.ok(s.buildCrossing(0, "climbing chalk", shared));
      tick({}, 18);
      const bag = s.buildsBySeat[0][1];
      assert.ok(bag.spent && r.chalk?.item === bag && r.chalk.doses === 1);
      assert.ok(s.racers.slice(1).every(p => !p.chalk && !p.usedPickups.has(bag)),
        "The builder wins simultaneous contact, even for a shared bag");
      assert.equal(r.assists.size, 1, "Collecting chalk alone gives no climbing credit");
      tick({ ...up, jump: true });
      assert.ok(r.rising?.item === bag && !r.chalk);
      for (let n = 0; n < 315 && r.rising; n++) tick(up);
      tick({}, 60);
      assert.ok(r.cargo?.item === coil && r.tieGround && r.body.translation().y < start.y - 300,
        "Carry the free end up a real pier");
      tick({ use: true });
      assert.ok(!r.cargo && coil.binding?.complete);
      assert.equal(s.buildCrossing(1, "grappling hook", shared), false);
      assert.ok(s.ropeAt(start, r));
      assert.equal(!!s.ropeAt(start, other), shared);
      if (shared) {
        s.race(s.racers.map((_, i) => ({ direction: 0, jump: i !== 0 })));
        assert.ok(s.racers.slice(1).every(p => p.tether?.tool === coil));
        tick({}, 220);
        assert.ok(s.racers.every(p => p.rested === r.rested));
        assert.ok(s.racers.slice(1).every(p => !s.ropeAt(start, p) && !p.assists.size));
      }
      assert.equal(r.assists.size, 2);
    } finally {
      s.dispose();
    }
  }
  console.log("Six-seat attachment checks passed");
} finally {
  await server.close();
}
